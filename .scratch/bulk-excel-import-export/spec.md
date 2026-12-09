# Bulk Excel Import (Atomic) & Filtered Export Spec

**Feature slug:** `bulk-excel-import-export`  
**Status:** `ready-for-agent`  
**Slice:** Slice 5 (`VERTICAL_SLICES.md`)  
**Design references:** `acm-design/employees/code.html`

---

## Problem Statement

While Slice 3 supports single-employee creation and Slice 4 enables searching and filtering 10,000+ employees, the HR Manager still has no way to onboard employees in bulk from spreadsheets or export employee compensation cohorts for offline review. Without an official Excel template, atomic all-or-nothing validation, and row-level error reporting, bulk uploads risk partial data corruption and tedious trial-and-error. Similarly, without filtered and full `.xlsx` exports, the HR Manager cannot extract the exact employee slice they are reviewing in the directory.

---

## Solution

Deliver an end-to-end **Bulk Excel Import (Atomic) & Filtered Export** workflow across the backend and frontend:

1. **Official `.xlsx` Template (`GET /api/v1/employees/import/template`):**
   - Generate and download an `.xlsx` workbook containing an `Employees` data sheet (Row 1 headers, data starting at Row 2) and five separate Reference sheets (`Departments`, `OrgLevels`, `JobGroups`, `Locations`, `Currencies`) populated with live master data so HR can copy or reference valid values.
2. **Atomic All-or-Nothing Bulk Import (`POST /api/v1/employees/import`):**
   - Accept a multipart `.xlsx` file upload (`.xlsx` only, max 10 MB, max 10,000 data rows).
   - Parse and validate **every** row upfront against business rules: required fields, non-negative pay amounts with at most 2 decimal places, valid currency code, known master data (case-insensitive match by code or name/country), valid `YYYY-MM-DD` start date, and uniqueness of `employeeCode` and non-empty `email` both within the file and against existing database records (`ACTIVE` and `LEFT`).
   - If any row fails validation, abort with **zero database writes** and return structured `{ rowNumber, field, reason }[]` errors.
   - If all rows pass, insert all `Employee` and `EmployeeSalaryDetail` records inside a single database transaction and record `IMPORT` audit entries for every created record.
3. **Filtered & Full `.xlsx` Export (`GET /api/v1/employees/export`):**
   - Reuse Slice 4's server-side filter, search, and sort query builder while ignoring `page` and `pageSize` so all matching rows are exported.
   - Support `scope=all` (all `ACTIVE` and `LEFT` employees) and `scope=filtered` (current search, filters, and sort).
   - Export all template columns plus computed/lifecycle columns (`status`, `totalPay`, `bandStatus`, `leftAt`).
4. **Employees Directory UI (`acm-fe`):**
   - Add **Bulk import Excel**, **Export filtered**, and **Export all** action buttons to the Employees header matching `acm-design/employees/code.html`.
   - Build the **Bulk import from Excel** modal with template download, drag-and-drop / file-browse upload, loading feedback, and a row-number error table (`0 rows imported — N rows need attention`) for fixing once and re-uploading.

---

## User Stories

1. As an HR Manager, I want to download an official `.xlsx` template from the Employees screen, so that I know the exact column headers and format required for bulk importing employees.
2. As an HR Manager, I want the template to include separate Reference sheets for `Departments`, `OrgLevels`, `JobGroups`, `Locations`, and `Currencies` populated with the system's live master data, so that I can look up valid values without leaving Excel.
3. As an HR Manager, I want to enter master data in the import sheet using human-readable codes or names/countries (case-insensitive, such as `ENG` or `Engineering`, `P3`, `India`) rather than UUIDs, so that preparing the spreadsheet is fast and natural.
4. As an HR Manager, I want to drag and drop or browse for an `.xlsx` file inside the **Bulk import from Excel** modal, so that I can upload a batch of employees in one action.
5. As an HR Manager, I want the system to reject non-`.xlsx` files, oversized files (> 10 MB), or files exceeding 10,000 data rows with a clear error message, so that invalid uploads fail fast.
6. As an HR Manager, I want every row in my spreadsheet validated upfront before any record is saved, so that a single mistake never leaves the database in a half-imported state.
7. As an HR Manager, I want to see a structured error report showing the exact Excel `rowNumber` (starting at row 2), `field`, and `reason` for every failing row, so that I can fix all issues in one pass and re-upload.
8. As an HR Manager, I want the import to catch duplicate `employeeCode` values both within the uploaded file and against existing database records (including `LEFT` employees), so that employee IDs remain globally unique.
9. As an HR Manager, I want the import to catch duplicate non-empty `email` addresses both within the uploaded file and against existing database records, so that work emails remain unique.
10. As an HR Manager, I want negative pay amounts (`basePay`, `bonus`, `allowances`), non-numeric pay values, or amounts with more than 2 decimal places rejected with row-level errors, so that compensation data stays accurate.
11. As an HR Manager, I want unknown `department`, `orgLevel`, `jobGroup`, `location`, or `currencyCode` values rejected with row-level errors, so that every imported employee links to valid master data.
12. As an HR Manager, I want optional fields (`email`, `jobTitle`, `joinedAt`, `bonus`, `allowances`) to default cleanly (`bonus` and `allowances` to `0`, `effectiveFrom` to `joinedAt` or today's UTC date), so that minimal spreadsheets import smoothly.
13. As an HR Manager, I want employees whose `basePay` falls outside their localized pay band to still be imported (and flagged as `BELOW` or `ABOVE` band), matching single-employee creation behavior, so that valid historical or exception salaries are not blocked.
14. As an HR Manager, I want every successfully imported employee and salary record to generate `IMPORT` audit trail entries attributed to my user account, so that bulk changes are fully traceable.
15. As an HR Manager, I want the Employees directory to refresh automatically after a successful bulk import and display how many employees were imported, so that I can immediately see the new records.
16. As an HR Manager, I want an **Export filtered** button in the Employees header that downloads an `.xlsx` file of all rows matching my current search, dropdown filters, band pill, and sort order (across all pages), so that I can analyze a targeted cohort in Excel.
17. As an HR Manager, I want an **Export all** button in the Employees header that downloads an `.xlsx` file of all employees (`ACTIVE` and `LEFT`), so that I can take a complete compensation snapshot at any time.
18. As an HR Manager, I want exported `.xlsx` files to include employee identity, master data, salary breakdown, `totalPay`, `status`, `bandStatus`, and `leftAt`, so that the export is immediately useful for reporting.

---

## Implementation Decisions

- **Excel Processing & Upload Stack (`acm-be`):**
  - Use `exceljs` for `.xlsx` generation and parsing (supports multi-sheet workbooks, header styling, and handles 10,000-row datasets cleanly without legacy SheetJS vulnerabilities).
  - Use `multer` with in-memory storage, enforcing `.xlsx` MIME/extension validation, a 10 MB file size limit, and a 10,000-data-row maximum per import.
- **Template & Master Lookup Contract:**
  - `Employees` sheet columns (Row 1 headers): `employeeCode` (required), `fullName` (required), `email` (optional), `jobTitle` (optional), `department` (required), `orgLevel` (required), `jobGroup` (required), `location` (required), `joinedAt` (optional, `YYYY-MM-DD`), `currencyCode` (required), `basePay` (required), `bonus` (optional, default `0`), `allowances` (optional, default `0`).
  - Five separate Reference sheets (`Departments`, `OrgLevels`, `JobGroups`, `Locations`, `Currencies`) list valid codes/names/countries from the database.
  - During import, `department`, `orgLevel`, and `jobGroup` match case-insensitively against `code` or `name`; `location` matches case-insensitively against `country`; `currencyCode` matches case-insensitively against `Currency.code`.
- **Atomic Validation & Transactional Persistence:**
  - Validation runs in a dedicated pre-flight phase over all parsed rows, collecting all `{ rowNumber, field, reason }` errors (where `rowNumber` is the 1-based Excel row number, so data starts at `2`).
  - Both `employeeCode` and non-empty `email` are checked for duplicates within the file and against all existing `Employee` rows in the database (both `ACTIVE` and `LEFT`).
  - On any validation error, throw a structured validation error (`400 Bad Request`) containing `{ errors: [{ rowNumber, field, reason }], importedCount: 0 }` with zero database writes.
  - When all rows are valid, execute inserts inside a single Sequelize `transaction` passing `{ auditAction: 'IMPORT', transaction }` so `afterCreate` audit hooks write `IMPORT` entries to `EmployeeAudit` and `EmployeeSalaryDetailAudit`.
  - No database schema changes are required; existing `Employee`, `EmployeeSalaryDetail`, and `*Audit` models already support `IMPORT` actions.
- **Export Query & Workbook Contract:**
  - `GET /api/v1/employees/export` accepts Slice 4's filter/search/sort query parameters plus `scope` (`all` | `filtered`, defaulting to `filtered`).
  - When `scope=all`, ignore directory filters and export all employees (`ACTIVE` and `LEFT`). When `scope=filtered`, apply the active query filters, search, band filter, and sort order, ignoring `page` and `pageSize` so all matching rows are included.
  - Export workbook includes an `Employees` sheet with all template columns plus `status`, `totalPay`, `bandStatus`, and `leftAt`.
- **Frontend Integration (`acm-fe`):**
  - Add **Bulk import Excel**, **Export filtered**, and **Export all** buttons in the Employees directory header matching `acm-design/employees/code.html`.
  - Implement a dedicated Bulk Import modal component supporting template download (authenticated blob fetch), drag-and-drop / file picker, upload progress/disabled states, structured `{ rowNumber, field, reason }` error table, and success summary with automatic directory refresh.
  - Export buttons trigger authenticated blob downloads with `Content-Disposition` filename handling and loading states.

---

## Testing Decisions

Good tests verify external behavior through public API and UI boundaries without asserting on internal helper calls or private state.

- **Backend Seam (Primary Integration Seam):**
  - Test the Express HTTP routes (`GET /api/v1/employees/import/template`, `POST /api/v1/employees/import`, `GET /api/v1/employees/export`) via Supertest against the real PostgreSQL test database, matching the prior art in the existing employee routes and audit integration tests.
  - Generate real `.xlsx` buffers in tests using `exceljs` and inspect returned `.xlsx` response buffers to verify:
    1. **Template:** Returns valid `.xlsx` with `Employees` headers and all 5 Reference sheets populated.
    2. **All-or-nothing rollback:** Uploading a workbook with valid rows plus 1 bad row (e.g., negative pay, duplicate `employeeCode` in file or DB, duplicate `email`, unknown master, invalid currency) returns `400` with exact `{ rowNumber, field, reason }` entries and leaves `0` new rows in `employees`, `employeeSalaryDetails`, and audit tables.
    3. **Successful atomic import:** Uploading valid rows inserts all employees and salary details in one transaction, computes `totalPay` and `effectiveFrom`, and records `IMPORT` audit entries (`action: 'IMPORT'`) with the authenticated `changedBy` user.
    4. **Filtered vs. Full Export:** `scope=filtered` exports only rows matching active filters/search/band across all pages, while `scope=all` exports all `ACTIVE` and `LEFT` employees with accurate `totalPay` and `bandStatus`.
- **Frontend Seam (Component Integration Seam):**
  - Test the Employees directory workspace and Bulk Import modal via Vitest + React Testing Library, matching the prior art in the existing employees workspace tests, mocking the frontend service boundary to verify:
    1. Header renders **Bulk import Excel**, **Export filtered**, and **Export all** buttons and triggers the corresponding service calls.
    2. Bulk Import modal triggers template download, accepts an `.xlsx` file, renders the `0 rows imported — N rows need attention` row-number error table on validation failure, and refreshes the directory on successful re-upload.

---

## Out of Scope

- Upsert / updating existing employees via Excel import (Slice 5 is strictly create-only).
- Background job queues or async email notifications for imports (10,000 rows are processed synchronously in a single request/transaction).
- Importing historical salary timelines (each imported row creates one current `EmployeeSalaryDetail` record).
- CSV or legacy `.xls` format support (only `.xlsx` is supported).

---

## Further Notes

- Ensure `POST /api/v1/employees/import`, `GET /api/v1/employees/import/template`, and `GET /api/v1/employees/export` are registered **before** `GET /api/v1/employees/:id` in Express routing so static path segments (`import`, `export`) are not captured as `:id`.
- Note for Sequelize audit hooks: when inserting records in bulk, ensure `afterCreate` hooks fire for every `Employee` and `EmployeeSalaryDetail` instance (e.g., `individualHooks: true` or batched `create`) so `IMPORT` audit entries are never skipped.
