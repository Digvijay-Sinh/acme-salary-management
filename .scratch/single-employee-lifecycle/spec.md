# Single Employee Lifecycle (Add, View, Edit, Mark as Left) Spec

**Feature slug:** `single-employee-lifecycle`  
**Status:** `ready-for-agent`  
**Slice:** Slice 3 (`VERTICAL_SLICES.md`)  
**Design references:** `acm-design/add_employee/code.html`, `acm-design/employees/code.html`

---

## Problem Statement

With compensation masters (**Org Levels**, **Job Groups**, **Locations**, **Currencies**, **Departments**) and **Pay Scales** (`OrgLevelPayBand`) live from Slices 1 and 2, the HR Manager still has no way to onboard an individual employee, view or update their profile and compensation, or mark a departing employee as **Left** while preserving their salary history. Without single-employee CRUD, server-side `totalPay` calculation, pay band classification, and immutable audit logging, HR cannot manage individual employee records or see live **Below Band / Within Band / Above Band** feedback before saving.

---

## Solution

Deliver the end-to-end **Single Employee Lifecycle** across database schema, backend API, and frontend UI:

1. **Database & Model Updates:** Add a migration and model field for `jobTitle` on `Employee` while preserving all existing employee, salary detail, and audit table constraints (including the partial unique index ensuring at most one `isCurrent = true` non-deleted salary row per employee).
2. **Employee Lifecycle Backend API (`POST /api/v1/employees`, `GET /api/v1/employees`, `GET /api/v1/employees/:id`, `PATCH/PUT /api/v1/employees/:id`, `DELETE /api/v1/employees/:id`):**
   - Validate all master IDs (`departmentId`, `orgLevelId`, `jobGroupId`, `locationId`), `currencyCode`, uniqueness of `employeeCode` (and `email` when provided), and non-negative compensation (`basePay`, `bonus`, `allowances`).
   - Compute `totalPay = basePay + bonus + allowances` server-side and classify `basePay` against the localized `OrgLevelPayBand` (`BELOW`, `WITHIN`, `ABOVE`, or `null` when no pay band is configured for the `(orgLevelId, jobGroupId)` pair).
   - Execute all employee and salary mutations inside a single database transaction with automatic `CREATE`, `UPDATE`, and `DELETE` audit logging to `EmployeeAudit` and `EmployeeSalaryDetailAudit`.
   - On edit, version `EmployeeSalaryDetail` whenever compensation fields change (closing the prior current row and inserting a new `isCurrent = true` row), while leaving salary rows untouched when only profile/org fields change.
   - On soft-delete (`DELETE`), mark the employee `status = 'LEFT'` and `leftAt = today` without deleting or closing their salary history, and reject subsequent edits or repeat deletes on `LEFT` employees with `409 Conflict`.
3. **Add / View / Edit Employee UI (`acm-design/add_employee/code.html`):**
   - Dedicated routes for adding (`/employees/new`) and viewing/editing (`/employees/[id]`) an employee, featuring a two-column Bento layout: the employee & salary form on the left (with live **Total yearly pay** summary and mix bar) and the real-time **Pay band check** card (localized Min / Middle / Max, marker position, compa-ratio, and USD reporting equivalent) on the right.
   - Wire the global header `+ Add employee` CTA to `/employees/new`.
4. **Employees List & "Mark employee as left?" Modal (`acm-design/employees/code.html`):**
   - Replace the `/employees` placeholder with a lightweight employee list table showing key profile, compensation, and band status columns with View/Edit and **Mark as left** actions, plus the **"Mark employee as left?"** confirmation modal that preserves salary history and audit records.

---

## User Stories

1. As an HR Manager, I want to click **+ Add employee** in the top navigation bar from any protected page, so that I can immediately open the Add Employee form.
2. As an HR Manager, I want to enter an employee's **Employee ID** (`employeeCode`), **Full name**, optional **Work email**, and **Job title**, so that their identity and role are captured accurately.
3. As an HR Manager, I want to select an employee's **Department**, **Org level**, **Job group**, **Location**, and **Start date** (`joinedAt`), so that they are placed in the correct organizational structure and pay scale context.
4. As an HR Manager, I want the **Currency** dropdown to default automatically to the selected **Location**'s currency while still allowing me to override it, so that data entry is fast and flexible.
5. As an HR Manager, I want to enter **Base salary**, **Annual bonus**, and **Allowances** in local currency and see **Total yearly pay** and the **Base / Bonus / Allowances** percentage mix bar update live as I type, so that I can verify total compensation before saving.
6. As an HR Manager, I want to see a real-time **Pay band check** card alongside the form showing the localized **Min / Middle / Max** range, a visual range marker, **Compa-Ratio**, and a **Below band / Within band / Above band** badge, so that I know how the proposed base salary compares to policy.
7. As an HR Manager, I want to see the **USD reporting value** (converted using the currency's fixed `usdExchangeRate`) in the **Pay band check** card, so that I understand the global reporting impact in USD.
8. As an HR Manager, I want the **Pay band check** card and backend save to gracefully show a neutral *"No pay band configured for this level & job group"* state (and return `bandStatus: null`) when no `OrgLevelPayBand` exists yet, so that onboarding is not blocked by missing band definitions.
9. As an HR Manager, I want the system to reject negative `basePay`, `bonus`, or `allowances` on both client and server, so that invalid compensation figures are never saved.
10. As an HR Manager, I want the system to reject an unknown or invalid `currencyCode`, so that compensation is always recorded in a supported currency.
11. As an HR Manager, I want the system to reject a duplicate `employeeCode` (or duplicate non-empty `email`) with a clear `409 Conflict` error, so that employee identifiers remain unique.
12. As an HR Manager, I want the system to reject unknown `departmentId`, `orgLevelId`, `jobGroupId`, or `locationId` references, so that employees never reference nonexistent masters.
13. As an HR Manager, I want `totalPay` and band classification to be calculated and persisted authoritatively on the server, so that client tampering cannot corrupt compensation records.
14. As an HR Manager, I want creating an employee to insert both the `Employee` and initial `EmployeeSalaryDetail` (`isCurrent = true`) inside one atomic transaction and write `CREATE` records to `EmployeeAudit` and `EmployeeSalaryDetailAudit`, so that data and audit history stay consistent.
15. As an HR Manager, I want to view an employee's full profile, current compensation, localized pay band status, and compensation history on `/employees/[id]`, so that I can review all details in one place.
16. As an HR Manager, I want to edit an employee's profile or organizational attributes (`fullName`, `email`, `jobTitle`, `departmentId`, `orgLevelId`, `jobGroupId`, `locationId`, `joinedAt`) without creating an unnecessary duplicate salary row, so that compensation history only reflects actual pay changes.
17. As an HR Manager, I want editing an employee's compensation (`basePay`, `bonus`, `allowances`, or `currencyCode`) to close the previous `EmployeeSalaryDetail` row (`isCurrent = false`, `effectiveTo = today`) and insert a new `isCurrent = true` row inside a transaction, so that full salary history is preserved.
18. As an HR Manager, I want every edit to record `oldValues` → `newValues` in `EmployeeAudit` (and `EmployeeSalaryDetailAudit` when compensation changes), so that there is a complete audit trail of who changed what and when.
19. As an HR Manager, I want to click **Mark as left** on an active employee and confirm in the **"Mark employee as left?"** modal, so that I do not accidentally deactivate an employee.
20. As an HR Manager, I want confirming **Mark as left** (`DELETE /api/v1/employees/:id`) to set `status = 'LEFT'` and `leftAt = today` while preserving the employee record and all `EmployeeSalaryDetail` rows (including the `isCurrent = true` row without setting `deletedAt`), so that historical payroll and audit reporting remain intact.
21. As an HR Manager, I want the system to prevent editing (`PATCH/PUT`) or re-marking as left (`DELETE`) an employee whose status is already `LEFT` (`409 Conflict`), so that departed employee records remain immutable historical records.
22. As an HR Manager, I want the `/employees` page to list employees with their ID, name, department, org level, location, total pay, status (`ACTIVE` / `LEFT`), and band status badge, with quick actions to view/edit or mark as left, so that I can exercise the full single-employee lifecycle before the 10k directory (Slice 4) is built.

---

## Implementation Decisions

### Database & Models (`acm-be`)
- **Migration for `jobTitle`:** Add a Sequelize migration adding a nullable `jobTitle` (`STRING(150)`) column to the `employees` table, and update the `Employee` model attributes to include `jobTitle`.
- **Single Current Salary Constraint:** Retain the existing partial unique index on `employeeSalaryDetails` (`employeeId` where `isCurrent = true AND deletedAt IS NULL`) and model hooks computing `totalPay = (basePay + bonus + allowances).toFixed(2)`.
- **Audit Hooks:** Use the existing `registerAuditHooks` mechanism for `Employee` (`EmployeeAudit`) and `EmployeeSalaryDetail` (`EmployeeSalaryDetailAudit`) inside every managed Sequelize transaction so `changedBy` is populated from `requestContext`.

### Backend API & Domain Logic (`acm-be`)
- **Routes & Controllers:** Add an `employee` router mounted under `/api/v1/employees` protected by the existing auth middleware:
  - `GET /api/v1/employees` — Lightweight list returning employees with their current salary detail, masters (`department`, `orgLevel`, `jobGroup`, `location` with `currency`), and computed band status (Slice 4 will extend this with 10k server-side search, filters, and pagination).
  - `POST /api/v1/employees` — Validate payload, verify master IDs and `currencyCode`, enforce unique `employeeCode` and unique `email` (if provided), create `Employee` (`status = 'ACTIVE'`) and `EmployeeSalaryDetail` (`isCurrent = true`, `effectiveFrom = joinedAt || today`) in a single transaction, and return `201 Created` with computed `totalPay`, localized pay band, and `bandStatus`.
  - `GET /api/v1/employees/:id` — Fetch a single employee with masters, current salary detail, salary history (ordered by `effectiveFrom` / `createdAt` descending), localized pay band, and `bandStatus` (returning `404` if not found).
  - `PATCH /api/v1/employees/:id` and `PUT /api/v1/employees/:id` — Reject with `409 Conflict` if employee `status === 'LEFT'`. Validate updated fields, check uniqueness of `employeeCode` / `email` if changed, update `Employee`, and compare compensation fields (`currencyCode`, `basePay`, `bonus`, `allowances`):
    - If any compensation field changed: update the existing `isCurrent = true` row to `isCurrent = false` and `effectiveTo = today`, then insert a new `EmployeeSalaryDetail` row with `isCurrent = true`, `effectiveFrom = today`, and `effectiveTo = null`.
    - If no compensation field changed: leave `EmployeeSalaryDetail` untouched.
  - `DELETE /api/v1/employees/:id` — Reject with `409 Conflict` if employee `status === 'LEFT'`. Update `Employee` with `status = 'LEFT'` and `leftAt = today` inside a transaction (`auditAction: 'DELETE'`). Do **not** soft-delete (`deletedAt`) or close `EmployeeSalaryDetail` rows so salary history remains preserved.
- **Pay Band Evaluation:** Reuse the existing `payBandEngine` (`computeLocalPayBand` + `classifyBasePay`) using the employee's `(orgLevelId, jobGroupId)` `OrgLevelPayBand` and `location.payMultiplier` + `location.currency.usdExchangeRate`. When no `OrgLevelPayBand` exists for `(orgLevelId, jobGroupId)`, return `localPayBand: null` and `bandStatus: null` rather than failing the request.
- **Validation:** Add Joi validators for create and update payloads enforcing required fields, valid UUIDs, 3-letter `currencyCode`, non-negative numbers (`>= 0`) for `basePay`, `bonus`, `allowances`, and valid `DATEONLY` strings for `joinedAt`.

### Frontend Architecture (`acm-fe`)
- **Navigation Shell:** Update the `+ Add employee` button in the protected header shell to link to `/employees/new`.
- **Employee Service & Types:** Add an `employees` API service module and TypeScript types for employee payloads, responses, salary history, and `LEFT` status handling.
- **Add / View / Edit Employee Screen (`/employees/new` and `/employees/[id]`):**
  - Build a shared Employee Lifecycle Form component matching `acm-design/add_employee/code.html` in the Soft Bento design system:
    - Left column (8 cols): **Identity & role** (`employeeCode`, `fullName`, `email`, `jobTitle`), **Compensation masters & start date** (`departmentId`, `orgLevelId`, `jobGroupId`, `locationId`, `joinedAt`), **Salary breakdown** (`currencyCode` auto-defaulted from `locationId` with override, `basePay`, `bonus`, `allowances`, live **Total yearly pay** & stacked mix bar), validation/success banners, and actions.
    - Right column (4 cols): Real-time **Pay band check** card powered by the frontend `pay-band-engine` (displaying localized Min / Middle / Max, marker position, Compa-Ratio, status chip `Below band` / `Within band` / `Above band` or neutral `No band configured` state, and **USD reporting value**), plus an **Automatic audit record** note card and (on `/employees/[id]`) a **Salary history** card and **Mark as left** action.
  - On `/employees/[id]`, when `status === 'LEFT'`, display a `Left` status badge with `leftAt` date and render the form read-only (hiding save/mark-as-left actions).
- **Employees List & Mark-as-Left Modal (`/employees`):**
  - Replace the placeholder on `/employees` with a clean table listing employees, their band status chip, active/left status chip, and row actions (**View / Edit** → `/employees/[id]`, **Mark as left** → opens the **"Mark employee as left?"** confirmation modal from `acm-design/employees/code.html`).

---

## Testing Decisions

A good test verifies **external behavior** at module/HTTP/UI boundaries without asserting on internal implementation details (such as private helper calls or internal component state).

### Backend Seams & Prior Art
- **HTTP Route Integration Seam (Supertest + Vitest):** Test `POST /api/v1/employees`, `GET /api/v1/employees`, `GET /api/v1/employees/:id`, `PATCH /api/v1/employees/:id`, and `DELETE /api/v1/employees/:id` through the Express app with mocked repositories and transaction wrapper (following the exact pattern in `payBand.routes.test.ts`), covering:
  - Negative salary (`basePay`, `bonus`, `allowances < 0`) rejection (`400`).
  - Invalid `currencyCode` rejection (`400` / `404`).
  - Duplicate `employeeCode` and duplicate `email` rejection (`409`).
  - Invalid master IDs rejection (`400` / `404`).
  - Server-side `totalPay` calculation and `BELOW` / `WITHIN` / `ABOVE` / `null` band classification accuracy.
  - Compensation versioning on `PATCH`: closing previous `isCurrent = true` row (`isCurrent = false`, `effectiveTo`) and inserting a new `isCurrent = true` row when pay changes, vs. leaving salary untouched when only profile/org fields change.
  - `DELETE /employees/:id`: setting `status = 'LEFT'` and `leftAt`, preserving `Employee` and `EmployeeSalaryDetail` history, and rejecting subsequent `PATCH` or `DELETE` with `409 Conflict`.
- **Audit Hook Seam (Sequelize in-memory/unit tests):** Verify `EmployeeAudit` and `EmployeeSalaryDetailAudit` entries are created with `CREATE`, `UPDATE`, and `DELETE` actions and `oldValues` → `newValues` snapshots (following the pattern in `payBand.audit.test.ts` and `auditHooks.test.ts`).

### Frontend Seams & Prior Art
- **Component / Page Tests (Vitest + React Testing Library):** Test the Add / View / Edit Employee form, live **Total yearly pay** and **Pay band check** card updates, unconfigured-band fallback state, validation error display, and the **"Mark employee as left?"** confirmation modal (following the pattern in `pay-bands-workspace.test.tsx`).
- **End-to-End Flow (Playwright):** Verify creating an employee, seeing live band classification, editing compensation, and marking the employee as left against the running backend and database.

---

## Out of Scope

- **Slice 4 — Employee Directory at Scale:** 10,000-row database seeding, server-side search, multi-criteria filtering (`country`, `department`, `orgLevel`, `bandStatus`, `status`), sorting, pagination, and URL query-parameter synchronization.
- **Slice 5 — Bulk Excel Import & Export:** `.xlsx` template download, atomic bulk upload with row-level errors, and filtered Excel export.
- **Slice 6 — Audit Trail UI:** Read-only `/audit-trail` search/filter page and Record Timeline Inspector drawer.
- **Slice 7 — Compensation Dashboard:** Global KPIs, pay mix/spread charts, and drill-downs.

---

## Further Notes

- **UI Mockup References:**
  - `acm-design/add_employee/code.html` — Primary layout reference for the 2-column Add / View / Edit Employee page, **Identity & role**, **Compensation masters & start date**, **Salary breakdown** (with stacked mix bar), **Pay band check** card (Min / Middle / Max bar, marker, Compa-Ratio, USD reporting value), and **Automatic audit record** card.
  - `acm-design/employees/code.html` — Reference for the **"Mark employee as left?"** confirmation modal (`#delete-modal`), row status/band chips, and action buttons.
- **Design System:** Follow `DESIGN.md` / `acm-design/acme_pay_design_system.md` (Soft Bento tokens, `tabular-nums` for all monetary and numeric figures, sentence-case copy, and status chips pairing color with text/icon).
