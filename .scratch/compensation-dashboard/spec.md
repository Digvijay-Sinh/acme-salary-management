# Compensation Dashboard & Analytics Drill-Downs Spec

**Feature slug:** `compensation-dashboard`  
**Status:** `ready-for-agent`  
**Slice:** Slice 7 (including Slice 7b) (`VERTICAL_SLICES.md`)  
**Design references:** `acm-design/compensation_dashboard/code.html`

---

## Problem Statement

Slices 1–6 established the compensation master data, localized pay bands, employee directory, bulk Excel workflows, and audit trail, but HR Managers currently land on a placeholder dashboard after signing in. Without an aggregated, USD-normalized executive view, answering basic organization-wide questions—such as *"How much do we spend on payroll?"*, *"What is our typical salary?"*, *"How many employees are paid below or above band?"*, or *"Which countries, departments, or levels cost the most?"*—requires manually exporting spreadsheets or paging through the 10k-row Employee Directory.

---

## Solution

Deliver a read-only, USD-normalized **Compensation Dashboard & Analytics Drill-Downs** experience across backend (`acm-be`) and frontend (`acm-fe`) matching `acm-design/compensation_dashboard/code.html`:

1. **Single-Pass Server-Side Aggregation API (`acm-be`):**
   - Expose a single authenticated `GET /api/v1/dashboard` endpoint accepting optional global filters (`country`, `department`, `orgLevel`) so all cards and charts reflect an atomic, consistent snapshot.
   - Normalize all compensation figures (`basePay`, `bonus`, `allowances`, `totalPay`) to USD using `Currency.usdExchangeRate` (salary currency falling back to location currency) and evaluate pay band status (`BELOW`, `WITHIN`, `ABOVE`) and band thirds (`BOTTOM`, `MIDDLE`, `TOP`) against localized `OrgLevelPayBand` thresholds.
   - Compute all KPIs, pay mix, salary spread histogram, country/department/org-level breakdowns, band-third distribution (Slice 7b), 30-day salary revision cost delta (Slice 7b), and filtered top-5 latest audit changes in PostgreSQL using CTEs, `PERCENTILE_CONT(0.5)`, `FILTER` clauses, `LAG()` window functions, and targeted partial/composite indexes for sub-100ms performance at 10k+ scale.

2. **Bento Dashboard & Drill-Down UI (`acm-fe`):**
   - Replace the placeholder dashboard with the full Bento layout matching `acm-design/compensation_dashboard/code.html`, including SSR-prefetched initial data and filter dropdowns.
   - Wire global Country, Department, and Level filters plus a Reset button to refetch dashboard aggregations smoothly (cancelling stale in-flight requests).
   - Wire clickable drill-downs on **Below band**, **Above band**, **Pay inside band**, and **Pay by country / department / level** bars into `/employees?...` while preserving active dashboard filters, and wire **Latest changes → View all** to `/audit-trail`.

---

## User Stories

1. As an HR Manager, I want the dashboard to load immediately with real organization-wide compensation metrics on sign-in, so that I can answer "how do we pay people?" in seconds without extra clicks.
2. As an HR Manager, I want all dashboard totals, averages, medians, and charts normalized to USD using each currency's `usdExchangeRate`, so that I can compare compensation fairly across countries with different local currencies.
3. As an HR Manager, I want to filter the entire dashboard by Country, Department, and Org Level, so that I can slice compensation metrics for any specific cohort.
4. As an HR Manager, I want a Reset button next to the dashboard filters, so that I can clear all active filters and return to the organization-wide view in one click.
5. As an HR Manager, I want to see **Total headcount** counting all active employees matching the active filters, so that I know the exact size of the workforce segment even if some employees lack a current salary record.
6. As an HR Manager, I want to see **Total yearly pay cost** in USD, so that I know the annualized payroll spend for active employees with current compensation.
7. As an HR Manager, I want to see **Average total pay** in USD, so that I understand the mean annual compensation per salaried active employee.
8. As an HR Manager, I want to see **Typical salary** (median total pay) in USD, so that outliers do not skew my understanding of what a typical employee earns.
9. As an HR Manager, I want to see **Outside band** counts (**Below band** and **Above band**) comparing each employee's local `basePay` against their localized `OrgLevelPayBand`, so that I can spot pay equity and retention risks immediately.
10. As an HR Manager, I want employees who lack a current salary record or matching `OrgLevelPayBand` to be excluded from pay averages/medians and band-status counts rather than treated as $0 or out-of-band, so that incomplete records do not distort analytics.
11. As an HR Manager, I want to see a **Pay mix** donut chart breaking down total yearly cost into Base salary, Bonus, and Allowances (with USD totals, percentages, and hover tooltips), so that I understand how compensation is structured.
12. As an HR Manager, I want to see a **Salary spread** histogram grouping employees into USD yearly pay buckets (`<$40k`, `$40–65k`, `$65–90k`, `$90–120k`, `$120–160k`, `$160k+`) with hover tooltips showing exact counts, so that I can see the shape of our pay distribution.
13. As an HR Manager, I want to see **Pay by country** as clickable horizontal bars showing average USD pay and headcount, so that I can compare regional compensation levels.
14. As an HR Manager, I want to see **Pay by department** as clickable horizontal bars sorted from highest to lowest average USD pay, so that I can identify which departments carry the highest average compensation.
15. As an HR Manager, I want to see **Pay by level** as clickable vertical bars ordered from junior to senior (`rankOrder`), so that I can verify that pay scales upward cleanly with seniority.
16. As an HR Manager, I want to see **Pay inside band** (Slice 7b) showing the percentage and headcount of in-band employees in the Bottom, Middle, and Top thirds of their pay band, so that I can see whether our workforce clusters near band minimums or maximums.
17. As an HR Manager, I want to see **Recent salary changes (last 30 days)** (Slice 7b) showing the net annualized USD cost delta and number of salary revisions in the past 30 days, so that I can track recent payroll growth.
18. As an HR Manager, I want to see **Latest changes** showing the top 5 most recent employee and salary audit updates matching the active dashboard filters, so that I can spot recent compensation activity at a glance.
19. As an HR Manager, I want to click **Below band** or **Above band** to jump to `/employees?band=below` or `/employees?band=above` (preserving any active Country, Department, or Level filters), so that I can immediately inspect and act on those employees.
20. As an HR Manager, I want to click any **Pay inside band** segment to jump to `/employees?band=within` (preserving active filters), so that I can inspect in-band employees.
21. As an HR Manager, I want to click any bar in **Pay by country**, **Pay by department**, or **Pay by level** to jump to `/employees?...` filtered to that clicked dimension (plus other active dashboard filters), so that I can drill straight from a chart into the underlying employee list.
22. As an HR Manager, I want to click **View all** on **Latest changes** to navigate to `/audit-trail`, so that I can investigate the full organization-wide change history.
23. As an HR Manager, I want clear empty states ("No data") on charts and cards when a filter combination matches zero active employees, so that the interface never breaks or shows misleading charts.

---

## Implementation Decisions

### Backend (`acm-be`)

- **Modules to build/modify:**
  - Add dashboard validation, repository, service, controller, and route modules, and mount the route under `/api/v1/dashboard` behind `requireAuth`.
  - Add a Sequelize database migration for dashboard and audit performance indexes.

- **API Contract (`GET /api/v1/dashboard`):**
  - Query parameters (all optional): `country` (Location UUID or country name), `department` (Department UUID or code/name), `orgLevel` (OrgLevel UUID or code/name).
  - Returns a single JSON payload containing:
    - `kpis`: `{ totalHeadcount, salariedHeadcount, totalYearlyPayCostUsd, averageTotalPayUsd, medianTotalPayUsd, belowBandCount, aboveBandCount, withinBandCount }`
    - `payMix`: `{ basePayUsd, bonusUsd, allowancesUsd, totalPayUsd }`
    - `salarySpread`: ordered array of 6 buckets (`<$40k`, `$40–65k`, `$65–90k`, `$90–120k`, `$120–160k`, `$160k+`) with `{ key, label, minUsd, maxUsd, count }`
    - `byCountry`: array of `{ locationId, country, headcount, averagePayUsd, totalPayUsd }`
    - `byDepartment`: array of `{ departmentId, departmentCode, departmentName, headcount, averagePayUsd, totalPayUsd }` sorted by `averagePayUsd DESC`
    - `byOrgLevel`: array of `{ orgLevelId, orgLevelCode, orgLevelName, rankOrder, headcount, averagePayUsd, totalPayUsd }` sorted by `rankOrder ASC`
    - `bandThirds`: `{ bottomCount, middleCount, topCount, totalWithinCount }`
    - `recentSalaryChanges`: `{ changeCount, netCostDeltaUsd, windowDays: 30 }`
    - `latestChanges`: array of up to 5 recent employee/salary audit items formatted with `auditTrail` summary semantics (`auditId`, `entityId`, `entityName`, `action`, `summary`, `changedAt`, `changedByName`).

- **Single-Pass SQL Aggregation & Math:**
  - Filter over active employees (`status = 'ACTIVE'` and `deletedAt IS NULL`) matching `(country, department, orgLevel)`.
  - Join current salary (`isCurrent = true` and `deletedAt IS NULL`), currency (`COALESCE(salCur."usdExchangeRate", locCur."usdExchangeRate")`), location, department, org level, and `OrgLevelPayBand`.
  - Compute `totalHeadcount` over all matching active employees; compute `salariedHeadcount`, `totalYearlyPayCostUsd`, `averageTotalPayUsd`, `medianTotalPayUsd` (`PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY totalPayUsd)`), `payMix`, `salarySpread`, and group-bys over matching active employees with a current salary record (`usdExchangeRate > 0`).
  - Evaluate `bandStatus` and `bandThird` in SQL using the same localized band formula as the Employee Directory (`ROUND((min/maxBasePayUsd * payMultiplier * usdExchangeRate)::numeric, 2)`), excluding employees missing a current salary or matching `OrgLevelPayBand` from `belowBandCount`, `aboveBandCount`, and `bandThirds`.
  - Compute **Recent salary changes (last 30 days)** using a `LAG(totalPay / usdExchangeRate) OVER (PARTITION BY employeeId ORDER BY effectiveFrom ASC, createdAt ASC)` window over `EmployeeSalaryDetail` history for matching active employees, summing `(newTotalPayUsd - prevTotalPayUsd)` and counting rows where `createdAt >= NOW() - INTERVAL '30 days'` and `prevTotalPayUsd IS NOT NULL` (revisions only, excluding initial hire rows).
  - Compute **Latest changes** from `employeesAudit` and `employeeSalaryDetailsAudit` restricted to matching employees (when filters are active), reusing `auditTrail` field-diff/summary formatting.

- **Database Indexes Migration:**
  - Add partial composite index on `employees (status, locationId, departmentId, orgLevelId) WHERE deletedAt IS NULL`.
  - Add partial index on `employeeSalaryDetails (employeeId, createdAt DESC) WHERE deletedAt IS NULL`.
  - Add descending `changedAt` indexes on `employeesAudit (changedAt DESC)` and `employeeSalaryDetailsAudit (changedAt DESC)`.

### Frontend (`acm-fe`)

- **Modules to build/modify:**
  - Add dashboard types and service client (fetching `GET /api/v1/dashboard`).
  - Update the protected dashboard page to SSR-prefetch initial unfiltered dashboard metrics plus filter option lists (`/locations`, `/departments`, `/org-levels`) inside a Suspense boundary (matching the Employees page pattern).
  - Replace the placeholder dashboard component with the full Bento dashboard layout matching `acm-design/compensation_dashboard/code.html` (using existing `BentoCard` / design-system tokens, light/dark support, tabular numbers, responsive SVG donut, CSS/SVG bar charts, and hover tooltips).

- **Filter & Drill-Down Interactions:**
  - Changing Country, Department, or Level dropdowns triggers a client-side `GET /api/v1/dashboard` fetch with `AbortController` to cancel stale in-flight requests; **Reset** clears all three filters and refetches.
  - Drill-down links build `/employees?...` query strings preserving active dashboard filters:
    - **Below band** → `/employees?band=below` (+ active filters)
    - **Above band** → `/employees?band=above` (+ active filters)
    - **Pay inside band** segments → `/employees?band=within` (+ active filters)
    - **Pay by country / department / level** bars → `/employees?country=<id>` / `/employees?department=<id>` / `/employees?level=<id>` (+ remaining active filters)
    - **Latest changes → View all** → `/audit-trail`

---

## Testing Decisions

A good test verifies external observable behavior (HTTP contracts, SQL aggregation outputs against seeded/transactional DB data, rendered DOM numbers/links, and user interactions) without coupling to internal helper structures or raw SQL string formatting.

- **Backend tests (`acm-be`):**
  - Follow the existing Vitest + Supertest route/service integration test patterns (prior art: employee directory and audit trail route/service tests).
  - Verify `GET /api/v1/dashboard` requires authentication (401 unauthenticated) and validates filter params.
  - Verify USD currency conversion math across mixed currencies (e.g., USD, INR, EUR) for `totalYearlyPayCostUsd`, `averageTotalPayUsd`, `medianTotalPayUsd`, `payMix`, `salarySpread`, and group-bys.
  - Verify `LEFT` employees are excluded, active employees without salary are counted in `totalHeadcount` only, and employees without `OrgLevelPayBand` are excluded from `belowBandCount` / `aboveBandCount` / `bandThirds`.
  - Verify `country`, `department`, and `orgLevel` filters narrow KPIs, charts, `bandThirds`, `recentSalaryChanges`, and `latestChanges` accurately.
  - Verify 30-day salary revision delta math excludes initial hire rows and sums `(new - previous)` in USD.

- **Frontend tests (`acm-fe`):**
  - Follow the existing Vitest + React Testing Library component test patterns (prior art: employee directory workspace and dashboard content tests).
  - Verify initial KPIs, Pay mix, Salary spread, Country/Dept/Level bars, Pay inside band, Recent salary changes, and Latest changes render accurately from props.
  - Verify changing filters and clicking Reset trigger `GET /api/v1/dashboard` with the expected query parameters.
  - Verify empty-state rendering when `totalHeadcount === 0`.
  - Verify drill-down links/clicks produce the expected `/employees?...` (with preserved active filters) and `/audit-trail` navigation targets.

---

## Out of Scope

- Exporting dashboard charts/metrics to PDF or Excel (Excel export lives in the Employee Directory).
- Multi-currency display toggle on the dashboard (all dashboard figures are reported in USD).
- Separate `bandThird` (`bottom`/`middle`/`top`) filter support in the Employee Directory (Pay inside band segments drill down to `band=within`).
- Historical time-series snapshots or custom date-range pickers for KPIs (dashboard reflects current active snapshot plus fixed 30-day salary revision window).

---

## Further Notes

- Design parity reference: `acm-design/compensation_dashboard/code.html` defines the 4-row Bento grid, card titles, color tokens (`purple`, `green`, `yellow`, `orange`), and human-friendly labels (`Typical salary`, `Outside band`, `Pay mix`, `Salary spread`, `Latest changes`, `Pay inside band`, `Recent salary changes`).
- Existing domain logic in `payBandEngine` and `auditTrail` should be aligned with or reused where appropriate so band classifications and audit summaries stay consistent across Employee Directory, Audit Trail, and Dashboard.
