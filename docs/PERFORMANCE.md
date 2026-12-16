# Performance Considerations & 10k-Scale Benchmarks

ACME Salary Management is designed from the ground up so an HR Manager can search, filter, paginate, export, and analyze **10,000+ employees** in sub-second interactive response times—never loading all 10,000 rows into browser or Node.js memory.

---

## 1. 10,000-Employee Dataset Characteristics

The deterministic seed script ([`acm-be/src/db/seed10k.ts`](../acm-be/src/db/seed10k.ts)) populates:
- **10,000 employees** (`9,582` `ACTIVE`, `418` `LEFT`)
- **14 countries** (`United States`, `United Kingdom`, `Germany`, `India`, `Canada`, `Australia`, `Singapore`, `France`, `Netherlands`, `Ireland`, `Japan`, `Switzerland`, `Brazil`, `Sweden`)
- **12 currencies**, **7 departments**, **6 org levels** (`L1`–`L6`), **5 job groups**, and **30 org-level pay bands**
- Intentional distribution across `WITHIN`, `BELOW`, and `ABOVE` pay band statuses

---

## 2. Database Indexing Strategy

Dedicated performance migrations ensure PostgreSQL executes filtering, search, sorting, and aggregations via indexes rather than sequential scans:

- **Migration `20261208000011-add-employee-directory-indexes.cjs`**:
  - Enables `pg_trgm` extension and creates GIN trigram indexes (`gin_trgm_ops`) on `"employees"("fullName")`, `("employeeCode")`, and `("jobTitle")` so leading-wildcard `ILIKE '%...%'` searches stay fast.
  - B-tree indexes on `"departmentId"`, `"orgLevelId"`, `"locationId"`, `"jobGroupId"`, `"createdAt"`, and `"joinedAt"`.
  - Partial composite index on `"employeeSalaryDetails"("isCurrent", "employeeId") WHERE "deletedAt" IS NULL`.
- **Migration `20261209000012-add-dashboard-performance-indexes.cjs`**:
  - Partial covering filter index on `"employees"("status", "locationId", "departmentId", "orgLevelId") WHERE "deletedAt" IS NULL`.
  - Composite descending index on `"employeeSalaryDetails"("employeeId", "createdAt" DESC) WHERE "deletedAt" IS NULL` for 30-day salary delta calculations.
  - Descending `changedAt DESC` indexes on `"employeesAudit"` and `"employeeSalaryDetailsAudit"` for the dashboard Latest Changes feed.

---

## 3. Implemented Optimizations

### A. Single-Pass Materialized CTE Dashboard (`PR #22`)

- **Before**: `dashboard.service.ts` executed 4 separate queries (`getKpis`, `getPayByCountry`, `getPayByDepartment`, `getPayByOrgLevel`), each scanning and joining 8 tables across ~9,582 active employees 4 times per dashboard load.
- **After** ([`acm-be/src/repositories/dashboard.repository.ts`](../acm-be/src/repositories/dashboard.repository.ts)): `getAggregatedMetrics` computes `filtered_employees AS MATERIALIZED (...)` **once** and derives KPIs (`PERCENTILE_CONT(0.5)` median, band counts, band thirds, pay mix, salary spread histogram) and country/department/org-level breakdowns via `row_to_json` / `json_agg` sub-selects in a single DB round trip.

### B. Paginate-First Employee Directory (`PR #23`)

- **Before**: Every directory page/sort request joined all 7 tables + lateral band arithmetic across 10k rows before slicing 20 rows.
- **After** ([`acm-be/src/repositories/employee.repository.ts`](../acm-be/src/repositories/employee.repository.ts)):
  - When neither `band` filter nor `salary` sort is active, `pageIdsSql` filters and paginates (`LIMIT / OFFSET`) across employees + lightweight master tables (`DIRECTORY_MASTER_FROM_SQL`) first.
  - `hydrateEmployeesInOrder` then fetches full salary, currency, and pay-band attributes **only for the 20 returned employee IDs**.

### C. Native `crypto.scrypt` Authentication (`PR #20`)

- **Before**: Pure-JavaScript `bcryptjs` at cost factor 12 blocked the Node event loop for ~2.5s+ on constrained CPUs (`0.1 vCPU`).
- **After** ([`acm-be/src/utils/password.ts`](../acm-be/src/utils/password.ts) + migration `20261212000013`): Uses Node's native C++ `crypto.scrypt` (`N=16384, r=8, p=1`, keylen `64`) with constant-time `timingSafeEqual` verification, slashing login CPU time to milliseconds.

### D. Request-Level BE vs DB Timing Instrumentation

[`acm-be/src/utils/queryTiming.ts`](../acm-be/src/utils/queryTiming.ts) tracks per-query execution inside `AsyncLocalStorage` on `/api/v1/dashboard` and `/api/v1/employees` requests, logging `durationMs`, `beTimeMs`, `dbWallTimeMs`, `dbTotalQueryMs`, `dbQueryCount`, `bePercent`, and `dbPercent` in structured Winston logs.

### E. Cold-Start Resilience (`PR #24` + AWS EC2 Production Move `PR #25/#26`)

- `SignInForm` warms `/api/health` on mount with a non-blocking banner if cold-starting (`PR #24`).
- Moving primary hosting from Render free tier to **AWS EC2 (`t3.micro`) + Caddy HTTPS + Amazon RDS (`db.t4g.micro`)** eliminated idle spin-down cold starts completely.

---

## 4. Measured Before vs After Benchmarks

| Endpoint (10,000 Seeded Employees) | Before (Render `0.1 vCPU` Baseline) | After (Live AWS `https://acm.digvijaysinh.site`) | Speedup |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/auth/login` | `2.95s` (pure-JS `bcryptjs`) | **`0.305s`** (`crypto.scrypt`) | **~9.7× faster** |
| `GET /api/v1/dashboard` | `6.48s – 6.63s` (4× 8-table scans) | **`0.285s`** (1× Materialized CTE) | **~23× faster** |
| `GET /api/v1/employees?page=1&pageSize=20` | `2.84s – 3.26s` (full-join pagination) | **`0.328s`** (paginate-first + hydration) | **~9.5× faster** |
| Cold Start After Idle | `30s – 50s` (Render free sleep) | **`0s`** (always-on EC2 + Caddy) | **Eliminated** |

*(Before measurements recorded in [`.scratch/performance-optimization/proposals.md`](../.scratch/performance-optimization/proposals.md); After measurements observed live end-to-end over HTTPS against `https://acm.digvijaysinh.site` on Dec 16, 2026.)*

---

## 5. Memory & Bulk-Operation Guardrails

- **Zero 10k-Row Client Loads**: Both `/employees` and `/audit-trail` enforce server-side pagination, filtering, and sorting.
- **Chunked Bulk Inserts**: `employeeExcel.service.ts` validates imported rows in chunks of 1,000 for duplicate checks and bulk inserts in chunks of 500 inside one transaction (capped at 10,000 rows / 10 MB upload).
- **Container Memory Bounds**: `docker-compose.prod.yml` constrains containers (`acm-be: 350m`, `acm-fe: 350m`, `acm-caddy: 64m`) with a 2 GB EC2 swap guardrail.

---

## 6. Future Scale-Out Options (100k–1M+ Employees)

1. **Keyset / Cursor Pagination**: Replace `OFFSET` pagination on deep pages (`page > 100`) with `(createdAt, id)` keyset cursors.
2. **Short-TTL Cache / Read Replicas**: Cache filtered dashboard payloads in Redis keyed by `(country, department, orgLevel)` with write-time invalidation, and route analytical reads to a Postgres Read Replica.
3. **Async Queue for Large Imports**: Offload >10k-row `.xlsx` validation/commits to S3 + SQS worker jobs (detailed in [`docs/multi-tenant-saas-hld.drawio.png`](./multi-tenant-saas-hld.drawio.png)).
