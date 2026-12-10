# 05 — Latest Changes Audit Feed

**What to build:** Add the **Latest changes** table (Row 4 left of the Compensation Dashboard) showing the 5 most recent employee and salary audit updates for active employees matching the dashboard filters, with a **View all** link to `/audit-trail`.

**Blocked by:** 01 — Dashboard DB Indexes, Core KPIs & Bento Filter Shell

**Status:** ready-for-agent

---

## Acceptance Criteria

- [ ] `GET /api/v1/dashboard` returns `latestChanges`: array of up to 5 recent items `{ auditId, entityId, entityName, action, summary, changedAt, changedByName }` ordered by `changedAt DESC`.
- [ ] Results are restricted to `employeesAudit` and `employeeSalaryDetailsAudit` records whose employee belongs to the active filtered cohort (`status = 'ACTIVE'`, `deletedAt IS NULL`, and matching `country`, `department`, `orgLevel`).
- [ ] Audit summaries reuse `auditTrail` service/formatter semantics (e.g., salary/bonus/level field-diff formatting and actor name resolution).
- [ ] Row 4 left renders the **Latest changes** table (`Who`, `What changed`, `When`) and the **View all** link pointing to `/audit-trail`.
- [ ] Displays a clean `"No recent changes"` / `"No data"` empty state when no audit rows match the active filters.
- [ ] Backend and frontend tests verify filter-scoped audit results, top-5 limit, summary formatting, `/audit-trail` link, and empty state.

---

## Design Mockup (`acm-design/compensation_dashboard/code.html`)

- **Card 11 — Latest Changes Table (`lg:col-span-7`, lines 382–431):**
  - Header: `"Latest changes"` (`text-fs-md`), subtitle `"Recent compensation updates"` (`text-fs-xs`), right link `"View all"` (`text-fs-xs text-purple-ink dark:text-purple-soft hover:underline`) → `/audit-trail`.
  - Table (`overflow-x-auto`, `w-full min-w-[540px] text-left border-collapse`):
    - Columns: `Who` (`py-unit-2 pr-unit-4`), `What changed` (`py-unit-2 px-unit-4`), `When` (`py-unit-2 pl-unit-4 text-right`).
    - Body rows (`divide-y divide-black/[0.06] dark:divide-white/[0.07] tabular-nums`, `hover:bg-light-surface-2 dark:hover:bg-dark-surface-2`):
      - `Who`: `entityName` (`text-fs-xs text-light-text dark:text-dark-text`)
      - `What changed`: `summary` (`text-fs-xs text-light-text-2 dark:text-dark-text-2`)
      - `When`: human-readable relative/short timestamp (`text-fs-2xs text-light-text-2 dark:text-dark-text-2 text-right`)

---

## DB Query Instructions

Query `employeesAudit` and `employeeSalaryDetailsAudit` restricted to `filtered_employee_ids` (the active `employees` matching `country`, `department`, `orgLevel`), taking advantage of the descending `changedAt` indexes added in Ticket 01:
```sql
WITH scoped_audit AS (
  SELECT
    a."auditId"::text AS "auditId",
    a."entityId"::text AS "entityId",
    'Employee'::text AS "recordType",
    'employeesAudit'::text AS "sourceTable",
    a."action"::text AS "rawAction",
    a."action"::text AS "action",
    a."oldValues",
    a."newValues",
    a."changedBy"::text AS "changedBy",
    a."changedAt"
  FROM "employeesAudit" a
  INNER JOIN filtered_employee_ids fe ON fe."id" = a."entityId"

  UNION ALL

  SELECT
    a."auditId"::text AS "auditId",
    COALESCE(a."newValues"->>'employeeId', a."oldValues"->>'employeeId', a."entityId"::text) AS "entityId",
    'Employee'::text AS "recordType",
    'employeeSalaryDetailsAudit'::text AS "sourceTable",
    a."action"::text AS "rawAction",
    'SALARY_CHANGE'::text AS "action",
    a."oldValues",
    a."newValues",
    a."changedBy"::text AS "changedBy",
    a."changedAt"
  FROM "employeeSalaryDetailsAudit" a
  INNER JOIN filtered_employee_ids fe
    ON fe."id"::text = COALESCE(a."newValues"->>'employeeId', a."oldValues"->>'employeeId')
)
SELECT *
FROM scoped_audit
ORDER BY "changedAt" DESC, "auditId" DESC
LIMIT 5;
```
Pass the resulting rows through the existing `auditTrail` lookup/summary formatter so `entityName`, `summary`, and `changedByName` match `/audit-trail` formatting.
