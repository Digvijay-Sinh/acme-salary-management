# ACME Salary Management

Web-based employee salary management platform built for ACME's HR Manager to replace spreadsheets across **10,000+ employees** in multiple countries—enabling fast search, compensation framework management, atomic Excel import/export, immutable audit trails, and instant answers to *"How do we pay people?"*

---

## 1. Product Thinking & Design Approach

1. **Market & Domain Research**: Researched existing compensation tools and how multinational organizations structure pay scales, pay bands, location multipliers, and multi-currency reporting.
2. **Product Framing & Scoping**: Defined the HR Manager persona, core user flows, and explicit non-goals (SSO, payroll, live FX, raise-cycle approvals) in [Employee Salary Management – Requirements.md](./Employee%20Salary%20Management%20%E2%80%93%20Requirements.md).
3. **Design System & Screen-by-Screen UI**: Established the visual system in [DESIGN.md](./DESIGN.md) and designed every screen in Stitch UI (`acm-design/`)—refining navigation, dashboard KPIs, form fields, and audit-diff readability before writing application code.
4. **Vertical Slicing**: Decomposed the build into end-to-end deliverable slices in [VERTICAL_SLICES.md](./VERTICAL_SLICES.md).

---

## 2. Architecture & Database Design

```mermaid
flowchart LR
  UI["acm-fe (Next.js 16 + React 19 + Tailwind + shadcn/base-ui)"]
  API["acm-be (Express 5 + TypeScript + Joi + Helmet)"]
  SVC["Services & Domain Engine (payBandEngine, excel, auditTrail, dashboard)"]
  ORM["Sequelize 6 ORM + Transactional Audit Hooks"]
  DB[("PostgreSQL (12 migrations + 10k seed)")]

  UI -- "HTTP + JWT / httpOnly Refresh Cookie (/api/v1/*)" --> API
  API --> SVC
  SVC --> ORM
  ORM --> DB
```

### Database Schema

- **Auth & Core People**: `hr_employees`, `employees`, `employee_salary_details`
- **Pay Framework Masters**: `org_levels`, `job_groups`, `currencies`, `departments`, `locations` (pay multiplier + fixed USD FX rate), `org_level_pay_bands`
- **Audit Tables**: Dedicated per-entity audit tables (`*_audits`) populated via Sequelize transactional hooks (`afterCreate`, `afterUpdate`, `afterDestroy`) capturing `changedBy`, action, and `oldValues` / `newValues` snapshots.

### Core Capabilities

1. **HR Authentication (`/sign-in`)**: JWT access tokens + `httpOnly` refresh cookies, bcrypt password hashing, and env-configurable login rate limiting (`LOGIN_RATE_LIMIT`, default `10` req / 15 min).
2. **Compensation Dashboard (`/dashboard`)**: Global country, department, and level filters driving 5 KPI cards (headcount, total yearly pay cost in USD, average pay, median pay, below/above band count), Pay Mix donut, Salary Spread histogram, Pay by Country/Department/Level drill-down bars, Pay Inside Band thirds, 30-day salary change delta, and Latest Changes feed.
3. **Employee Directory & Lifecycle (`/employees`)**: Server-side search, multi-facet filtering, sorting, and pagination at 10,000+ rows; single-employee create/edit with live local pay band calculation; soft-archive (`Mark as Left`) preserving full history.
4. **Bulk Excel Import & Export (`/employees`)**: Downloadable `.xlsx` template with reference sheets; **all-or-nothing** transactional import returning row-level validation errors if any row fails; filtered or full `.xlsx` export.
5. **Pay Framework (`/pay-bands`)**: CRUD for Org Levels, Job Groups, Currencies, Locations, and Pay Scales with live local-currency band preview and referential integrity guards (cannot delete masters in use by active employees).
6. **Audit Trail Inspector (`/audit-trail`)**: Immutable audit log for all creates, updates, soft-deletes, and bulk imports with field-level `old -> new` diffs, entity timeline panel, and RFC-4180 CSV export.

---

## 3. Intentional AI Development Workflow

This project was built using a structured, repeatable AI workflow rather than ad-hoc prompting:

1. **`/grill-me` (Design Alignment)**: Interviewed against each feature idea upfront to resolve edge cases, data-model boundaries, and UX trade-offs before writing specs.
2. **`/to-spec` (Formal Specification)**: Captured aligned decisions into feature specs under `.scratch/*/spec.md` (`hr-auth`, `compensation-masters`, `pay-scales`, `single-employee-lifecycle`, `employee-directory-at-scale`, `bulk-excel-import-export`, `audit-trail-inspector`, `compensation-dashboard`).
3. **`/to-tickets` (Context-Sized Slices)**: Split large specs (e.g., `compensation-masters`, `compensation-dashboard`) into independent vertical-slice tickets under `.scratch/*/issues/` so each unit fits cleanly within a focused context window.
4. **`/implement` + `/tdd` (Test-Driven Delivery)**: Implemented each ticket following repo rules (`AGENTS.md`, `.agents/rules/backend-standards.md`, `.agents/rules/nextjs-react-standards.md`, `.agents/rules/design-rules.md`) and `.agents/skills/testing-strategy`.
5. **`/code-review` (Dual-Axis Review)**: Ran parallel review agents after implementation to verify both **spec compliance** and **code/engineering standards**, alongside Vitest + Playwright E2E checks.

---

## 4. Key Engineering Decisions & Trade-offs

| Decision | Choice Made | Trade-off & Reasoning |
| --- | --- | --- |
| **Database & Scale** | PostgreSQL + Sequelize migrations + targeted B-tree/composite indexes | Moved beyond SQLite so concurrent writes, `PERCENTILE_CONT(0.5)` median queries, and indexed 10k-row aggregations run natively in SQL without loading rows into Node memory. |
| **Band Calculation** | Base pay evaluated against `USD band * location.payMultiplier * currency.usdExchangeRate` | Keeps global pay scales centralized in USD while giving HR local-currency bands. Fixed FX rates (instead of live FX APIs) ensure deterministic reporting and tests. |
| **Bulk Import Semantics** | All-or-nothing single DB transaction | Prevents partial spreadsheet imports that leave HR guessing which rows succeeded; returns exact row numbers and reasons so the file is fixed once and re-uploaded. |
| **Audit Logging** | Sequelize hooks bound to caller transaction + `changedBy` | Guarantees no mutation can bypass the audit trail, even in bulk imports, at the cost of requiring callers to pass `transaction` and `userId` context. |
| **Soft-Delete for Employees** | Mark as `LEFT` (`deletedAt`) instead of hard `DELETE` | Preserves historical salary and audit records for compliance and timeline inspection. |
| **Login Rate Limiter** | Env-configurable (`LOGIN_RATE_LIMIT`, default `10`) | Keeps strict brute-force protection in production and unit tests while allowing E2E Playwright suites to run without 429 lockouts. |

---

## 5. Performance Considerations (10,000+ Employees)

- **Zero full-table client loads**: `/employees` and `/audit-trail` use server-side SQL `LIMIT/OFFSET` pagination, filtering, and sorting.
- **SQL-side Dashboard Aggregations**: KPI totals, `PERCENTILE_CONT(0.5)` median, histogram buckets, and band-position breakdowns are computed in PostgreSQL rather than fetching 10k records into JavaScript.
- **Dedicated Performance Indexes**: Migrations `20261208000011-add-employee-directory-indexes.cjs` and `20261209000012-add-dashboard-performance-indexes.cjs` index employee status, location, department, org level, job group, and salary lookup keys.

---

## 6. Quickstart (Local Development)

### Prerequisites
- Node.js 20+
- PostgreSQL 15+ running locally

### 1. Backend (`acm-be`)

```bash
cd acm-be
cp .env.example .env   # Configure DB_* and JWT_* values
npm install
npm run db:migrate
npm run db:seed:hr     # Seeds default HR Manager login
npm run db:seed:10k    # Seeds baseline masters, pay scales, and 10,000 employees
npm run dev            # Starts API on http://localhost:4000
```

### 2. Frontend (`acm-fe`)

```bash
cd acm-fe
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
npm install
npm run dev                  # Starts Next.js app on http://localhost:3000
```

---

## 7. Verification & Test Results

All automated unit, integration, typecheck, and lint checks pass:

| Package | Command | Result |
| --- | --- | --- |
| `acm-be` | `npm test` (Vitest + Supertest) | **40 test files, 209 tests passed** |
| `acm-be` | `npm run typecheck` (`tsc --noEmit`) | **0 errors** |
| `acm-fe` | `npm test` (Vitest + React Testing Library) | **29 test files, 127 tests passed** |
| `acm-fe` | `npm run lint` (ESLint) | **0 errors** (1 React Compiler memoization warning) |
| `acm-fe` | `npx tsc --noEmit` | **0 errors** |

Playwright E2E specs live in `acm-fe/e2e/` (`compensation-masters.spec.ts`, `pay-bands.spec.ts`, `employee-lifecycle.spec.ts`, `audit-trail.spec.ts`, `dashboard.spec.ts`).

---

## 8. Possible Future Improvements

- **Read replicas / materialized views** if headcount grows from 10k to 500k+ and dashboard filters need sub-10ms responses.
- **Role-based access control (RBAC)** for Finance vs. Regional HR Leads (currently scoped to single HR Manager persona).
- **Scheduled FX rate sync** with effective-dated historical rate snapshots for multi-year compensation trend reporting.
