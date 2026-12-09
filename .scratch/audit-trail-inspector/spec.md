# Audit Trail & Record Timeline Inspector Spec

**Feature slug:** `audit-trail-inspector`  
**Status:** `ready-for-agent`  
**Slice:** Slice 6 (`VERTICAL_SLICES.md`)  
**Design references:** `acm-design/audit_trail/code.html`

---

## Problem Statement

Slices 1–5 already record immutable audit snapshots across all compensation masters, pay scales, employees, and salary details, but HR Managers currently have no way to search, filter, or inspect that history in the application. Without a unified Audit Trail and per-record Timeline Inspector, answering "who changed this salary, when, and from what value to what value?" requires querying raw database tables, and the upcoming Dashboard's "Latest changes → Full audit trail" link has no live destination.

---

## Solution

Deliver a read-only, searchable, filterable **Audit Trail & Record Timeline Inspector** across backend (`acm-be`) and frontend (`acm-fe`):

1. **Unified Read-Only Audit Query & Timeline API (`acm-be`):**
   - Query across all 8 compensation and master audit tables (`EmployeeAudit`, `EmployeeSalaryDetailAudit`, `OrgLevelPayBandAudit`, `JobGroupAudit`, `OrgLevelAudit`, `LocationAudit`, `DepartmentAudit`, `CurrencyAudit`), excluding `HrEmployeeAudit` (internal auth accounts).
   - Group `EmployeeSalaryDetailAudit` under the `Employee` record type (surfaced as **Salary change**), and unify employee profile and salary events under the employee's `employeeId` so an employee's timeline shows their complete compensation and lifecycle history.
   - Support server-side search (matching entity name, entity ID, field names/values, and actor name), multi-criteria filtering (`recordType`, `action` including virtual `SALARY_CHANGE`, `changedBy`, date range `from`/`to` or `days`, and `entityId` isolation), sorting (`changedAt` desc/asc, `entity`, `action`), pagination (`page`, `pageSize`), and cohort `summary` KPI counts.
   - Provide a lightweight filter-metadata endpoint returning distinct HR actors and selectable entities for the actor dropdown and Quick Entity Switcher.
   - Provide a per-record timeline endpoint returning the chronological history (`who`, `when`, `oldValues`, `newValues`, and structured `changes`) for any selected entity.
   - Compute structured field-level `changes` (`field`, `label`, `oldValue`, `newValue`) on the backend—stripping noisy metadata (`createdAt`, `updatedAt`)—and derive `entityName` from audit snapshots so deleted/archived records remain identifiable.
   - Enforce strict read-only access: expose only `GET` routes with zero create/update/delete endpoints on audit tables.

2. **Audit Trail Page & Record Timeline Inspector UI (`acm-fe`):**
   - Implement the Audit Trail screen matching `acm-design/audit_trail/code.html`:
     - **Summary Metric Strip:** 4 KPI cards reflecting the current filtered cohort (Matching audit events, Employee & pay changes, Framework & band edits, Marked as left / archived).
     - **Toolbar:** Entity-type filter tabs (`All entities`, `Employee`, `Pay scale`, `Job group`, `Org level`, `Location`, plus `Department` / `Currency` support), search input, Action filter (`Salary change`, `Updated`, `Created`, `Bulk import`, `Marked as left`), Actor filter, Date range filter (`All time`, `Last 7 days`, `Last 30 days`, `Last 90 days`), Sort selector, and Reset action.
     - **Change Log Table:** Paginated table showing Timestamp, Entity (name, type badge, ID), Action badge, What changed (primary field `oldValue → newValue` plus `+N more` indicator when multiple fields changed), and Changed by.
     - **Right-hand Record Timeline Inspector:** Displays the selected entity's name, type badge, ID, Quick Entity Switcher dropdown, **Filter table to entity** isolation toggle, and chronological vertical timeline with full per-event field diffs (`oldValue → newValue`) and actor/timestamp metadata.
     - **CSV Export:** Clicking **Export audit log** downloads a CSV of the currently filtered audit events.

---

## User Stories

1. As an HR Manager, I want a dedicated Audit Trail page accessible from the main navigation, so that I can review all compensation and master-data changes in one place.
2. As an HR Manager, I want to see summary KPIs (matching events, employee & pay changes, framework & band edits, and marked-as-left/archived events) for my active filters, so that I can gauge audit volume at a glance.
3. As an HR Manager, I want to filter the audit log by entity type (`All entities`, `Employee`, `Pay scale`, `Job group`, `Org level`, `Location`, `Department`, `Currency`), so that I can focus on a specific part of the compensation system.
4. As an HR Manager, I want salary detail changes (`EmployeeSalaryDetailAudit`) grouped under `Employee` and labelled as **Salary change**, so that employee compensation and profile changes appear together naturally.
5. As an HR Manager, I want to filter by action type (`Created`, `Updated`, `Salary change`, `Bulk import`, `Marked as left`), so that I can isolate specific kinds of changes such as bulk imports or offboarding.
6. As an HR Manager, I want to filter by the HR actor who made the change, so that I can review changes made by a specific HR Manager or import process.
7. As an HR Manager, I want to filter by date range (`Last 7 days`, `Last 30 days`, `Last 90 days`, or custom `from`/`to` dates), so that I can audit a specific review cycle or time window.
8. As an HR Manager, I want to search across entity names, entity IDs, changed fields, old/new values, and actor names, so that I can locate any specific change quickly.
9. As an HR Manager, I want to sort the audit log by newest first, oldest first, entity name, or action type, so that I can inspect events in the order that suits my investigation.
10. As an HR Manager, I want the audit table to paginate server-side with clear result counts and page controls, so that the page stays fast even as audit history grows.
11. As an HR Manager, I want to reset all active filters with a single click (from the toolbar or the empty state), so that I can quickly return to the full log.
12. As an HR Manager, I want each table row to show a human-readable `old → new` diff summary (plus a `+N more` indicator when multiple fields changed), so that I can understand what changed without opening raw JSON.
13. As an HR Manager, I want deleted or archived records to still display their entity name and full pre-delete snapshot, so that historical audits remain legible after offboarding or master deletion.
14. As an HR Manager, I want to click any row (or press Enter/Space on a focused row) to load that entity's full chronological timeline in the right-hand Record Timeline Inspector.
15. As an HR Manager, I want an employee's timeline in the inspector to unify both their profile/lifecycle events (`EmployeeAudit`) and their salary changes (`EmployeeSalaryDetailAudit`) in chronological order, so that I see their complete story in one timeline.
16. As an HR Manager, I want to switch directly to another entity using the Quick Entity Switcher in the inspector, so that I can jump between records without scrolling the table.
17. As an HR Manager, I want to click **Filter table to entity** in the inspector to isolate the main table to that single entity (with a clear banner/pill to exit isolation), so that I can cross-check or export that entity's events.
18. As an HR Manager, I want to export the currently filtered audit events as a CSV file via **Export audit log**, so that I can share audit evidence with finance or external auditors.
19. As an HR Manager or compliance reviewer, I want the audit endpoints to be strictly read-only (`GET` only, with no update or delete endpoints), so that audit history cannot be tampered with through the API.
20. As an HR Manager, I want deep-linked URL query parameters (e.g., `?recordType=...&entityId=...`) supported on the Audit Trail page, so that Dashboard drill-downs and shared links open directly to the relevant audit view.

---

## Implementation Decisions

- **Unified Audit Repository & Service (`acm-be`):**
  - Query across the 8 in-scope `*Audit` tables (`EmployeeAudit`, `EmployeeSalaryDetailAudit`, `OrgLevelPayBandAudit`, `JobGroupAudit`, `OrgLevelAudit`, `LocationAudit`, `DepartmentAudit`, `CurrencyAudit`) using a unified SQL/Sequelize query (e.g., `UNION ALL` across normalized projections or repository aggregation) joined with `HrEmployee` (`changedByUser`) for actor display names.
  - Exclude `HrEmployeeAudit` from all audit trail endpoints.
  - Map `EmployeeSalaryDetailAudit` rows to `recordType: 'Employee'` with an effective `employeeId` resolved from `newValues.employeeId ?? oldValues.employeeId` and a display action label of `'Salary change'`.
  - Compute `entityName` from the snapshot (`newValues` falling back to `oldValues`) using entity-specific formatters (e.g., `fullName` or `firstName + lastName` for Employee, `name` for Department/JobGroup/OrgLevel/Location, `code` for Currency, and job group / org level / location label for PayBand).
  - Compute structured `changes: Array<{ field: string; label: string; oldValue: unknown; newValue: unknown }>` by diffing `oldValues` and `newValues` while ignoring noisy metadata keys (`createdAt`, `updatedAt`, `id`, `auditId`, `passwordHash`).
- **Read-Only API Contract (`acm-be`):**
  - `GET /api/v1/audit-trail` (protected by `requireAuth`):
    - Query params: `search`, `recordType`, `action` (`CREATE | UPDATE | DELETE | IMPORT | SALARY_CHANGE`), `changedBy`, `entityId`, `from`, `to`, `days`, `sortBy` (`changedAt | entity | action`), `sortOrder` (`asc | desc`), `page`, `pageSize`.
    - Response: `{ items, pagination: { page, pageSize, total, totalPages }, summary: { totalEvents, employeeEvents, frameworkEvents, softDeletes } }`.
  - `GET /api/v1/audit-trail/filters` (protected by `requireAuth`):
    - Returns `{ actors: Array<{ id, fullName, email }>, entities: Array<{ entityId, recordType, entityName }> }`.
  - `GET /api/v1/audit-trail/timeline/:recordType/:entityId` (protected by `requireAuth`):
    - Returns `{ entity: { entityId, recordType, entityName }, events }` sorted chronologically (`changedAt` desc by default, with optional `sortOrder`).
  - No `POST`, `PUT`, `PATCH`, or `DELETE` routes registered under `/api/v1/audit-trail`.
- **Frontend Audit Trail & Inspector (`acm-fe`):**
  - Replace the placeholder in the protected `audit-trail` route with the full Audit Trail page + right-hand Record Timeline Inspector matching `acm-design/audit_trail/code.html`.
  - Synchronize filter, search, sort, pagination, and selected/isolated entity state with URL query parameters so links from the Dashboard (Slice 7) and browser reloads preserve state.
  - Implement client-side CSV generation and download for **Export audit log** using the active filtered query results.
  - Render friendly action badges (`Salary change`, `Created`, `Updated`, `Bulk import`, `Marked as left`) and human-readable field labels/values in both the table and the timeline inspector.

---

## Testing Decisions

- **Testing Philosophy:** Test external behavior and contracts at the highest practical seam rather than internal implementation details or private helpers.
- **Backend Seams (`acm-be`):**
  - **Primary seam — HTTP routes (`supertest` against the Express app):** Test `GET /api/v1/audit-trail`, `GET /api/v1/audit-trail/filters`, and `GET /api/v1/audit-trail/timeline/:recordType/:entityId` for authentication enforcement, filter combinations (`recordType`, `action` including `SALARY_CHANGE`, `changedBy`, date range, `search`, `entityId`), chronological sorting (`asc`/`desc`), pagination, summary KPI counts, unified Employee + SalaryDetail timeline, and read-only enforcement (verifying `POST`/`PUT`/`PATCH`/`DELETE` on `/api/v1/audit-trail` return `404`/`405`).
  - **Secondary seam — Audit service/diffing (`vitest`):** Test `oldValues → newValues` diff computation (ignoring noisy timestamps, handling `CREATE`/`UPDATE`/`DELETE`/`IMPORT` snapshots, and resolving `entityName` for deleted records).
  - **Prior art:** `acm-be/src/routes/employee.routes.test.ts` and `acm-be/src/routes/payBand.routes.test.ts`.
- **Frontend Seams (`acm-fe`):**
  - **Primary seam — Page / Component integration (`vitest` + React Testing Library):** Test the Audit Trail workspace with mocked audit service responses, verifying KPI rendering, entity-tab and dropdown filter combinations, chronological sort toggling, row selection updating the Record Timeline Inspector, `old → new` diff rendering, **Filter table to entity** isolation toggle, empty state + reset, and CSV export trigger.
  - **Prior art:** `acm-fe/src/services/employees.service.test.ts` and `acm-fe/src/components/employees/` tests.

---

## Out of Scope

- Mutating, redacting, or deleting audit records (by design, audit tables are immutable).
- Auditing `HrEmployeeAudit` (internal HR authentication accounts) in the HR compensation audit UI.
- Real-time WebSocket/SSE streaming of live audit events (manual refresh / query navigation is sufficient).
- Dashboard "Latest changes" widget integration (covered in Slice 7, which will link into this page).

---

## Further Notes

- Slice 7 (Dashboard) will link its **"Latest changes → Full audit trail"** action directly to `/audit-trail` (and optionally `/audit-trail?recordType=...&entityId=...`), so keeping URL query parameters clean and predictable ensures seamless cross-slice integration.
