# Pay Scales & Local Band Preview Spec

**Feature slug:** `pay-scales`  
**Status:** `ready-for-agent`  
**Slice:** Slice 2 (`VERTICAL_SLICES.md`)  
**Design references:** `acm-design/pay_bands_compensation_framework/code.html`, `acm-design/add_pay_band_masters/code.html`

---

## Problem Statement

With **Org Levels**, **Job Groups**, **Locations**, and **Currencies** in place from Slice 1, the HR Manager still has no way to define actual base pay ranges (`min / mid / max` in USD) for an **Org Level × Job Group** combination, preview what those ranges look like in local currencies and market multipliers across different **Locations**, or safely edit and delete unused pay scales. Furthermore, there is no shared domain logic yet to compute localized ranges or classify an employee's base pay as **Below Band**, **Within Band**, or **Above Band**, which blocks both Employee management (Slice 3) and Compensation Dashboard analytics (Slice 7).

---

## Solution

Deliver end-to-end **Pay Scales & Local Band Preview** (`OrgLevelPayBand`) across backend domain logic, API endpoints, and frontend UI:

1. **Pay Bands CRUD API & In-Use Protection:** Expose authenticated CRUD endpoints for pay scales keyed by `(orgLevelId, jobGroupId)`, validating non-negative ordered ranges (`0 <= min <= mid <= max`), enforcing pair uniqueness (`409 Conflict`), keeping `(orgLevelId, jobGroupId)` immutable on update, blocking deletion (`409 Conflict`) only when `ACTIVE` employees match `(orgLevelId, jobGroupId)`, and recording immutable `CREATE`, `UPDATE`, and `DELETE` audit entries inside managed transactions.
2. **Pure Domain Band Engine:** Implement a shared pure domain module that computes localized `min`, `mid`, and `max` base pay from USD band figures, `Location.payMultiplier`, and `Currency.usdExchangeRate` (rounded to 2 decimal places before returning and classifying), and classifies any base pay into `BELOW`, `WITHIN`, or `ABOVE` (plus band third `BOTTOM`, `MIDDLE`, or `TOP` when `WITHIN`, safely handling `min === max`).
3. **Pay Bands Tab (`acm-design/pay_bands_compensation_framework/code.html`):** Extend the Pay Bands & Compensation Masters workspace with a **Pay bands** summary card and tab featuring a searchable/filterable table (by Org Level and Job Group) and a **Location preview selector** that displays localized Min / Midpoint / Max ranges alongside USD base ranges.
4. **Pay Scale Create/Edit Modal & Live Multiplier Preview (`acm-design/add_pay_band_masters/code.html`):** Build a wide two-column modal dialog with the Pay Scale form on the left and the live **Scale & multiplier preview** card on the right—showing spread percentage, visual range bar, and live localized Min / Midpoint / Max across selected locations.

---

## User Stories

1. As an HR Manager, I want to view all configured pay scales in a **Pay bands** tab on the Pay Bands workspace, so that I can see every Org Level × Job Group range in one place.
2. As an HR Manager, I want to see a summary card showing the total number of configured pay scales, so that I can track framework coverage at a glance.
3. As an HR Manager, I want to filter pay scales by **Org Level** and **Job Group** and search by code or name, so that I can quickly locate a specific pay scale.
4. As an HR Manager, I want to select a **Location** in the Pay Bands table toolbar, so that I can preview every pay scale's localized Min, Midpoint, and Max in that location's currency and pay multiplier.
5. As an HR Manager, I want to see both the USD benchmark scale and the localized range (formatted with the location's currency symbol) when a preview location is selected, so that I can compare global and local compensation simultaneously.
6. As an HR Manager, I want to create a new pay scale by selecting an **Org Level**, a **Job Group**, and entering **Minimum**, **Midpoint**, and **Maximum** base pay in USD, so that employees assigned to that combination have an official pay band.
7. As an HR Manager, I want the system to reject negative pay amounts or out-of-order ranges (anything violating `0 <= min <= mid <= max`) on both the client and server, so that invalid pay scales are never persisted.
8. As an HR Manager, I want the system to allow equal boundary values (`min <= mid <= max`, such as a flat band where `min === mid === max`) without crashing or producing invalid spread/band calculations, so that special flat-rate scales are supported.
9. As an HR Manager, I want the system to reject creating a duplicate pay scale for an `(orgLevelId, jobGroupId)` pair that already exists with a clear `409 Conflict` message, so that each Org Level × Job Group has at most one active pay band.
10. As an HR Manager, I want the system to reject creating a pay scale if the referenced `orgLevelId` or `jobGroupId` does not exist, so that pay scales never reference missing masters.
11. As an HR Manager, I want to see a live **Scale & multiplier preview** card alongside the create/edit form as I type Minimum, Midpoint, and Maximum values, so that I can verify the spread percentage and range visually before saving.
12. As an HR Manager, I want to select one or more **Locations** in the preview panel (or view configured locations) to see live localized Min, Midpoint, and Max calculations (`USD × payMultiplier × usdExchangeRate`) update as I edit the form, so that I can validate local competitiveness across markets immediately.
13. As an HR Manager, I want to edit an existing pay scale's Minimum, Midpoint, and Maximum USD amounts while keeping its `(orgLevelId, jobGroupId)` pair locked, so that I can adjust salary ranges without accidentally re-keying or orphaning active employees.
14. As an HR Manager, I want to delete an unused pay scale after confirming in a clear confirmation dialog, so that I do not remove pay framework data by mistake.
15. As an HR Manager, I want the system to block deleting a pay scale (`409 Conflict`) if any `ACTIVE` employee currently matches its `(orgLevelId, jobGroupId)` pair, so that active employees always retain a valid pay band.
16. As an HR Manager, I want to be allowed to delete a pay scale if only historical `LEFT` employees (and no `ACTIVE` employees) match its `(orgLevelId, jobGroupId)` pair, so that retired pay scales can be cleaned up safely.
17. As an HR Manager, I want every create, update, and delete on a pay scale to automatically record an immutable audit entry with my user ID, timestamp, and `oldValues → newValues`, so that all pay scale changes are traceable.
18. As an HR Manager, I want localized range boundaries to be rounded to 2 decimal places before classification, so that an employee whose base pay equals the displayed local minimum or maximum is always classified as `WITHIN` rather than `BELOW` or `ABOVE` due to floating-point precision.
19. As an HR Manager, I want the Pay Bands tab and create/edit modal to adapt cleanly across mobile (`360px+`) and desktop (`1280px+`) viewports in both light and dark modes, so that I can manage pay scales comfortably on any device.

---

## Implementation Decisions

### Adherence to Existing Standards & Design System
- **Backend Standards:** Follow the controller → service → repository → Sequelize model layering, Joi strict validation (`allowUnknown: false`, `stripUnknown: false`), `sequelize.transaction` wrapping on all mutations, domain errors (`ValidationError`, `NotFoundError`, `ConflictError`), and automatic Sequelize audit hooks (`OrgLevelPayBandAudit`).
- **Frontend Standards & Design Rules:** Follow Next.js App Router conventions, typed service clients, shared `BentoCard` / `DataTable` / `FormField` / `Dialog` primitives, semantic design tokens (`surface`, `surface-2`, `text`, `text-2`, `purple-action`, `green`, `orange`, `tabular-nums`), and WCAG AA contrast in both light and dark themes.

### Design HTML Integration
- **Pay Bands Workspace (`acm-design/pay_bands_compensation_framework/code.html`):**
  - Preserves the Bento summary row at the top of the workspace (upgraded from 3 cards to 4 cards to include **Pay bands** alongside **Org levels**, **Job groups**, and **Locations**).
  - Preserves the pill tab switcher (`role="tablist"`) with **Pay bands** added as a tab, consistent search/filter controls (`grid` toolbar with search input, Org Level filter, Job Group filter, and Location preview selector), and `DataTable` row actions (Edit / Delete).
- **Create / Edit Form & Live Preview (`acm-design/add_pay_band_masters/code.html`):**
  - Implements the split two-column layout from `add_pay_band_masters/code.html` inside a wide modal dialog (`max-w-4xl`) rather than a separate route, keeping workspace filters and tab state intact.
  - **Left column (Form):** Org Level selector (disabled on edit), Job Group selector (disabled on edit), 3-column USD base scale inputs (`Minimum`, `Midpoint`, `Maximum` with `tabular-nums`), inline validation alert, and Cancel / Save footer.
  - **Right column (Live Preview — `Scale & multiplier preview`):** Matches the preview card structure in `add_pay_band_masters/code.html`: header with `{ORG_LEVEL_CODE} · {JOB_GROUP_NAME}` subtitle and spread pill badge (`{spread}% spread`), range summary box (`Min`, `Midpoint`, `Max` + visual range bar), and the **Combined with Location multipliers** section showing live localized Min / Midpoint / Max for selected locations.

### Pure Domain Band Engine
- **Inputs:**
  - Band USD figures: `{ minBasePayUsd, midBasePayUsd, maxBasePayUsd }` (numeric or decimal string).
  - Location & currency: `{ payMultiplier, usdExchangeRate }` (where `usdExchangeRate` is local currency units per 1 USD, matching the baseline currency seeds).
- **Localization Math:**
  - `roundToCents(value) = Math.round((value + Number.EPSILON) * 100) / 100`
  - `localMin = roundToCents(minBasePayUsd * payMultiplier * usdExchangeRate)`
  - `localMid = roundToCents(midBasePayUsd * payMultiplier * usdExchangeRate)`
  - `localMax = roundToCents(maxBasePayUsd * payMultiplier * usdExchangeRate)`
- **Classification Rules:**
  - `basePay < localMin` → `status: 'BELOW'`, `bandThird: null`
  - `basePay > localMax` → `status: 'ABOVE'`, `bandThird: null`
  - `localMin <= basePay <= localMax` → `status: 'WITHIN'`, with `bandThird`:
    - If `localMax === localMin`, return `'MIDDLE'`.
    - Otherwise, divide `[localMin, localMax]` into three equal thirds (`span = localMax - localMin`):
      - `basePay < localMin + span / 3` → `'BOTTOM'`
      - `basePay <= localMin + (2 * span) / 3` → `'MIDDLE'`
      - `basePay > localMin + (2 * span) / 3` → `'TOP'`

### Backend API Contracts (`/api/v1/pay-bands`)
- All endpoints require HR Manager authentication (`requireAuth`).
- **`GET /api/v1/pay-bands`**:
  - Query params: optional `search` (matches Org Level code/name or Job Group code/name), `orgLevelId` (UUID), `jobGroupId` (UUID), `limit` (default `100`, max `100`), `offset` (default `0`).
  - Returns pay bands ordered by `orgLevel.rankOrder ASC`, `orgLevel.code ASC`, `jobGroup.code ASC`, including nested `orgLevel` (`id`, `code`, `name`, `rankOrder`) and `jobGroup` (`id`, `code`, `name`) summaries.
- **`GET /api/v1/pay-bands/:id`**:
  - Returns single pay band with nested `orgLevel` and `jobGroup`, or `404 NotFoundError`.
- **`POST /api/v1/pay-bands`**:
  - Body: `{ orgLevelId, jobGroupId, minBasePayUsd, midBasePayUsd, maxBasePayUsd }`.
  - Validates `0 <= min <= mid <= max`, verifies both `orgLevelId` and `jobGroupId` exist (`404` if missing), enforces unique `(orgLevelId, jobGroupId)` among non-deleted rows (`409 Conflict`), persists inside `sequelize.transaction`, and returns `201`.
- **`PATCH /api/v1/pay-bands/:id`**:
  - Body: `{ minBasePayUsd?, midBasePayUsd?, maxBasePayUsd? }` (at least one field required; `orgLevelId` and `jobGroupId` are rejected by strict Joi schema so the composite key remains immutable).
  - Merges updated fields with existing values and validates `0 <= min <= mid <= max` before updating inside `sequelize.transaction`.
- **`DELETE /api/v1/pay-bands/:id`**:
  - Inside `sequelize.transaction`, counts `Employee` rows where `orgLevelId`, `jobGroupId`, and `status = 'ACTIVE'`.
  - If count > 0, throws `409 Conflict` (`PAY_BAND_IN_USE`) with the active employee count.
  - Otherwise soft-deletes via `destroy({ transaction })`, triggering `OrgLevelPayBandAudit` `DELETE` entry.

### Frontend State & URL Sync
- `PayBandsWorkspace` adds `'pay-bands'` to `PayBandsTab` (`'pay-bands' | 'org-levels' | 'job-groups' | 'locations'`), loads pay bands alongside masters, and syncs tab + search state in URL query parameters (`?tab=pay-bands&search=...`).
- Existing Slice 1 master tabs and tests remain intact.

---

## Testing Decisions

A good test exercises external behavior and observable outcomes (HTTP status codes, response payloads, database/audit state, rendered UI text, and user interactions) rather than internal implementation details or private helper mocks.

- **Pure Domain Seam (Unit Tests — Backend & Frontend):**
  - Test `computeLocalPayBand` and `classifyBasePay` directly with real numbers: USD (`1.0`, `1.0`), non-USD currency + multiplier (`0.88 * 83.5`), 2-decimal rounding precision, exact `localMin` and `localMax` boundaries (`WITHIN`), just-below/just-above boundaries (`BELOW` / `ABOVE`), band thirds (`BOTTOM` / `MIDDLE` / `TOP`), and degenerate `min === mid === max` bands (`MIDDLE`).
- **Backend HTTP + DB Seam (Integration Tests — Supertest against Express App):**
  - Prior art: `orgLevel.routes.test.ts` and `location.routes.test.ts`.
  - Test `GET / POST / PATCH / DELETE /api/v1/pay-bands` end-to-end: auth guard (`401`), range ordering validation (`min > mid`, `mid > max`, negative values → `400`, equal values `min === mid === max` → `201`), duplicate `(orgLevelId, jobGroupId)` rejection (`409`), immutable key rejection on `PATCH` (`400`), in-use deletion block when `ACTIVE` employee exists (`409`), allowed deletion when only `LEFT` employee exists (`204`), and `OrgLevelPayBandAudit` row creation on `CREATE`, `UPDATE`, and `DELETE`.
- **Frontend UI Seam (Component Integration Tests — React Testing Library):**
  - Prior art: `pay-bands-workspace.test.tsx` and `locations-tab.test.tsx`.
  - Test `PayBandsTab`, `PayBandFormDialog`, and `DeletePayBandDialog` via user interactions: filtering by Org Level / Job Group, switching the Location preview selector and verifying localized Min / Midpoint / Max currency formatting, live **Scale & multiplier preview** updates as inputs and selected preview locations change, client-side range ordering error display, conflict error surfacing on duplicate/in-use delete, and confirmation delete flow.

---

## Out of Scope

- Employee CRUD forms, bulk Excel import/export, and employee-level `Pay Band Check` UI (Slice 3–5).
- Audit Trail screen and Record Timeline Inspector UI (Slice 6).
- Compensation Dashboard KPIs and charts (Slice 7).
- Editing Currency exchange rates from the Pay Bands tab.
- Matrix grid toggle view (table view with Location preview selector is used per aligned design).

---

## Further Notes

- `OrgLevelPayBand` and `OrgLevelPayBandAudit` Sequelize models, database migrations, and automatic Sequelize audit hooks are already initialized from Slice 0/1; no new database migrations are required for Slice 2.
- All currency rates in the baseline seed (`USD = 1.0`, `GBP = 0.79`, `EUR = 0.92`, `INR = 83.5`, `CAD = 1.36`, `AUD = 1.52`, `SGD = 1.34`) represent **local currency units per 1 USD**.
