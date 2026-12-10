# 02 — Pay Mix Donut & Salary Spread Histogram

**What to build:** Add the **Pay mix** donut chart and **Salary spread** histogram (Row 2 of the Compensation Dashboard), backed by USD-normalized aggregations in `GET /api/v1/dashboard`.

**Blocked by:** 01 — Dashboard DB Indexes, Core KPIs & Bento Filter Shell

**Status:** ready-for-agent

---

## Acceptance Criteria

- [ ] `GET /api/v1/dashboard` returns `payMix`: `{ basePayUsd, bonusUsd, allowancesUsd, totalPayUsd }` summed across active salaried matching employees.
- [ ] `GET /api/v1/dashboard` returns `salarySpread`: ordered array of 6 buckets (`<$40k`, `$40–65k`, `$65–90k`, `$90–120k`, `$120–160k`, `$160k+`) with `{ key, label, minUsd, maxUsd, count }` covering all active salaried matching employees.
- [ ] Row 2 renders **Pay mix** as an SVG donut chart (`Base salary` in `purple`, `Bonus` in `green`, `Allowances` in `yellow`) with center formatted total, percentage + USD breakdown legend, and hover tooltips.
- [ ] Row 2 renders **Salary spread** as a 6-bar vertical histogram (`bg-purple hover:bg-purple-action`) with hover tooltips showing exact employee counts per bucket.
- [ ] Both cards display a clean `"No data"` empty state when `salariedHeadcount === 0` or `totalHeadcount === 0`.
- [ ] Backend and frontend tests verify mixed-currency `payMix` totals, `salarySpread` bucket boundaries, hover tooltip / rendered text, and empty states.

---

## Design Mockup (`acm-design/compensation_dashboard/code.html`)

- **Row 2 Grid (lines 271–338):** `grid grid-cols-1 lg:grid-cols-12 gap-unit-4 items-stretch`.
- **Card 6 — Pay Mix Donut (`lg:col-span-5`, lines 274–321):**
  - Header: `"Pay mix"` (`text-fs-md`), subtitle `"Share of total yearly cost"` (`text-fs-xs`).
  - Body: SVG donut (`viewBox="0 0 120 120"`, `w-40 h-40 -rotate-90`, `r="46"`, `stroke-width="16"`, circumference `2 * π * 46 ≈ 289.03`).
  - Slice colors: Base salary `#7C5CFF` (`bg-purple`), Bonus `#1FC77A` (`bg-green`), Allowances `#FFD233` (`bg-yellow`).
  - Center label: compact total (e.g. `$842.5M`) + `"Total cost"` (`text-fs-2xs`).
  - Right legend: 3 rows with colored dot, label, and `pct% ($amount)` in `tabular-nums`.
  - Tooltip on slice hover: e.g. `"Base salary: $690,850,000 (82%)"`.
  - Empty state: `"No data"` (`py-unit-8 text-center text-fs-xs`).
- **Card 7 — Salary Spread Histogram (`lg:col-span-7`, lines 324–337):**
  - Header: `"Salary spread"` (`text-fs-md`), subtitle `"Number of employees across yearly pay ranges"` (`text-fs-xs`), right hint `"Hover bars for exact count"` (`text-fs-2xs`).
  - Body: `flex items-end gap-unit-3 h-44 pt-unit-4`. Each column has a proportional bar (`rounded-t-control bg-purple hover:bg-purple-action`, minimum visible height `10%` if `count > 0`, `4%` if `0`) above its bucket label (`text-fs-2xs tabular-nums whitespace-nowrap`).
  - Tooltip on bar hover: `"{label}: {count} employees"`.
  - Empty state: `"No data"` (`py-unit-8 text-center text-fs-xs`).

---

## DB Query Instructions

Extend the `filtered_employees` CTE from Ticket 01 (restricted to `"hasSalary" = true`):
- **`payMix`:**
  - `COALESCE(ROUND(SUM("basePayUsd"), 2), 0) AS "basePayUsd"`
  - `COALESCE(ROUND(SUM("bonusUsd"), 2), 0) AS "bonusUsd"`
  - `COALESCE(ROUND(SUM("allowancesUsd"), 2), 0) AS "allowancesUsd"`
  - `COALESCE(ROUND(SUM("totalPayUsd"), 2), 0) AS "totalPayUsd"`
- **`salarySpread`:** Use `COUNT(*) FILTER (...)` in a single pass over salaried rows so all 6 buckets are always returned in order:
  - `under_40k`: `"totalPayUsd" < 40000` (`label: '<$40k'`, `minUsd: 0`, `maxUsd: 39999.99`)
  - `40k_65k`: `"totalPayUsd" >= 40000 AND "totalPayUsd" < 65000` (`label: '$40–65k'`, `minUsd: 40000`, `maxUsd: 64999.99`)
  - `65k_90k`: `"totalPayUsd" >= 65000 AND "totalPayUsd" < 90000` (`label: '$65–90k'`, `minUsd: 65000`, `maxUsd: 89999.99`)
  - `90k_120k`: `"totalPayUsd" >= 90000 AND "totalPayUsd" < 120000` (`label: '$90–120k'`, `minUsd: 90000`, `maxUsd: 119999.99`)
  - `120k_160k`: `"totalPayUsd" >= 120000 AND "totalPayUsd" < 160000` (`label: '$120–160k'`, `minUsd: 120000`, `maxUsd: 159999.99`)
  - `160k_plus`: `"totalPayUsd" >= 160000` (`label: '$160k+'`, `minUsd: 160000`, `maxUsd: null`)
