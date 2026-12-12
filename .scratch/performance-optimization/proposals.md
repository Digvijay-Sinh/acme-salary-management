# Backend & Database Performance Optimization Proposals

**Context:** Measured directly against the live Render deployment (`acm-be` on `0.1 vCPU / 512 MB RAM` + `acm-postgres` on `0.1 vCPU / 256 MB RAM`, 10,000 seeded employees).

## Observed Baseline Latency (Direct to Render)

| Endpoint | Observed Time | Notes |
| :--- | :--- | :--- |
| `GET /health` | `0.47s – 0.61s` | Baseline network RTT + TLS (no DB work) |
| `POST /api/v1/auth/login` | `2.95s` | Single-row lookup + password verification |
| `GET /api/v1/employees` | `2.84s – 3.26s` | Paginated directory + summary counts |
| `GET /api/v1/dashboard` | `6.48s – 6.63s` | KPIs + country/department/org-level breakdowns + recent changes |

---

## Proposal 1: Speed Up Login (`POST /api/v1/auth/login`)

- **Current Bottleneck:**
  - `acm-be/src/services/auth.service.ts` uses `bcryptjs` (pure JavaScript implementation, no native C++ bindings).
  - `acm-be/src/db/seedHrEmployee.ts` hashes passwords with cost factor `12` (`bcrypt.hash(password, 12)`).
  - On Render's `0.1 vCPU` free tier, pure-JS `bcryptjs` at cost 12 takes ~2.5s+ per `bcrypt.compare`.
- **Proposed Optimization:**
  1. Replace `bcryptjs` with native `bcrypt` (or Node's built-in `crypto.scrypt`).
  2. Reduce bcrypt cost factor from `12` to `10` (~4× fewer iterations while remaining OWASP-compliant).
  3. Update `seedHrEmployee.ts` (and re-hash existing seeded HR account or support transparent re-hash on login).
- **Expected Impact:** Login time drops from `~2.95s` to `<0.5s – 0.7s` (near network RTT).

---

## Proposal 2: Consolidate & Cache Dashboard Aggregations (`GET /api/v1/dashboard`)

- **Current Bottleneck:**
  - `acm-be/src/services/dashboard.service.ts` (`getDashboard`) fires 6 DB queries in parallel via `Promise.all`.
  - 4 of those queries (`getKpis`, `getPayByCountry`, `getPayByDepartment`, `getPayByOrgLevel`) each independently execute `buildFilteredEmployeesCte` (`acm-be/src/repositories/dashboard.repository.ts`), joining 8 tables (`employees`, `locations`, `departments`, `orgLevels`, `employeeSalaryDetails`, `currencies` ×2, `orgLevelPayBands`) and computing `CROSS JOIN LATERAL` + `ROUND`/`CASE` across all ~9,582 active employees **4 separate times** per request.
- **Proposed Optimization:**
  1. **Single-pass SQL aggregation:** Consolidate `getKpis`, `getPayByCountry`, `getPayByDepartment`, and `getPayByOrgLevel` into a single query using a shared `filtered_employees` CTE + `GROUPING SETS` (or `JSON_AGG` sub-selects) so the 10k-row 8-table join runs once instead of 4 times.
  2. **Short-TTL in-memory cache:** Cache dashboard responses keyed by `{country, department, orgLevel}` (e.g., 30–60s TTL) and invalidate on employee, salary, pay-band, or master-data mutations.
- **Expected Impact:** ~75% reduction in DB/CPU work on cold cache; `<50ms` server time on cache hit.

---

## Proposal 3: Paginate-First & Decouple Summary Counts (`GET /api/v1/employees`)

- **Current Bottleneck:**
  - `acm-be/src/repositories/employee.repository.ts` runs `DIRECTORY_FROM_SQL` (7 joins + `BAND_STATUS_SQL` arithmetic) across all matching rows in the 10k dataset on every page/sort/filter request to compute `SummaryRow` (`activeCount`, `leftCount`, `withinCount`, `belowCount`, `aboveCount`) alongside the 20-row page.
  - `search` uses leading-wildcard `ILIKE '%...%'` across 3 columns (`fullName`, `employeeCode`, `jobTitle`).
- **Proposed Optimization:**
  1. **Paginate before joining display/band tables:** When neither `band` filter nor `salary` sort is active, filter/sort/limit to the 20 `employees.id` rows first, and join `currencies`, `employeeSalaryDetails`, and `orgLevelPayBands` only for those 20 rows.
  2. **Decouple or cache summary counts:** Cache or compute summary counts separately from pagination/sorting so page navigation and sorting don't re-scan all 10k rows.
  3. **Trigram (`pg_trgm`) GIN indexes (optional):** Add `pg_trgm` GIN indexes on `fullName`, `employeeCode`, and `jobTitle` to accelerate leading-wildcard `ILIKE '%...%'` searches.
- **Expected Impact:** Page loads and sorting drop from `~2.8s – 3.3s` to `<1s` (near network RTT).
