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
| **AI Workflow & Prompts** | Intentional 6-stage AI workflow, repo rules/skills, complete prompt log (297 prompts) | [`docs/AI_WORKFLOW.md`](./docs/AI_WORKFLOW.md) · [`docs/PROMPT_HISTORY.md`](./docs/PROMPT_HISTORY.md) · [`AGENTS.md`](./AGENTS.md) · [`.agents/`](./.agents/) |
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

Full details, representative prompt patterns, and the complete sanitized chronological log of all **297 prompts** (`2026-12-02` – `2026-12-16 07:00 IST`): [`docs/AI_WORKFLOW.md`](./docs/AI_WORKFLOW.md) · [`docs/PROMPT_HISTORY.md`](./docs/PROMPT_HISTORY.md).

---

## 4. Key Engineering Decisions & Trade-offs

| Decision | Choice Made | Trade-off & Reasoning |
| :--- | :--- | :--- |
| **Database & Scale** | PostgreSQL + 13 Sequelize migrations + GIN/B-tree/partial indexes | Chosen over SQLite so concurrent writes, `PERCENTILE_CONT(0.5)` median queries, and `pg_trgm` 10k-row searches execute natively in SQL. |
| **Band Calculation** | Base pay vs `USD band * location.payMultiplier * currency.usdExchangeRate` | Keeps global pay scales centralized in USD while showing local-currency ranges; fixed FX ensures deterministic totals and tests. |
| **Bulk Import Semantics** | All-or-nothing single DB transaction | Prevents partial spreadsheet imports; returns exact row numbers and reasons so the file is fixed once and re-uploaded. |
| **Audit Logging** | Sequelize hooks bound to caller transaction + `AsyncLocalStorage` `changedBy` | Guarantees no mutation can bypass the audit trail, excluding sensitive fields like `passwordHash`. |
| **Soft-Delete for Employees** | Mark as `LEFT` (`leftAt`) instead of hard `DELETE` | Preserves historical salary and audit records for compliance and timeline inspection. |
| **Auth Hashing** | Node native `crypto.scrypt` (`N=16384, r=8, p=1`) | Eliminates pure-JS `bcryptjs` CPU stalls (~2.95s → ~0.31s login) with standard constant-time verification. |
| **Hosting Topology** | AWS EC2 (`t3.micro`) + Caddy HTTPS + RDS (`db.t4g.micro`) | Eliminates Render free-tier idle cold starts (30–50s) while keeping Render + Vercel configs ready in `render.yaml` / `DEPLOYMENT.md`. |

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
