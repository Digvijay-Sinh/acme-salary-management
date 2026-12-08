# Employee Directory at Scale (10k Seed, Search, Filters & Paging) Spec

**Feature slug:** `employee-directory-at-scale`  
**Status:** `ready-for-agent`  
**Slice:** Slice 4 (`VERTICAL_SLICES.md`)  
**Design references:** `acm-design/employees/code.html`

---

## Problem Statement

While Slice 3 enables single-employee CRUD and pay band checks, the Employees directory currently loads an unpaginated list without server-side search, multi-criteria filtering, pay band status filtering, sorting, or realistic volume data. At target scale (**10,000+ employees** across multiple countries, departments, org levels, currencies, and band statuses), an HR Manager cannot quickly find an employee by name, ID, or job title, isolate underpaid or overpaid staff (`BELOW` / `WITHIN` / `ABOVE`), switch between `ACTIVE` and `LEFT` records, paginate smoothly without loading thousands of rows into memory, or deep-link directly from Dashboard drill-downs into pre-filtered employee views.

---

## Solution

Deliver a scalable, URL-synchronized **Employee Directory at Scale** backed by a 10,000-row realistic seed dataset, database indexing, and SQL-level search/filter/band-evaluation/pagination:

1. **Database Indexes & 10k Seed (`acm-be`):**
   - Add a migration verifying and adding indexes on `employees` (trigram/search indexes on `fullName`, `employeeCode`, and `jobTitle`, plus B-tree indexes on `departmentId`, `orgLevelId`, `locationId`, `jobGroupId`, `createdAt`, and `joinedAt`) and `employeeSalaryDetails` (`isCurrent`, `employeeId`).
   - Provide an idempotent CLI seed script (`db:seed:10k`) that first ensures realistic compensation masters exist (`Currencies`, `Departments`, `Locations`, `OrgLevels`, `JobGroups`, and `OrgLevelPayBands`) and then seeds **10,000 total employees** (~9,582 `ACTIVE`, ~418 `LEFT`) with current salary details distributed across countries, departments, org levels, currencies, and `BELOW` / `WITHIN` / `ABOVE` pay bands. Support a `--reset` flag for clean re-seeding while skipping by default if `>= 10,000` employees already exist.
2. **Server-Side Search, Filtering, Band Classification & Pagination (`GET /api/v1/employees`):**
   - Compute localized pay band thresholds and band status (`BELOW`, `WITHIN`, `ABOVE`) directly in SQL using the same rounding and multiplier rules as the domain `payBandEngine`, so filtering by `band` and computing `bandCounts` work accurately across 10,000+ rows without loading the dataset into memory.
   - Support human-readable filter parameters (`country`, `department`, `level`, `band`, `status`, `search`) as well as UUIDs where applicable, plus server-side sorting (`name`, `employeeCode`, `salary`, `level`, `joinedAt`, `createdAt`) and pagination (`page`, `pageSize`, `totalCount`, `totalPages`).
   - Return `{ employees, pagination, summary }` including `activeCount`, `leftCount`, and `bandCounts` (`all`, `within`, `below`, `above`).
3. **Employees Directory UI & URL Query Sync (`acm-fe`):**
   - Upgrade the Employees directory screen to match `acm-design/employees/code.html`: search input, Country / Department / Level / Status (`Active` default) dropdowns, Pay Band quick-filter pills with live counts, **Clear filters** action, clickable column sort headers (**Employee**, **Level**, **Yearly salary**), and pagination footer (`Previous`, numbered page buttons with ellipsis, `Next`, and `25 / 50 / 100` page-size selector).
   - Synchronize all active filters, sorting, and pagination state with URL query parameters (`?search=...&country=...&department=...&level=...&status=...&band=...&sortBy=...&sortOrder=...&page=...&pageSize=...`) so views are shareable, survive reloads, and support Slice 7 Dashboard drill-downs.

---

## User Stories

1. As an HR Manager, I want the database seeded with realistic compensation masters, pay scales, and 10,000 employees across countries, departments, levels, and band statuses, so that I can test and use the directory at realistic enterprise scale.
2. As a developer or operator, I want the 10k seed script to be idempotent by default and support a `--reset` flag, so that running it repeatedly is safe and fast.
3. As an HR Manager, I want to search employees by full name, employee ID (`employeeCode`), or job title (`jobTitle`) case-insensitively, so that I can locate any person in seconds.
4. As an HR Manager, I want to filter employees by **Country**, **Department**, **Org Level**, and **Employment Status** (`Active`, `Left`, `All`), so that I can narrow the directory to the exact cohort I am reviewing.
5. As an HR Manager, I want the **Status** filter to default to `Active` when no status is specified in the URL, so that day-to-day directory browsing focuses on current employees while still letting me inspect `Left` or `All` employees on demand.
6. As an HR Manager, I want quick **Pay Band** filter pills (**All**, **Within band**, **Below band**, **Above band**) displaying live counts for the current filter scope, so that I can immediately spot and drill into compensation outliers.
7. As an HR Manager, I want to combine search, dropdown filters, and pay band pills simultaneously, so that I can answer targeted questions like *"Senior engineers in Germany paid below band"*.
8. As an HR Manager, I want a **Clear filters** button that resets search, dropdowns, band filter, sorting, and page back to defaults, so that I can return to the full active directory in one click.
9. As an HR Manager, I want to sort the directory by **Employee** (name), **Level** (rank order), or **Yearly salary** (total pay) in ascending or descending order, so that I can rank and compare employees easily.
10. As an HR Manager, I want fast server-side pagination (`25`, `50`, or `100` rows per page) with `Previous`, numbered page buttons, `Next`, and a clear range summary (e.g., `1–25 of 9,582 · Page 1 of 384`), so that the UI stays responsive at 10,000+ rows.
11. As an HR Manager, I want all filters, sort order, and page state reflected in the URL query parameters, so that I can bookmark, share, or refresh a filtered view without losing my place.
12. As an HR Manager navigating from a future Dashboard chart or KPI card (e.g., `/employees?band=below&country=Germany`), I want the Employees directory to initialize its controls and fetch matching server results directly from the URL query parameters.
13. As an HR Manager, I want to see each employee's local yearly salary and USD equivalent, pay band status chip, employment status chip, and quick **Edit** / **Mark as left** actions directly in the table, so that directory workflows remain seamless.
14. As an HR Manager, I want a clear empty state with a **Clear filters** action when no employees match the active criteria, so that I can recover without dead ends.

---

## Implementation Decisions

### 1. Database Indexes & 10k Seed (`acm-be`)
- **Indexes Migration:**
  - Enable `pg_trgm` (where supported) and add GIN trigram indexes on `employees.fullName`, `employees.employeeCode`, and `employees.jobTitle` for fast case-insensitive substring (`ILIKE`) searches.
  - Add supporting B-tree indexes on `employees.departmentId`, `employees.orgLevelId`, `employees.locationId`, `employees.jobGroupId`, `employees.createdAt`, and `employees.joinedAt`, plus a composite/partial index on `employeeSalaryDetails(isCurrent, employeeId)` for fast current-salary joins.
- **10k CLI Seed Script (`db:seed:10k`):**
  - Idempotently seed realistic compensation masters before employees: currencies (USD base + international currencies), departments, 10–14 realistic country locations with market pay multipliers, 6 org levels (`L1`–`L6`), 5+ job groups, and a full `OrgLevelPayBand` matrix.
  - Seed **10,000 total employees** (~9,582 `ACTIVE`, ~418 `LEFT`) with `EmployeeSalaryDetail` (`isCurrent: true`) records distributed realistically across countries, departments, levels, currencies, and `BELOW` / `WITHIN` / `ABOVE` pay bands.
  - Use batched bulk inserts without per-row audit hooks so seeding completes in a few seconds; skip by default if `>= 10,000` employees already exist, and support `--reset` to truncate/wipe employee & salary data and re-seed cleanly.

### 2. Backend Query & Response Contract (`GET /api/v1/employees`)
- **Query Parameters:**
  - `search`: optional string, trimmed, matched case-insensitively (`ILIKE`) across `fullName`, `employeeCode`, and `jobTitle`.
  - `country`: optional string (matches `Location.country` case-insensitively, or `Location.id` if a UUID is passed).
  - `department`: optional string (matches `Department.code` case-insensitively, or `Department.id` if a UUID is passed).
  - `level`: optional string (matches `OrgLevel.code` case-insensitively, or `OrgLevel.id` if a UUID is passed).
  - `band`: optional enum (`below` | `within` | `above`, case-insensitive).
  - `status`: optional enum (`active` | `left` | `all`, case-insensitive; defaults to `active` when omitted, or supports `all`).
  - `sortBy`: optional enum (`name` | `employeeCode` | `salary` | `level` | `joinedAt` | `createdAt`; defaults to `createdAt` desc, `fullName` asc).
  - `sortOrder`: optional enum (`asc` | `desc`).
  - `page`: positive integer (default `1`).
  - `pageSize`: integer `1..100` (default `25`).
- **SQL Band Classification & Pagination:**
  - Compute `localMin = ROUND((pb.minBasePayUsd * loc.payMultiplier * COALESCE(salCur.usdExchangeRate, locCur.usdExchangeRate))::numeric, 2)` and `localMax` in SQL so `band` filtering, `totalCount`, `bandCounts` (`all`, `within`, `below`, `above`), and `ORDER BY` + `LIMIT/OFFSET` execute entirely in PostgreSQL without loading 10,000 rows into Node memory.
  - Compute `summary` (`activeCount`, `leftCount`, and `bandCounts` scoped to the active non-band filters) via aggregate queries.
- **Response Shape:**
  - Return `{ employees, pagination: { page, pageSize, totalCount, totalPages }, summary: { activeCount, leftCount, bandCounts: { all, within, below, above } } }`.

### 3. Frontend Directory & URL Synchronization (`acm-fe`)
- **Filter & Search Bar:**
  - Debounced search input (`search`) + dropdowns for **Country** (`country`), **Department** (`department`), **Level** (`level`), and **Status** (`status`, defaulting to `active`) + **Pay band** quick-filter pills (`All`, `Within band`, `Below band`, `Above band`) showing live counts + **Clear filters** button.
  - Omit Slice 5 Excel Import/Export buttons; retain **+ Add employee** CTA and row-level **Edit** and **Mark as left** actions.
- **Sortable Table & Pagination Footer:**
  - Clickable sort headers on **Employee**, **Level**, and **Yearly salary** with visual sort direction indicators.
  - Pagination footer showing range summary (`1–25 of N · Page X of Y`), `Previous`, numbered page buttons with ellipsis, `Next`, and a `25 / 50 / 100` page-size selector.
- **URL Query-Param Sync:**
  - Initialize directory state from `useSearchParams()`, update URL query parameters cleanly on filter/sort/page changes (resetting `page` to `1` when any filter or `pageSize` changes), and fetch from `GET /api/v1/employees` whenever query state changes.
  - Server-render initial page data using URL searchParams so initial load has zero flash of unstyled/unfiltered content.

---

## Testing Decisions

A good test verifies **external behavior** through the highest practical seam rather than asserting internal implementation details (like specific SQL strings or private helper calls).

### Proposed Testing Seams
1. **Backend HTTP/API Seam (`GET /api/v1/employees` via Supertest against Postgres):**
   - Server pagination correctness (`page`, `pageSize`, `totalCount`, `totalPages`, non-overlapping slices, out-of-range pages).
   - Combined search (`fullName`, `employeeCode`, `jobTitle`) + multi-criteria filters (`country`, `department`, `level`, `status`, `band`) accuracy and `summary.bandCounts` accuracy.
   - SQL band classification parity with `payBandEngine` (`BELOW`, `WITHIN`, `ABOVE`, `null` when no band exists).
   - Sorting accuracy across `name`, `level`, and `salary`.
   - Prior art: existing route integration tests in `acm-be/src/routes/employee.routes.test.ts`.
2. **Backend Scale & Performance Seam (10k Seed + Query Latency Sanity Check):**
   - Verify the 10k seed script creates 10,000 employees with expected status/band distribution and is idempotent on re-run.
   - Verify `GET /api/v1/employees` with combined filters, band filter, search, and pagination responds well within acceptable latency (e.g., `< 200ms`–`500ms`) against 10,000 rows.
3. **Frontend Component / Workspace Seam (Vitest + React Testing Library):**
   - URL query-param synchronization: initializing from `?band=below&country=Germany&page=2`, updating URL params on filter/pill/sort/page changes, resetting to page 1 on filter change, and clearing all params on **Clear filters**.
   - Rendering pagination summary, disabled/enabled Previous/Next states, and empty-state recovery.
   - Prior art: existing component tests in `acm-fe/src/components/employees/employees-list-workspace.test.tsx`.

---

## Out of Scope

- **Bulk Excel Import & Filtered/Full `.xlsx` Export** buttons, modal, and endpoints (deferred to **Slice 5**).
- **Audit Trail screen & Timeline Inspector** (deferred to **Slice 6**).
- **Compensation Dashboard & Analytics charts** (deferred to **Slice 7**, though Slice 4's URL query-param contract is designed to support Slice 7's drill-down links).
- **Top-nav global search bar** wiring (outside the Employees directory card).

---

## Further Notes

- Ensure `bandCounts` in `summary` always reflect the current `search`, `country`, `department`, `level`, and `status` filters (excluding `band` itself) so switching between `All`, `Within band`, `Below band`, and `Above band` pills always shows accurate, consistent counts.
- Ensure `LEFT` employees continue to display their preserved salary and band status in the directory when `status=left` or `status=all` is selected, with **Mark as left** disabled/hidden for already-left employees.
