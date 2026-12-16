# ACME Salary Management (`ACME Pay`)

Web-based employee salary management platform built for ACME's HR Manager to replace spreadsheets across **10,000 employees** in **14 countries**—enabling sub-second search, compensation framework management, atomic Excel import/export, immutable audit trails, and instant answers to *"How do we pay people?"*

---

## Live Deployment & Video Demo

- **Live Web App:** [https://acm.digvijaysinh.site](https://acm.digvijaysinh.site) *(AWS EC2 + Caddy HTTPS + Amazon RDS PostgreSQL, zero cold starts)*
- **HR Manager Demo Login:** `hr.manager@acme.com` / `AcmeHr2026!`
- **Video Walkthrough:** [`docs/demo/acme-pay-demo.webm`](./docs/demo/acme-pay-demo.webm) ([Demo Guide & Chapters](./docs/demo/README.md))

---

## Assessment Artifacts & Documentation

| Artifact | Purpose | Location |
| :--- | :--- | :--- |
| **Requirements Document** | Goal, persona, 5-screen scope, assumptions, explicit non-goals | [`Employee Salary Management – Requirements.md`](./Employee%20Salary%20Management%20%E2%80%93%20Requirements.md) |
| **Design System & UI Prototypes** | Soft Bento tokens, light/dark themes, 8 Stitch HTML prototypes | [`DESIGN.md`](./DESIGN.md) · [`acm-design/`](./acm-design/) |
| **Planning & Vertical Slices** | End-to-end build roadmap & feature specs/tickets | [`VERTICAL_SLICES.md`](./VERTICAL_SLICES.md) · [`.scratch/`](./.scratch/) |
| **Architecture & ER Diagrams** | System flow, 18-table DB ERD, AWS deployment, multi-tenant HLD | [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`docs/aws-architecture.drawio.png`](./docs/aws-architecture.drawio.png) · [`docs/multi-tenant-saas-hld.drawio.png`](./docs/multi-tenant-saas-hld.drawio.png) |
| **AI Workflow & Prompts** | Intentional 6-stage AI workflow, repo rules/skills, prompt log (290 prompts) | [`docs/AI_WORKFLOW.md`](./docs/AI_WORKFLOW.md) · [`docs/PROMPT_HISTORY.md`](./docs/PROMPT_HISTORY.md) · [`AGENTS.md`](./AGENTS.md) · [`.agents/`](./.agents/) |
| **Performance & Benchmarks** | 10k-scale indexes, SQL CTE & paginate-first fixes, before/after timings | [`docs/PERFORMANCE.md`](./docs/PERFORMANCE.md) |
| **Deployment Guides** | AWS Free Tier (EC2 + RDS + Caddy) & Render + Vercel PaaS guides | [`AWS_DEPLOYMENT.md`](./AWS_DEPLOYMENT.md) · [`DEPLOYMENT.md`](./DEPLOYMENT.md) |

---

## 1. Product Thinking & Design Approach

1. **Product Framing & Explicit Scoping**: Defined the single HR Manager persona, core workflows, and deliberate out-of-scope boundaries (SSO, payroll/tax, live FX, raise-cycle approvals, paid benchmarks) in [`Employee Salary Management – Requirements.md`](./Employee%20Salary%20Management%20%E2%80%93%20Requirements.md) before writing application code.
2. **Design System & Visual Prototyping**: Established the Soft Bento token system in [`DESIGN.md`](./DESIGN.md) / [`acm-design/acme_pay_design_system.md`](./acm-design/acme_pay_design_system.md) and designed every screen in Stitch UI (`acm-design/`) before coding.
3. **Vertical Slicing**: Decomposed delivery into 7 vertical slices across DB, API, UI, and tests in [`VERTICAL_SLICES.md`](./VERTICAL_SLICES.md).

---

## 2. Architecture & Database Design

```mermaid
flowchart LR
  UI["acm-fe (Next.js 16 + React 19 + Tailwind + shadcn/base-ui)"]
  Proxy["Caddy HTTPS Reverse Proxy (acm.digvijaysinh.site)"]
  API["acm-be (Express 5 + TypeScript + Joi + Helmet)"]
  SVC["Services & Domain Engine (payBandEngine, excel, auditTrail, dashboard)"]
  ORM["Sequelize 6 ORM + Transactional Audit Hooks"]
  DB[("PostgreSQL (13 migrations + 10k seed)")]

  UI -- "HTTPS + httpOnly JWT Cookies (/api/v1/*)" --> Proxy
  Proxy --> API --> SVC --> ORM --> DB
```

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the full ER diagram, request/audit sequence diagram, and AWS/multi-tenant diagrams.

### Database Schema

- **Auth & Core People**: `hrEmployees`, `employees`, `employeeSalaryDetails`
- **Pay Framework Masters**: `orgLevels`, `jobGroups`, `currencies`, `departments`, `locations` (pay multiplier + fixed USD FX rate), `orgLevelPayBands`
- **Audit Tables**: Dedicated immutable per-entity audit tables (`*Audit`) populated via Sequelize transactional hooks (`afterCreate`, `afterUpdate`, `afterDestroy`) capturing `changedBy`, action, and `oldValues` / `newValues` JSON snapshots.

### Core Capabilities

1. **HR Authentication (`/sign-in`)**: JWT access tokens + `httpOnly` refresh cookies, Node `crypto.scrypt` password hashing, and env-configurable login rate limiting (`LOGIN_RATE_LIMIT`, default `10` req / 15 min).
2. **Compensation Dashboard (`/dashboard`)**: Global country, department, and level filters driving 5 KPI cards (headcount, total yearly pay cost in USD, average pay, median pay, below/above band count), Pay Mix donut, Salary Spread histogram, Pay by Country/Department/Level drill-down bars, Pay Inside Band thirds, 30-day salary change delta, and Latest Changes feed.
3. **Employee Directory & Lifecycle (`/employees`)**: Server-side search, multi-facet filtering, sorting, and pagination at 10,000+ rows; single-employee create/edit with live local pay band calculation; soft-archive (`Mark as left`) preserving full history.
4. **Bulk Excel Import & Export (`/employees`)**: Downloadable `.xlsx` template with reference sheets; **all-or-nothing** transactional import returning row-level validation errors if any row fails; filtered or full `.xlsx` export.
5. **Pay Framework (`/pay-bands`)**: CRUD for Org Levels, Job Groups, Currencies, Locations, and Pay Scales with live local-currency band preview and referential integrity guards (`409 Conflict` when deleting masters in use).
6. **Audit Trail Inspector (`/audit-trail`)**: Immutable read-only audit log for all creates, updates, soft-deletes, and bulk imports with field-level `old → new` diffs, entity timeline panel, and RFC-4180 CSV export.

---

## 3. Intentional AI Development Workflow

1. **`/grill-me` → `/to-spec` → `/to-tickets`**: Resolved edge cases upfront and captured vertical-slice specs and context-sized tickets under `.scratch/*/spec.md` and `.scratch/*/issues/`.
2. **Rule-Guarded TDD (`/tdd` + `/implement`)**: Built under strict project standards (`AGENTS.md`, `.agents/rules/*`, `.agents/skills/testing-strategy`) with parallel subagents for independent slices.
3. **Dual-Axis `/code-review` & Live Perf Diagnosis**: Verified every slice on both **spec compliance** and **engineering standards**, then profiled and optimized live 10k-row queries.

Full details, representative prompt patterns, and the chronological log of **290 prompts** (`2026-12-02` – `2026-12-16 07:00 IST`, sensitive prompts omitted): [`docs/AI_WORKFLOW.md`](./docs/AI_WORKFLOW.md) · [`docs/PROMPT_HISTORY.md`](./docs/PROMPT_HISTORY.md).

---

## 4. Key Engineering Decisions & Trade-offs

Every engineering choice below reflects an intentional sacrifice—giving up one property (portability, write speed, PaaS simplicity, or partial success) to earn a higher-priority guarantee for ACME's HR workflow.

### Part 1: Database & Query Optimization Trade-offs

| Decision | What We Intentionally Gave Up (Cost Accepted) | What We Gained |
| :--- | :--- | :--- |
| **Single-Pass `MATERIALIZED` CTE + Live SQL Aggregations** | Cross-DB portability (locked into PostgreSQL `MATERIALIZED` CTEs, `CROSS JOIN LATERAL`, and `PERCENTILE_CONT(0.5)`) and `<10ms` cached reads—accepting ~50–95ms SQL compute + working-memory pressure per filtered request (`EXPLAIN ANALYZE` caught temp-disk spills on 256 MB RAM free-tier Postgres). | Eliminated 4× redundant 8-table scans (`~6.6s → 0.285s`) with **100% real-time accuracy** right after any salary edit, bulk import, or pay-band update—zero stale cache or refresh-job bugs. |
| **Paginate-First Directory Query with Conditional Joins** | A single uniform SQL path (`employee.repository.ts` branches between `DIRECTORY_MASTER_FROM_SQL` and `DIRECTORY_FROM_SQL` via `needsSalaryOrBandJoin`, plus a separate `summarySql` count pass); `band`-filtered or salary-sorted requests still pay the full join, and deep `OFFSET` pages stay `O(offset)`. | Default directory browsing (`pageSize=25`) skips joining salaries, currencies, and pay bands across all 10k rows (`2.84s–3.26s → 0.328s`) and hydrates full details only for the 25 visible rows. |
| **GIN Trigram (`pg_trgm`) + Partial Composite Indexes** | Faster bulk-write throughput and lean storage/RAM—every `employees` write updates 3 GIN trigram indexes + 7 B-tree/partial indexes, requiring chunked batching (`500`–`1,000` rows) in imports and seeds. | Sub-second substring `ILIKE '%...%'` search across `fullName`, `employeeCode`, and `jobTitle` directly inside PostgreSQL without operating Elasticsearch/OpenSearch. |
| **Partial Unique Indexes (`WHERE "deletedAt" IS NULL`)** | Simple table-wide `UNIQUE` constraints—migrations and Sequelize models must stay aligned on `deletedAt IS NULL` and `isCurrent = true` predicates. | Clean reuse of employee/master codes after soft-deletion while enforcing at most one current salary row per employee at the database level. |

### Part 2: General Architecture, Product & Deployment Trade-offs

| Decision | What We Intentionally Gave Up (Cost Accepted) | What We Gained |
| :--- | :--- | :--- |
| **Sequelize Transactional Hooks (`AsyncLocalStorage`) vs. DB Triggers** | Audit capture on out-of-band raw SQL edits—every application write must pass `transaction` inside `requestContext` (and `seed10k` explicitly passes `hooks: false`). | Automatic HR actor attribution (`changedBy`), `passwordHash` exclusion, semantic `IMPORT` actions, and atomic rollback alongside the mutation—kept testable in TypeScript rather than split into PL/pgSQL triggers. |
| **All-or-Nothing Bulk Excel Import** | Partial upload progress—1 invalid cell aborts the entire batch (up to 10k rows in one transaction) and forces HR to fix and re-upload the sheet. | Zero half-imported, corrupted salary records and exact `{ rowNumber, field, reason }` feedback so spreadsheets are fixed once. |
| **Soft-Delete (`LEFT`) & Master In-Use Guards** | Storage reclamation and carefree master cleanup—referenced Org Levels, Job Groups, Locations, and Pay Bands reject deletes with `409 Conflict`. | Unbroken salary history, full audit timelines, and protection against invalidating active employees' pay bands. |
| **Fixed FX Rates + Centralized USD Pay Bands** | Automatic tracking of daily market FX fluctuations (requires manual updates to `usdExchangeRate`). | Deterministic USD reporting, repeatable tests, and single-edit market adjustments via `Location.payMultiplier`. |
| **Node `crypto.scrypt` vs. `bcryptjs`** | Out-of-the-box bcrypt familiarity and backward compatibility without migrating existing hashes (handled via migration #13). | Native C++ password verification (`2.95s → 0.305s` login) without stalling the Node event loop on small CPUs. |
| **AWS EC2 (`t3.micro`) + Caddy + RDS vs. Render + Vercel Free Tier** | Zero-ops PaaS simplicity—taking on Docker Compose memory caps (`350m`/`350m`/`64m`), 2 GB EC2 swap, DNS `A` record, Caddy TLS, and CI/CD GHCR builds (so `t3.micro` never runs `tsc` or `next build` locally). | Eliminated 30–50s idle cold starts, removed `0.1 vCPU` database/CPU throttling (~23× faster dashboard, ~9.5× faster directory), and avoided Vercel SSO restrictions on public `acm.digvijaysinh.site`. |

---

## 5. Performance Benchmarks (10,000 Employees)

- **Zero full-table client loads**: `/employees` and `/audit-trail` use server-side SQL `LIMIT/OFFSET` pagination, filtering, and sorting.
- **Single-pass Materialized CTE & Paginate-First SQL**: Consolidated dashboard queries (`~6.6s → 0.285s`) and paginate-first employee directory queries (`~3.2s → 0.328s`).
- See [`docs/PERFORMANCE.md`](./docs/PERFORMANCE.md) for full indexing details, BE vs DB timing instrumentation, and benchmark tables.

---

## 6. Quickstart (Local Development)

### Prerequisites
- Node.js 20+ (CI uses Node `26.15.0` LTS)
- PostgreSQL 15+ running locally

### 1. Backend (`acm-be`)

```bash
cd acm-be
cp .env.example .env   # Configure DB_* and JWT_* values
npm install
npm run db:migrate
npm run db:seed:hr     # Seeds default HR Manager login (hr.manager@acme.com / AcmeHr2026!)
npm run db:seed:10k    # Seeds baseline masters, pay scales, and 10,000 employees
npm run dev            # Starts API on http://localhost:4000
```

### 2. Frontend (`acm-fe`)

```bash
cd acm-fe
cp .env.example .env.local   # BACKEND_API_URL=http://localhost:4000
npm install --legacy-peer-deps
npm run dev                  # Starts Next.js app on http://localhost:3000
```

---

## 7. Verification & Test Results

All automated unit, integration, typecheck, and lint checks pass:

| Package | Command | Result |
| :--- | :--- | :--- |
| `acm-be` | `npm test` (Vitest + Supertest) | **42 test files, 221 tests passed** |
| `acm-be` | `npm run typecheck` (`tsc --noEmit`) | **0 errors** |
| `acm-fe` | `npm test` (Vitest + React Testing Library) | **29 test files, 131 tests passed** |
| `acm-fe` | `npm run lint` (ESLint) | **0 errors** (1 React Compiler memoization warning) |
| `acm-fe` | `npx tsc --noEmit` | **0 errors** |

Playwright E2E specs live in `acm-fe/e2e/` (`landing.spec.ts`, `auth.spec.ts`, `protected-routes.spec.ts`, `compensation-masters.spec.ts`, `employee-lifecycle.spec.ts`, `employee-directory.spec.ts`, `audit-trail.spec.ts`, `dashboard.spec.ts`).

---

## 8. Possible Future Improvements

- **Read replicas & Redis cache-aside** (keyed by tenant/filter, invalidated on writes) when scaling from 10k to 500k+ employees.
- **Multi-tenant SaaS isolation & async import pipeline** (PostgreSQL Row-Level Security + S3/SQS workers, outlined in [`docs/multi-tenant-saas-hld.drawio.png`](./docs/multi-tenant-saas-hld.drawio.png)).
- **Role-based access control (RBAC)** for Finance vs. Regional HR Leads and scheduled FX rate sync with effective-dated snapshots.
