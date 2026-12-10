# 01 — Dashboard DB Indexes, Core KPIs & Bento Filter Shell

**What to build:** Replace the placeholder `/dashboard` page with the live, SSR-prefetched **Compensation Dashboard** shell (`How we pay people`), global Country / Department / Level filters + Reset button, and Row 1's 5 KPI cards backed by a new authenticated `GET /api/v1/dashboard` endpoint and PostgreSQL performance indexes.

**Blocked by:** None — can start immediately

**Status:** ready-for-agent

---

## Acceptance Criteria

- [ ] A Sequelize migration adds the 4 partial/composite/audit performance indexes without breaking existing queries.
- [ ] `GET /api/v1/dashboard` requires authentication (`401` when unauthenticated) and validates optional query params (`country`, `department`, `orgLevel` — accepting UUID or name/code).
- [ ] `kpis` returns `totalHeadcount` (all active matching employees), `salariedHeadcount` (active matching employees with a current salary record and `usdExchangeRate > 0`), `totalYearlyPayCostUsd`, `averageTotalPayUsd`, `medianTotalPayUsd`, `belowBandCount`, `aboveBandCount`, and `withinBandCount`.
- [ ] `LEFT` employees are excluded from all counts and metrics; active employees without a current salary are counted in `totalHeadcount` only; employees without a matching `OrgLevelPayBand` are excluded from `belowBandCount`, `aboveBandCount`, and `withinBandCount`.
- [ ] `/dashboard` SSR-prefetches initial unfiltered dashboard metrics and filter options (`/locations`, `/departments`, `/org-levels`) inside a Suspense boundary.
- [ ] Changing Country, Department, or Level dropdowns refetches `GET /api/v1/dashboard` using `AbortController` to cancel stale in-flight requests; clicking **Reset** clears all 3 filters and refetches.
- [ ] Clicking **Below band** or **Above band** navigates to `/employees?band=below` or `/employees?band=above` while preserving any active Country, Department, and Level filters.
- [ ] Backend (Vitest + Supertest) and frontend (Vitest + React Testing Library) tests pass.

---

## Design Mockup (`acm-design/compensation_dashboard/code.html`)

- **Page Heading & Global Filters (lines 183–227):**
  - Left: `<h1>` `"How we pay people"` (`text-fs-lg`, `font-fs`), subtitle `"All cards and charts reflect the active filters below, reported in USD."` (`text-fs-xs`, `text-light-text-2 dark:text-dark-text-2`).
  - Right: 3 `<select>` controls (`All countries`, `All departments`, `All levels` formatted as `code · name` or `name`) + secondary **Reset** button (`restart_alt` / `RotateCcw` icon + `"Reset"`).
- **Row 1 — 5 KPI Cards (lines 229–269):**
  - Responsive 5-column grid: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-unit-4 items-stretch`.
  - Cards 1–4 use elevated `BentoCard` styling (`rounded-card p-unit-5`, `tabular-nums`, `text-fs-lg` value above `text-fs-xs` muted label):
    1. **Total headcount** (`#kpi-headcount`, formatted integer e.g. `10,000`)
    2. **Total yearly pay cost** (`#kpi-total-cost`, USD currency e.g. `$842,500,000`)
    3. **Average total pay** (`#kpi-avg-pay`, USD currency e.g. `$84,250`)
    4. **Typical salary** (`#kpi-median-pay`, USD currency e.g. `$76,400`)
  - Card 5 (**Outside band**):
    - Two side-by-side clickable links in `tabular-nums`:
      - Left: `<Link>` to `/employees?band=below` (+ active filters) showing count in `text-orange-ink dark:text-orange` (`group-hover:underline`) and `"Below band"` (`text-fs-2xs`).
      - Right (text-right): `<Link>` to `/employees?band=above` (+ active filters) showing count in `text-purple-ink dark:text-purple-soft` (`group-hover:underline`) and `"Above band"` (`text-fs-2xs`).
    - Bottom label: `"Outside band"` (`text-fs-xs`).

---

## DB Query Instructions

### 1. Performance Indexes Migration
Create a Sequelize migration adding these 4 indexes (using `CREATE INDEX IF NOT EXISTS ...` or `queryInterface.addIndex` with `where` / descending order):
- Partial composite index on `"employees" ("status", "locationId", "departmentId", "orgLevelId") WHERE "deletedAt" IS NULL`
- Partial index on `"employeeSalaryDetails" ("employeeId", "createdAt" DESC) WHERE "deletedAt" IS NULL`
- Descending `changedAt` index on `"employeesAudit" ("changedAt" DESC)`
- Descending `changedAt` index on `"employeeSalaryDetailsAudit" ("changedAt" DESC)`

### 2. Core Single-Pass PostgreSQL CTE (`filtered_employees`)
Query `employees` (`e`) as the base cohort so all subsequent tickets reuse the same CTE structure:
- Filter `e."status" = 'ACTIVE' AND e."deletedAt" IS NULL`.
- Apply optional filters `(country, department, orgLevel)`:
  - `country`: match `l."id"::text = :country OR LOWER(l."country") = LOWER(:country)`
  - `department`: match `d."id"::text = :department OR LOWER(d."code") = LOWER(:department) OR LOWER(d."name") = LOWER(:department)`
  - `orgLevel`: match `ol."id"::text = :orgLevel OR LOWER(ol."code") = LOWER(:orgLevel) OR LOWER(ol."name") = LOWER(:orgLevel)`
- `LEFT JOIN "locations" l ON l."id" = e."locationId" AND l."deletedAt" IS NULL`
- `LEFT JOIN "departments" d ON d."id" = e."departmentId" AND d."deletedAt" IS NULL`
- `LEFT JOIN "orgLevels" ol ON ol."id" = e."orgLevelId" AND ol."deletedAt" IS NULL`
- `LEFT JOIN "employeeSalaryDetails" s ON s."employeeId" = e."id" AND s."isCurrent" = true AND s."deletedAt" IS NULL`
- `LEFT JOIN "currencies" salCur ON salCur."code" = s."currencyCode" AND salCur."deletedAt" IS NULL`
- `LEFT JOIN "currencies" locCur ON locCur."code" = l."currencyCode" AND locCur."deletedAt" IS NULL`
- `LEFT JOIN "orgLevelPayBands" pb ON pb."orgLevelId" = e."orgLevelId" AND pb."jobGroupId" = e."jobGroupId" AND pb."deletedAt" IS NULL`
- Effective exchange rate: `COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate")::numeric`
- Normalize USD values for salaried rows (`s."id" IS NOT NULL AND exchangeRate > 0`):
  - `basePayUsd = (s."basePay"::numeric / exchangeRate)`
  - `bonusUsd = (s."bonus"::numeric / exchangeRate)`
  - `allowancesUsd = (s."allowances"::numeric / exchangeRate)`
  - `totalPayUsd = (COALESCE(s."totalPay", s."basePay" + s."bonus" + s."allowances")::numeric / exchangeRate)`
- Localized pay band thresholds (matching `payBandEngine.ts`):
  - `localMin = ROUND((pb."minBasePayUsd"::numeric * l."payMultiplier"::numeric * exchangeRate), 2)`
  - `localMax = ROUND((pb."maxBasePayUsd"::numeric * l."payMultiplier"::numeric * exchangeRate), 2)`
  - Evaluate `bandStatus` only when `s."id" IS NOT NULL AND pb."id" IS NOT NULL AND exchangeRate > 0`:
    - `s."basePay"::numeric < localMin` → `'BELOW'`
    - `s."basePay"::numeric > localMax` → `'ABOVE'`
    - otherwise → `'WITHIN'`
- Aggregate KPIs in a single `SELECT`:
  - `COUNT(*)::int AS "totalHeadcount"`
  - `COUNT(*) FILTER (WHERE "hasSalary")::int AS "salariedHeadcount"`
  - `COALESCE(ROUND(SUM("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "totalYearlyPayCostUsd"`
  - `COALESCE(ROUND(AVG("totalPayUsd") FILTER (WHERE "hasSalary"), 2), 0) AS "averageTotalPayUsd"`
  - `COALESCE(ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY "totalPayUsd") FILTER (WHERE "hasSalary"))::numeric, 2), 0) AS "medianTotalPayUsd"`
  - `COUNT(*) FILTER (WHERE "bandStatus" = 'BELOW')::int AS "belowBandCount"`
  - `COUNT(*) FILTER (WHERE "bandStatus" = 'ABOVE')::int AS "aboveBandCount"`
  - `COUNT(*) FILTER (WHERE "bandStatus" = 'WITHIN')::int AS "withinBandCount"`
