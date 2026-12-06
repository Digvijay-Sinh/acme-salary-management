# ACME Pay — Vertical Slices & Screen Build Roadmap

This document breaks down the remaining scope of [`Employee Salary Management – Requirements.md`](./Employee%20Salary%20Management%20%E2%80%93%20Requirements.md) into ordered, end-to-end **vertical slices**. Every slice cuts across database setup, backend API + validation + immutable audit logging, and frontend UI + automated tests so each increment works with real data and without throwaway mocks.

---

## 1. Current Baseline (Completed Foundation)

* **Slice 0 — Landing & HR Authentication (`hr-auth`):**
  * Spec: [`.scratch/hr-auth/spec.md`](./.scratch/hr-auth/spec.md)
  * **Frontend (`acm-fe`):**
    * Marketing landing page: [`acm-fe/src/app/(marketing)/page.tsx`](acm-fe/src/app/(marketing)/page.tsx) (design ref: `acm-design/enterprise_saas_landing_page/code.html`)
    * HR Manager sign-in: [`acm-fe/src/app/sign-in/page.tsx`](acm-fe/src/app/sign-in/page.tsx) (design ref: `acm-design/hr_manager_sign_in/code.html`)
    * Protected route wrapper (`AuthGuard`): [`acm-fe/src/app/(protected)/layout.tsx`](acm-fe/src/app/(protected)/layout.tsx)
    * Dashboard placeholder: [`acm-fe/src/app/(protected)/dashboard/page.tsx`](acm-fe/src/app/(protected)/dashboard/page.tsx) & [`acm-fe/src/components/dashboard/dashboard-content.tsx`](acm-fe/src/components/dashboard/dashboard-content.tsx)
  * **Backend (`acm-be`):**
    * Auth routes & JWT cookie session flow: [`acm-be/src/routes/auth.routes.ts`](acm-be/src/routes/auth.routes.ts), [`acm-be/src/routes/index.ts`](acm-be/src/routes/index.ts)
    * Request-scoped user context (`requestContext`): [`acm-be/src/utils/requestContext.ts`](acm-be/src/utils/requestContext.ts)
    * Core & audit Sequelize models initialized in [`acm-be/src/models/index.ts`](acm-be/src/models/index.ts):
      * Core/master models: `HrEmployee`, `Currency`, `Department`, `OrgLevel`, `JobGroup`, `Location`, `OrgLevelPayBand`, `Employee`, `EmployeeSalaryDetail`
      * Immutable audit models via [`auditModelFactory.ts`](acm-be/src/models/auditModelFactory.ts) (`AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'IMPORT'`): `HrEmployeeAudit`, `CurrencyAudit`, `DepartmentAudit`, `OrgLevelAudit`, `JobGroupAudit`, `LocationAudit`, `OrgLevelPayBandAudit`, `EmployeeAudit`, `EmployeeSalaryDetailAudit`
    * HR seed script: [`acm-be/src/db/seedHrEmployee.ts`](acm-be/src/db/seedHrEmployee.ts) (`acm-be/src/db/migrations/` is currently empty)

---

## 2. Logical Flow & Build Order

```text
[Done] Slice 0: Landing + Sign-In + AuthGuard + Sequelize/Audit Models
                                │
                                ▼
Slice 1: Protected App Shell & Compensation Masters
         (Org Levels, Job Groups, Locations + Currencies/Departments)
                                │
                                ▼  (masters + audit helper exist)
Slice 2: Pay Scales & Local Range Preview (`OrgLevelPayBand`)
         (Pay Bands screen + localized band calculation engine)
                                │
                                ▼  (levels, groups, locations, currencies & bands exist)
Slice 3: Single Employee Lifecycle
         (Add / View / Edit / Mark as Left + live total pay & band check)
                                │
                                ▼  (employee mutations & validation rules exist)
Slice 4: Employee Directory at Scale
         (10,000-employee seed + server-side search, filters & paging)
                                │
                                ▼  (server filter query + validation rules exist)
Slice 5: Bulk Excel Import (Atomic) & Filtered Export
         (Template download, all-or-nothing batch validation, .xlsx export)
                                │
                                ▼  (real audit rows populated across all entities)
Slice 6: Audit Trail & Record Timeline Inspector
         (Read-only search, filters, sorting & old -> new timeline drawer)
                                │
                                ▼  (all data, USD conversions, bands, links ready)
Slice 7: Compensation Dashboard & Drill-Downs
         (Filters, KPIs, Pay Mix/Spread/Group charts, Latest Changes, drill-downs)
```

---

## 3. Vertical Slices Breakdown

### Slice 1 — Protected App Shell & Compensation Masters
* **Goal:** Give the HR Manager workspace navigation and full CRUD for **Org Levels**, **Job Groups**, and **Locations** (with currency & pay multiplier), backed by database migrations and automatic audit logging.
* **Why first:** `OrgLevelPayBand` requires `OrgLevel` and `JobGroup`; `Employee` requires `Department`, `OrgLevel`, `JobGroup`, and `Location` (which references `Currency`). Building the shared nav shell and audit writer here prevents rework in all later slices.
* **Scope:**
  * **Database (`acm-be`):**
    * Create Sequelize migrations for all existing models & `*Audit` tables in `acm-be/src/db/migrations/`.
    * Seed baseline `Currency` records (e.g., USD base rate `1.000000` + target countries' currencies) and `Department` records (or add a lightweight department CRUD/seed).
  * **Backend (`acm-be`):**
    * Implement a reusable transactional audit-writer helper using `requestContext` (`changedBy`) so every `CREATE` / `UPDATE` / `DELETE` writes `oldValues` → `newValues` to the entity's `*Audit` table.
    * Add endpoints for `OrgLevel`, `JobGroup`, and `Location` (CRUD + Joi validators), plus read endpoints for `Currency` and `Department` (and optional `Currency` rate management if editing fixed exchange rates in the UI).
    * Enforce **in-use deletion protection** (`409 Conflict` / clear domain error when a master is referenced by active pay bands or employees).
  * **Frontend (`acm-fe`):**
    * Upgrade [`acm-fe/src/app/(protected)/layout.tsx`](acm-fe/src/app/(protected)/layout.tsx) with the persistent top navigation shell (**Dashboard**, **Employees**, **Pay bands**, **Audit trail**, **+ Add employee** CTA, theme toggle, sign-out) matching the header pattern in [`acm-design/compensation_dashboard/code.html`](acm-design/compensation_dashboard/code.html).
    * Build the **Pay Bands & Compensation Framework** shell with **Org Levels**, **Job Groups**, and **Locations** views/tabs, confirm-before-delete dialogs, and the corresponding master creation/edit forms.
    * Design refs: [`acm-design/pay_bands_compensation_framework/code.html`](acm-design/pay_bands_compensation_framework/code.html) and [`acm-design/add_pay_band_masters/code.html`](acm-design/add_pay_band_masters/code.html).
* **Tests:** Master validation rules, in-use delete rejection, audit row creation on create/update/delete, and UI CRUD + confirmation flows.

---

### Slice 2 — Pay Scales & Local Band Preview (`OrgLevelPayBand`)
* **Goal:** Let the HR Manager define `min / mid / max` base pay scales per `OrgLevel` × `JobGroup`, preview localized ranges for any `Location`, and safely edit or delete unused scales.
* **Why second:** Depends directly on Slice 1's `OrgLevel`, `JobGroup`, `Location`, and `Currency`, and establishes the pure domain math for band classification (`BELOW`, `WITHIN`, `ABOVE`) reused by Employees and Dashboard.
* **Schema note:** In [`acm-be/src/models/OrgLevelPayBand.ts`](acm-be/src/models/OrgLevelPayBand.ts), pay bands store `minBasePayUsd`, `midBasePayUsd`, and `maxBasePayUsd` keyed by `(orgLevelId, jobGroupId)`. Local ranges are derived via `Location.payMultiplier` and `Currency.usdExchangeRate`.
* **Scope:**
  * **Backend (`acm-be`):**
    * CRUD endpoints for `OrgLevelPayBand` (validate `0 <= min <= mid <= max`, uniqueness of `(orgLevelId, jobGroupId)`, in-use deletion protection if matching active employees exist, transactional audit entries in `OrgLevelPayBandAudit`).
    * Shared pure domain helper for computing local min/mid/max base pay and classifying an employee's base pay against their band (`BELOW` / `WITHIN` / `ABOVE`, plus band third if desired for Dashboard).
  * **Frontend (`acm-fe`):**
    * Complete the **Pay Bands** matrix/table tab in [`acm-design/pay_bands_compensation_framework/code.html`](acm-design/pay_bands_compensation_framework/code.html).
    * Build the Pay Scale create/edit form with live **Scale & multiplier preview** across selected locations from [`acm-design/add_pay_band_masters/code.html`](acm-design/add_pay_band_masters/code.html).
* **Tests:** Range ordering validation (`min <= mid <= max`), duplicate pair rejection, currency/multiplier localization math, band status edge cases (exact min/max boundaries), and audit logging.

---

### Slice 3 — Single Employee Lifecycle (Add, View, Edit, Mark as Left)
* **Goal:** Let the HR Manager create, view, edit, and soft-delete ("mark as left") an individual employee, with automatic `totalPay` calculation and a live **below / within / above band** indicator.
* **Why third:** All dropdown masters (Slice 1) and pay band evaluation rules (Slice 2) are now live, so the employee form works end-to-end with real validation and persistence.
* **Scope:**
  * **Backend (`acm-be`):**
    * Endpoints for `POST /employees`, `GET /employees/:id`, `PATCH/PUT /employees/:id`, and `DELETE /employees/:id` (sets `status = 'LEFT'` and `leftAt`, preserving `Employee` and `EmployeeSalaryDetail` history rather than hard-deleting).
    * Transactional updates to `Employee` and `EmployeeSalaryDetail` (maintain single `isCurrent = true` row; when compensation changes, close previous `effectiveTo` / flip `isCurrent = false` and insert new current row, or update per chosen versioning rule) + audit records in `EmployeeAudit` and `EmployeeSalaryDetailAudit`.
    * Enforce checks: unique `employeeCode` (and `email` if provided), valid `currencyCode`, non-negative `basePay`, `bonus`, `allowances`, valid master IDs, and server-side `totalPay` + band status calculation.
  * **Frontend (`acm-fe`):**
    * Build the Add / View / Edit Employee flow matching [`acm-design/add_employee/code.html`](acm-design/add_employee/code.html) (live total pay summary, currency display, and real-time **Pay Band Check** card).
    * Build the **"Mark employee as left?"** confirmation modal from [`acm-design/employees/code.html`](acm-design/employees/code.html).
* **Tests:** Negative salary rejection, duplicate `employeeCode` rejection, invalid currency rejection, band classification accuracy, salary history preservation when marked `LEFT`, and audit entries.

---

### Slice 4 — Employee Directory at Scale (10k Seed, Search, Filters & Paging)
* **Goal:** Let the HR Manager search by name or employee ID, filter by country, department, org level, band status, and active/left status, and paginate smoothly at **10,000 rows**.
* **Why fourth:** Keeps Slice 3 focused on single-record CRUD/band validation, then introduces the 10,000-employee realistic dataset alongside server-side filtering and pagination so query performance is verified at target scale immediately.
* **Scope:**
  * **Database / Seed (`acm-be`):**
    * Create an idempotent/CLI seed script generating realistic masters, pay scales, and **10,000 employees** with salary details across multiple countries, departments, levels, currencies, and band statuses (`BELOW` / `WITHIN` / `ABOVE`, plus `ACTIVE` / `LEFT`).
    * Verify DB indexes cover search/filter columns (`employeeCode`, `fullName`, `status`, `departmentId`, `orgLevelId`, `locationId`, `isCurrent`).
  * **Backend (`acm-be`):**
    * Build `GET /api/v1/employees` performing server-side search, multi-criteria filtering (including computed band status), sorting, and pagination (`page`, `pageSize`, `totalCount`). Never load 10,000 rows into memory or send them in one response.
  * **Frontend (`acm-fe`):**
    * Build the main **Employees** directory screen matching [`acm-design/employees/code.html`](acm-design/employees/code.html).
    * Sync filters and pagination with URL query parameters (e.g. `?band=below`, `?country=...`, `?department=...`, `?level=...`) so Dashboard drill-downs in Slice 7 link directly into filtered results.
* **Tests:** Server pagination correctness, combined filter + search accuracy (including band status filter), URL query-param synchronization, and response-time sanity check at 10,000 rows.

---

### Slice 5 — Bulk Excel Import (Atomic) & Filtered Export
* **Goal:** Let the HR Manager download the official Excel template, bulk-import a spreadsheet atomically (all-or-nothing with row-level error reporting), and export either all employees or the currently filtered list to `.xlsx`.
* **Why fifth:** Directly reuses Slice 3's employee/salary validation & audit logic and Slice 4's server-side filter query builder.
* **Scope:**
  * **Backend (`acm-be`):**
    * `GET /api/v1/employees/import/template` — generate and download the `.xlsx` template matching expected columns.
    * `POST /api/v1/employees/import` — parse `.xlsx`, validate **every** row upfront (required fields, non-negative pay, valid currency, known department/level/jobGroup/location, no duplicate employee IDs within file or against existing DB records). If **any** row fails, abort with zero writes and return structured `{ rowNumber, field, reason }[]`. If all pass, insert inside a single transaction and record `action: 'IMPORT'` audit entries.
    * `GET /api/v1/employees/export` — reuse Slice 4's filter query (`scope=all | filtered`) to export employees and salary figures to `.xlsx`.
  * **Frontend (`acm-fe`):**
    * Add the **Bulk import from Excel** modal (template download link, drag-and-drop upload, row-number error table for fixing once and re-uploading) and **Export** menu (All vs. Filtered) inside [`acm-design/employees/code.html`](acm-design/employees/code.html).
* **Tests:** All-or-nothing rollback test (1 bad row among valid rows = 0 inserted + exact row number/reason returned), successful import with `IMPORT` audit entries, and filtered vs. full `.xlsx` export verification.

---

### Slice 6 — Audit Trail & Record Timeline Inspector
* **Goal:** Give the HR Manager a read-only, searchable, filterable log of every `CREATE`, `UPDATE`, `DELETE`, and `IMPORT` across all masters, pay scales, employees, and salaries—plus a full per-record timeline panel.
* **Why sixth:** Slices 1–5 have now populated real audit records across all entity types, and completing the Audit Trail screen first ensures the Dashboard's *"Latest changes → Full audit trail"* link works end-to-end in Slice 7.
* **Scope:**
  * **Backend (`acm-be`):**
    * Read-only query endpoint unifying the `*Audit` tables (`EmployeeAudit`, `EmployeeSalaryDetailAudit`, `OrgLevelPayBandAudit`, `JobGroupAudit`, `OrgLevelAudit`, `LocationAudit`, etc.) with server-side search, filters (`recordType`, `action`, `changedBy`, date range), and sorting (`changedAt`).
    * Per-record timeline endpoint returning the chronological history (`who`, `when`, `oldValues → newValues`) for any selected entity.
    * Strictly no update/delete endpoints on audit tables.
  * **Frontend (`acm-fe`):**
    * Build the **Audit Trail** page + right-hand **Record Timeline Inspector** panel matching [`acm-design/audit_trail/code.html`](acm-design/audit_trail/code.html).
* **Tests:** Filter combinations (record type, action, actor, date range), chronological sorting, `old → new` diff rendering, and read-only enforcement.

---

### Slice 7 — Compensation Dashboard & Analytics Drill-Downs
* **Goal:** Answer *"how do we pay people?"* in seconds with USD-normalized metrics, plain-language charts, top-level filters, and click-throughs into filtered Employees and Audit Trail.
* **Why last:** Pure read-only aggregation over Slices 1–6. Every USD total (`Currency.usdExchangeRate`), band comparison (`OrgLevelPayBand`), employee filter drill-down (`/employees?...`), and latest-changes link (`/audit-trail`) works against real 10k data immediately.
* **Scope:**
  * **Backend (`acm-be`):**
    * Server-side aggregation endpoint supporting global filters (`country`, `department`, `orgLevel`) computed over active employees converted to USD (`totalPay` for pay totals/charts; `basePay` vs. localized band for band status):
      * **KPIs:** Headcount, total yearly pay cost (USD), average total pay, median total pay, below-band count, above-band count.
      * **Charts:** Pay mix (`base`, `bonus`, `allowances`), salary spread histogram, pay by country, pay by department, pay by org level.
      * **Latest changes:** Top recent entries from audit logs.
      * **Optional / Stretch (Slice 7b if time-boxed):** *Pay inside band* (bottom / middle / top third distribution) and *Total cost of salary changes in the last 30 days*.
  * **Frontend (`acm-fe`):**
    * Replace the placeholder in [`acm-fe/src/components/dashboard/dashboard-content.tsx`](acm-fe/src/components/dashboard/dashboard-content.tsx) with the full Bento dashboard matching [`acm-design/compensation_dashboard/code.html`](acm-design/compensation_dashboard/code.html).
    * Wire top filters + **Reset** button, clickable below/above band cards and country/department/level bars → `/employees?...`, and **Latest changes** → `/audit-trail`.
* **Tests:** USD currency conversion aggregation math, median/average/band count accuracy under filters, and drill-down query-param navigation.

---

## 4. Requirements Coverage Matrix

| Requirement Area | Covered In |
|---|---|
| HR Manager Sign-In & Auth Guard | Slice 0 (`hr-auth`, Done) |
| Protected Navigation Shell & Shared Audit Helper | Slice 1 |
| Org Levels, Job Groups, Locations (Currency + Multiplier) + In-Use Delete Guard | Slice 1 |
| Pay Scales + Live Local Range Preview + Band Rules | Slice 2 |
| Single Employee Add / View / Edit / Mark as Left + Live Band Check | Slice 3 |
| 10,000-Row Sample Data + Server Search, Filters & Paging | Slice 4 |
| Excel Template, All-or-Nothing Bulk Import & Filtered Export | Slice 5 |
| Read-Only Audit Trail, Search/Filters & Record Timeline Panel | Slice 6 |
| Dashboard Filters, KPIs, Charts, Latest Changes & Stretch Metrics | Slice 7 |
