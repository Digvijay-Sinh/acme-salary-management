# System Architecture & Design Decisions

This document describes the runtime architecture, relational database schema, domain pipelines, production deployment topology, and future scale-out design for **ACME Salary Management (`ACME Pay`)**.

---

## 1. High-Level Application Architecture

ACME Pay uses a decoupled two-tier web architecture with strict backend layering and a same-origin API reverse proxy so `httpOnly` JWT cookies work seamlessly without weakening `sameSite` protections.

```mermaid
flowchart LR
  subgraph Client["Browser (HR Manager)"]
    UI["Next.js 16 App Router UI<br/>(React 19 + Tailwind + shadcn/base-ui)"]
  end

  subgraph Edge["Caddy HTTPS Reverse Proxy (TLS 1.3)"]
    Proxy["acm.digvijaysinh.site<br/>/* -> :3000 | /api/v1/* -> :4000"]
  end

  subgraph Backend["acm-be (Express 5 + TypeScript)"]
    MW["Middleware Stack<br/>helmet · cors · requestId · AsyncLocalStorage · auth"]
    Val["Joi Validators<br/>(body, params, query)"]
    Ctrl["Thin Controllers<br/>(apiResponse envelope)"]
    Svc["Domain Services<br/>payBandEngine · excel · dashboard · auditTrail"]
    Repo["Repositories<br/>(SQL CTEs + Sequelize)"]
    Hooks["Sequelize Audit Hooks<br/>(afterCreate / afterUpdate / afterDestroy)"]
  end

  subgraph Data["PostgreSQL 15+ (Amazon RDS)"]
    Core[("9 Core & Master Tables<br/>(Paranoid soft-delete)")]
    Audit[("9 Immutable *_Audit Tables<br/>(oldValues / newValues JSONB)")]
  end

  UI -- "HTTPS (same-origin cookies)" --> Proxy
  Proxy -- "SSR / App Pages" --> UI
  Proxy -- "/api/v1/*" --> MW
  MW --> Val --> Ctrl --> Svc --> Repo --> Core
  Repo --> Hooks --> Audit
```

### Strict 6-Layer Backend Flow

Every backend endpoint in `acm-be/src/` strictly follows:
`routes/` → `validators/` → `controllers/` → `services/` → `repositories/` → `models/`

- **Controllers** parse validated parameters/query/body and return standardized `{ success, message, data, meta }` envelopes (`acm-be/src/utils/apiResponse.ts`).
- **Services** own business rules, multi-step transactions, and domain math (`payBandEngine.ts`, `employeeExcel.service.ts`).
- **Repositories** isolate all Sequelize queries and optimized PostgreSQL SQL (`dashboard.repository.ts`, `employee.repository.ts`).
- **Centralized Errors**: Operational errors subclass `AppError` (`acm-be/src/errors/`) and flow via `asyncHandler` to `error.middleware.ts` without leaking stack traces or SQL internals in production.

---

## 2. Database Schema & Entity Relationships

All schema changes are managed via **13 Sequelize migrations** in `acm-be/src/db/migrations/` (never `sequelize.sync()` in production). Core entities use paranoid soft deletes (`deletedAt`), and every entity has a companion immutable `*Audit` table.

```mermaid
erDiagram
  currencies ||--o{ locations : "currencyCode"
  currencies ||--o{ employeeSalaryDetails : "currencyCode"
  departments ||--o{ employees : "departmentId"
  orgLevels ||--o{ orgLevelPayBands : "orgLevelId"
  jobGroups ||--o{ orgLevelPayBands : "jobGroupId"
  orgLevels ||--o{ employees : "orgLevelId"
  jobGroups ||--o{ employees : "jobGroupId"
  locations ||--o{ employees : "locationId"
  employees ||--o{ employeeSalaryDetails : "employeeId"
  hrEmployees ||--o{ auditTables : "changedBy"

  currencies {
    char3 code PK
    string name
    string symbol
    decimal usdExchangeRate "Scale 6"
    timestamp deletedAt
  }
  departments {
    uuid id PK
    string code UK
    string name
    timestamp deletedAt
  }
  orgLevels {
    uuid id PK
    string code UK
    string name
    int rankOrder
    timestamp deletedAt
  }
  jobGroups {
    uuid id PK
    string code UK
    string name
    text description
    timestamp deletedAt
  }
  locations {
    uuid id PK
    string country UK
    decimal payMultiplier "Scale 4"
    char3 currencyCode FK
    timestamp deletedAt
  }
  orgLevelPayBands {
    uuid id PK
    uuid orgLevelId FK
    uuid jobGroupId FK
    decimal minBasePayUsd
    decimal midBasePayUsd
    decimal maxBasePayUsd
    timestamp deletedAt
  }
  employees {
    uuid id PK
    string employeeCode UK
    string fullName
    string email UK
    string jobTitle
    uuid departmentId FK
    uuid orgLevelId FK
    uuid jobGroupId FK
    uuid locationId FK
    enum status "ACTIVE | LEFT"
    date joinedAt
    date leftAt
    timestamp deletedAt
  }
  employeeSalaryDetails {
    uuid id PK
    uuid employeeId FK
    char3 currencyCode FK
    decimal basePay
    decimal bonus
    decimal allowances
    decimal totalPay
    boolean isCurrent "Partial UK where deletedAt IS NULL"
    date effectiveFrom
    date effectiveTo
    timestamp deletedAt
  }
  hrEmployees {
    uuid id PK
    string fullName
    string email UK
    string passwordHash "$scrypt$"
    boolean isActive
  }
  auditTables {
    uuid id PK
    string entityId
    enum action "CREATE | UPDATE | DELETE | IMPORT"
    jsonb oldValues
    jsonb newValues
    uuid changedBy FK
    timestamp changedAt
  }
```

### Key Schema Invariants

1. **Single Current Salary Row**: A partial unique index enforces at most one `isCurrent = true` non-deleted row per employee in `employeeSalaryDetails`. Compensation updates close the previous row (`isCurrent = false`, `effectiveTo`) and insert a new versioned row inside the same DB transaction.
2. **Soft-Archive Employee Lifecycle**: Marking an employee as `LEFT` sets `status = 'LEFT'` and `leftAt` without deleting `employees` or closing salary history, keeping historical pay and audit timelines intact.
3. **Referential Deletion Protection**: Deleting an `OrgLevel`, `JobGroup`, `Location`, `Department`, `Currency`, or `OrgLevelPayBand` in use by active records fails cleanly with `409 Conflict`.

---

## 3. Core Domain Pipelines

### A. Local Pay Band Calculation & Classification (`payBandEngine.ts`)

Pay bands are stored globally in **USD** by `(orgLevelId, jobGroupId)` and dynamically localized for every market:

```text
localMin = roundToCents(minBasePayUsd * location.payMultiplier * currency.usdExchangeRate)
localMid = roundToCents(midBasePayUsd * location.payMultiplier * currency.usdExchangeRate)
localMax = roundToCents(maxBasePayUsd * location.payMultiplier * currency.usdExchangeRate)
```

- **Band Check Scope**: Evaluated against **base pay** (`BELOW`, `WITHIN`, or `ABOVE`), plus position inside the band (`BOTTOM`, `MIDDLE`, or `TOP` third when `WITHIN`).
- **Reporting Totals**: Dashboard KPIs, pay mix, and salary spread convert **total pay** (`basePay + bonus + allowances`) to USD using `totalPay / usdExchangeRate`.

### B. Transactional Audit Trail Pipeline (`auditHooks.ts` + `requestContext.ts`)

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant MW as RequestContext & Auth Middleware
  participant Svc as Service (DB Transaction)
  participant Model as Sequelize Model
  participant Hook as afterCreate/Update/Destroy Hook
  participant Audit as *Audit Table

  C->>MW: HTTP Mutation (JWT Cookie)
  MW->>MW: Bind requestId & userId into AsyncLocalStorage
  MW->>Svc: Controller -> Service
  Svc->>Model: sequelize.transaction(tx)
  Model->>Hook: Lifecycle hook fires inside tx
  Hook->>MW: getUserId() from AsyncLocalStorage
  Hook->>Audit: Insert immutable snapshot (oldValues -> newValues, changedBy)
  Svc-->>C: Commit tx & return 200/201
```

- Every create, update, soft-delete, and bulk import commits its audit rows atomically inside the caller's database transaction.
- `HrEmployeeAudit` explicitly excludes `passwordHash` via `excludeFields: ['passwordHash']`.
- The `/api/v1/audit-trail` endpoints expose strictly read-only `GET` queries.

### C. All-or-Nothing Atomic Bulk Excel Import (`employeeExcel.service.ts`)

1. Parse `.xlsx` workbook and verify required headers (`employeeCode`, `fullName`, `department`, `orgLevel`, `jobGroup`, `location`, `currencyCode`, `basePay`).
2. Validate **all** rows (up to 10,000 rows) upfront against master lookups, non-negative pay rules, valid dates, in-file duplicates, and existing DB codes/emails.
3. If **any** row fails, abort immediately with zero writes and return structured `{ rowNumber, field, reason }[]` errors.
4. If all rows pass, bulk insert `employees` and `employeeSalaryDetails` + write `IMPORT` audit records inside a single PostgreSQL transaction.

---

## 4. Production Deployment Architecture

The primary live deployment runs on **AWS (`ap-south-1`)** with zero cold starts and public HTTPS:

![AWS Production Architecture](./aws-architecture.drawio.png)

- **Edge & TLS**: `acm-caddy` (`caddy:2-alpine`) terminates HTTPS with automatic Let's Encrypt TLS for `acm.digvijaysinh.site`, proxies `/api/v1/*` and `/api/health` directly to `acm-be:4000`, and proxies all app routes to `acm-fe:3000` (same-origin cookie flow, 12 MB upload body limit for `.xlsx` imports).
- **Compute**: `acm-fe` (Next.js standalone) and `acm-be` (Express 5 + Node 26 LTS) run in Docker Compose on EC2 `t3.micro` with explicit memory caps (`350m` FE, `350m` BE, `64m` Caddy) and a 2 GB swap guardrail. Images are built by GitHub Actions (`.github/workflows/aws-deploy.yml`) and pushed to GHCR so EC2 never compiles TypeScript or Next.js locally.
- **Database**: Amazon RDS PostgreSQL (`db.t4g.micro`, SSL required) seeded with 10,000 realistic employees.
- **Alternative PaaS Setup**: `render.yaml` and `DEPLOYMENT.md` also support Vercel (FE) + Render (BE + Postgres) via Next.js `/api/v1/*` rewrites; AWS EC2 + RDS was selected as the primary review environment to eliminate Render's 30–50s free-tier cold starts and 0.1 vCPU bottlenecks.

---

## 5. Future Multi-Tenant SaaS Scale-Out (HLD)

To evolve ACME Pay from a single-organization tool into a multi-tenant B2B SaaS supporting hundreds of organizations and 500k+ employees, [`docs/multi-tenant-saas-hld.drawio`](./multi-tenant-saas-hld.drawio) outlines the target architecture:

- **Tenant Isolation**: Shared PostgreSQL schema + Row-Level Security (`SET LOCAL app.current_tenant_id`) with gateway-injected `X-Tenant-ID`, PgBouncer connection pooling, and `t:{tenant_id}:` Redis/S3 key prefixing.
- **Read/Write Scaling**: Primary DB for CP salary/pay-band/audit writes; Postgres Read Replicas + Redis cache-aside (with write invalidation) for AP directory search and dashboard aggregations.
- **Async Bulk Pipeline**: Pre-signed S3 URLs + SQS queues + `Idempotency-Key` workers with Dead-Letter Queues for massive Excel imports, audit ingestion, and email notifications.

---

## 6. Key Engineering Trade-Offs

| Decision | Choice | Alternative Considered | Rationale |
| :--- | :--- | :--- | :--- |
| **Database Engine** | PostgreSQL 15+ | SQLite | Enables concurrent writes, native `PERCENTILE_CONT(0.5)` median queries, `pg_trgm` GIN trigram search, and partial indexes over 10k rows without pulling rows into Node memory. |
| **Pay Band Evaluation** | Global USD bands × `payMultiplier` × fixed `usdExchangeRate` | Per-country static bands or live FX APIs | Centralizes global compensation governance in USD while showing local currency ranges; fixed FX ensures deterministic reports and repeatable tests. |
| **Bulk Import Semantics** | All-or-nothing single DB transaction | Partial success (commit valid rows, skip invalid) | Prevents half-imported spreadsheets that leave HR unsure which rows landed; returns exact row numbers so the sheet is fixed once and re-uploaded. |
| **Audit Capture** | Sequelize hooks + `AsyncLocalStorage` (`changedBy`) | Manual audit calls in every service | Guarantees no mutation can bypass auditing, even across bulk flows, while excluding sensitive fields (`passwordHash`). |
| **Password Hashing** | Node native `crypto.scrypt` (`N=16384, r=8, p=1`) | Pure-JS `bcryptjs` | Eliminates ~2.5s pure-JS CPU stalls on constrained instances while using standard constant-time `timingSafeEqual` verification. |
| **Employee Deletion** | Soft archive (`status = 'LEFT'`, `leftAt`) | Hard SQL `DELETE` | Preserves historical salary records and compliance audit timelines. |
| **Production Hosting** | AWS EC2 + Caddy HTTPS + RDS PostgreSQL | Render + Vercel free tier | Removes 30–50s idle cold starts and `0.1 vCPU` latency spikes, cutting live API response times from ~3–6.6s down to ~0.3s. |
