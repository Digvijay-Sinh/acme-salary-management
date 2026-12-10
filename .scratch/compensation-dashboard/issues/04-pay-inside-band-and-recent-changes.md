# 04 — Pay Inside Band & 30-Day Salary Revision Delta

**What to build:** Add the Slice 7b analytics cards (Row 4 right of the Compensation Dashboard): **Pay inside band** (bottom/middle/top third distribution with drill-down to `/employees?band=within`) and **Recent salary changes (last 30 days)** (net annualized USD cost delta and revision count).

**Blocked by:** 01 — Dashboard DB Indexes, Core KPIs & Bento Filter Shell

**Status:** ready-for-agent

---

## Acceptance Criteria

- [ ] `GET /api/v1/dashboard` returns `bandThirds`: `{ bottomCount, middleCount, topCount, totalWithinCount }` computed over active matching employees whose `bandStatus = 'WITHIN'`.
- [ ] `bandThirds` classification matches `payBandEngine.ts` (`localMax === localMin` → `MIDDLE`; `basePay < localMin + span/3` → `BOTTOM`; `basePay <= localMin + 2*span/3` → `MIDDLE`; else `TOP`).
- [ ] `GET /api/v1/dashboard` returns `recentSalaryChanges`: `{ changeCount, netCostDeltaUsd, windowDays: 30 }` counting salary revisions (excluding initial hire rows) created in the last 30 days for active matching employees.
- [ ] **Pay inside band** renders the 3-segment stacked bar (`bg-orange`, `bg-green`, `bg-purple`), percentage labels, hover tooltips with headcount & percentage, and clickable segments navigating to `/employees?band=within` while preserving active filters.
- [ ] **Recent salary changes (last 30 days)** renders the signed USD cost delta (e.g. `+$1,842,000` or `-$120,000`) and `"N changes in last 30 days"`, and handles zero changes cleanly.
- [ ] Backend and frontend tests verify band-third boundary math, 30-day revision delta excluding initial hire rows, drill-down URLs, and zero-state rendering.

---

## Design Mockup (`acm-design/compensation_dashboard/code.html`)

- **Row 4 Right Container (`lg:col-span-5 flex flex-col gap-unit-4`, lines 433–459):**
- **Extra 1 — Pay Inside Band (lines 436–451 & 604–616):**
  - Header: `"Pay inside band"` (`text-fs-md`), subtitle `"Share of employees in bottom, middle, and top third"` (`text-fs-xs`).
  - Stacked bar (`h-4 w-full rounded-pill bg-light-surface-2 dark:bg-dark-surface-2 overflow-hidden flex`):
    - Bottom third: `bg-orange cursor-pointer`
    - Middle third: `bg-green cursor-pointer`
    - Top third: `bg-purple cursor-pointer`
  - Labels below (`flex flex-wrap items-center justify-between gap-unit-2 tabular-nums text-fs-2xs`): `"Bottom third: X%"`, `"Middle third: Y%"`, `"Top third: Z%"`.
  - Tooltip on each segment: `"{Third}: {count} people ({pct}%)"`.
  - When `totalWithinCount === 0`, all segment widths are `0%` and labels show `0%`.
- **Extra 2 — Recent Salary Changes (lines 453–458):**
  - Top label: `"Recent salary changes (last 30 days)"` (`text-fs-xs text-light-text-2 dark:text-dark-text-2`).
  - Primary stat (`text-fs-lg tabular-nums`): positive delta in `text-green-ink dark:text-green` (`+$1,842,000`), negative in `text-orange-ink dark:text-orange` (`-$...`), zero as `$0`.
  - Bottom label (`text-fs-xs tabular-nums`): `"{count} changes in last 30 days"`.

---

## DB Query Instructions

### 1. `bandThirds` (from `filtered_employees` CTE)
For rows where `"bandStatus" = 'WITHIN'`, compute `"bandThird"`:
```sql
CASE
  WHEN "localMax" = "localMin" THEN 'MIDDLE'
  WHEN "basePay" < "localMin" + (("localMax" - "localMin") / 3.0) THEN 'BOTTOM'
  WHEN "basePay" <= "localMin" + (2.0 * ("localMax" - "localMin") / 3.0) THEN 'MIDDLE'
  ELSE 'TOP'
END
```
Aggregate with `FILTER`:
- `COUNT(*) FILTER (WHERE "bandThird" = 'BOTTOM')::int AS "bottomCount"`
- `COUNT(*) FILTER (WHERE "bandThird" = 'MIDDLE')::int AS "middleCount"`
- `COUNT(*) FILTER (WHERE "bandThird" = 'TOP')::int AS "topCount"`
- `COUNT(*) FILTER (WHERE "bandStatus" = 'WITHIN')::int AS "totalWithinCount"`

### 2. `recentSalaryChanges` (30-Day Window via `LAG()`)
Query `employeeSalaryDetails` (`s`) joined to the active filtered `employees` cohort (`e`) and `currencies` (`COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate")`):
```sql
WITH salary_history AS (
  SELECT
    s."employeeId",
    s."createdAt",
    (COALESCE(s."totalPay", s."basePay" + s."bonus" + s."allowances")::numeric / NULLIF(COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate")::numeric, 0)) AS "totalPayUsd",
    LAG(
      COALESCE(s."totalPay", s."basePay" + s."bonus" + s."allowances")::numeric / NULLIF(COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate")::numeric, 0)
    ) OVER (
      PARTITION BY s."employeeId"
      ORDER BY s."effectiveFrom" ASC, s."createdAt" ASC, s."id" ASC
    ) AS "prevTotalPayUsd"
  FROM "employeeSalaryDetails" s
  INNER JOIN filtered_employee_ids fe ON fe."id" = s."employeeId"
  LEFT JOIN "locations" l ON l."id" = fe."locationId" AND l."deletedAt" IS NULL
  LEFT JOIN "currencies" salCur ON salCur."code" = s."currencyCode" AND salCur."deletedAt" IS NULL
  LEFT JOIN "currencies" locCur ON locCur."code" = l."currencyCode" AND locCur."deletedAt" IS NULL
  WHERE s."deletedAt" IS NULL
)
SELECT
  COUNT(*)::int AS "changeCount",
  COALESCE(ROUND(SUM("totalPayUsd" - "prevTotalPayUsd"), 2), 0) AS "netCostDeltaUsd"
FROM salary_history
WHERE "createdAt" >= NOW() - INTERVAL '30 days'
  AND "prevTotalPayUsd" IS NOT NULL
  AND "totalPayUsd" IS NOT NULL;
```
Note: `prevTotalPayUsd IS NOT NULL` ensures initial hire salary rows are excluded from revision counts and cost deltas.
