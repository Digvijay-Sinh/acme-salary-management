# 03 — Pay by Country, Department & Level Breakdowns

**What to build:** Add the **Pay by country**, **Pay by department**, and **Pay by level** breakdown charts (Row 3 of the Compensation Dashboard), including clickable drill-downs to `/employees?...` that preserve active dashboard filters.

**Blocked by:** 01 — Dashboard DB Indexes, Core KPIs & Bento Filter Shell

**Status:** ready-for-agent

---

## Acceptance Criteria

- [ ] `GET /api/v1/dashboard` returns:
  - `byCountry`: array of `{ locationId, country, headcount, averagePayUsd, totalPayUsd }` sorted by `averagePayUsd DESC`.
  - `byDepartment`: array of `{ departmentId, departmentCode, departmentName, headcount, averagePayUsd, totalPayUsd }` sorted by `averagePayUsd DESC`.
  - `byOrgLevel`: array of `{ orgLevelId, orgLevelCode, orgLevelName, rankOrder, headcount, averagePayUsd, totalPayUsd }` sorted by `rankOrder ASC`.
- [ ] Row 3 renders **Pay by country** (horizontal `bg-purple` bars) and **Pay by department** (horizontal `bg-green` bars) with name, formatted average USD pay, proportional bar, and hover tooltip (`"{name} — {count} people · Total ${total}"`).
- [ ] Row 3 renders **Pay by level** (vertical `bg-orange` bars ordered junior to senior by `rankOrder`) with level code labels and hover tooltip (`"{code} · {name} — Avg ${avg} · {count} people"`).
- [ ] Clicking any bar navigates to `/employees?...` with the clicked dimension (`country=<locationId>`, `department=<departmentId>`, or `level=<orgLevelId>`) merged with the other active dashboard filters.
- [ ] Each card renders a `"No data"` empty state when its dataset is empty.
- [ ] Backend and frontend tests verify grouping, sorting, drill-down URL construction, and empty states.

---

## Design Mockup (`acm-design/compensation_dashboard/code.html`)

- **Row 3 Grid (lines 340–377):** `grid grid-cols-1 lg:grid-cols-3 gap-unit-4 items-stretch`.
- **Card 8 — Pay by Country (lines 343–352 & 655–688):**
  - Header: `"Pay by country"`, subtitle `"Average pay · click bar to view list"`.
  - Horizontal bar list (`gap-unit-3`): each item is a clickable link (`group flex flex-col gap-unit-1`) with top row (`country` left, `$avg` right in `tabular-nums`) and progress track (`h-2.5 w-full rounded-pill bg-light-surface-2 dark:bg-dark-surface-2`) with `bg-purple` fill (`min-width: 8%`).
- **Card 9 — Pay by Department (lines 355–364 & 655–688):**
  - Header: `"Pay by department"`, subtitle `"Highest to lowest average pay"`.
  - Same horizontal bar layout using `bg-green` fill.
- **Card 10 — Pay by Level (lines 367–376 & 690–719):**
  - Header: `"Pay by level"`, subtitle `"Junior to senior average pay"`.
  - Vertical bar container (`flex items-end gap-unit-2.5 h-44 pt-unit-4`): each column is a clickable link with proportional `bg-orange` bar (`rounded-t-control`, minimum height `12%`) above the level code (`text-fs-2xs tabular-nums whitespace-nowrap`).

---

## DB Query Instructions

Aggregate over `filtered_employees` from Ticket 01 where `"hasSalary" = true`:
- **`byCountry`:**
  ```sql
  SELECT
    "locationId"::text AS "locationId",
    "country",
    COUNT(*)::int AS "headcount",
    ROUND(AVG("totalPayUsd"), 2) AS "averagePayUsd",
    ROUND(SUM("totalPayUsd"), 2) AS "totalPayUsd"
  FROM filtered_employees
  WHERE "hasSalary" = true AND "locationId" IS NOT NULL
  GROUP BY "locationId", "country"
  ORDER BY "averagePayUsd" DESC, "country" ASC
  ```
- **`byDepartment`:**
  ```sql
  SELECT
    "departmentId"::text AS "departmentId",
    "departmentCode",
    "departmentName",
    COUNT(*)::int AS "headcount",
    ROUND(AVG("totalPayUsd"), 2) AS "averagePayUsd",
    ROUND(SUM("totalPayUsd"), 2) AS "totalPayUsd"
  FROM filtered_employees
  WHERE "hasSalary" = true AND "departmentId" IS NOT NULL
  GROUP BY "departmentId", "departmentCode", "departmentName"
  ORDER BY "averagePayUsd" DESC, "departmentName" ASC
  ```
- **`byOrgLevel`:**
  ```sql
  SELECT
    "orgLevelId"::text AS "orgLevelId",
    "orgLevelCode",
    "orgLevelName",
    "rankOrder"::int AS "rankOrder",
    COUNT(*)::int AS "headcount",
    ROUND(AVG("totalPayUsd"), 2) AS "averagePayUsd",
    ROUND(SUM("totalPayUsd"), 2) AS "totalPayUsd"
  FROM filtered_employees
  WHERE "hasSalary" = true AND "orgLevelId" IS NOT NULL
  GROUP BY "orgLevelId", "orgLevelCode", "orgLevelName", "rankOrder"
  ORDER BY "rankOrder" ASC, "orgLevelCode" ASC
  ```
