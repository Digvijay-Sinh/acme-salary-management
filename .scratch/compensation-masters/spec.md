# Protected App Shell & Compensation Masters Spec

**Feature slug:** `compensation-masters`  
**Status:** `ready-for-agent`  
**Slice:** Slice 1 (`VERTICAL_SLICES.md`)

---

## Problem Statement

After signing in as an HR Manager, the workspace currently stops at a minimal dashboard placeholder with no shared navigation header, no database migrations for the core and audit schema, no baseline currency or department data, and no way to create, edit, or safely remove compensation master data (**Org Levels**, **Job Groups**, and **Locations**). Without these foundational masters, transactional audit logging, and database migrations in place, the HR Manager cannot configure the company's compensation framework or proceed to pay scales and employee records.

---

## Solution

Deliver the persistent protected application shell and end-to-end **Compensation Masters** management across database, backend API, and frontend UI:

1. **Protected App Shell:** Upgrade the authenticated workspace layout with the persistent ACME Pay top navigation bar (**Dashboard**, **Employees**, **Pay bands**, **Audit trail**, quick employee search, **+ Add employee** CTA, theme toggle, signed-in HR Manager identity, and sign-out) working cleanly in light and dark modes from `360px` to desktop.
2. **Database Foundation:** Add Sequelize migrations for all core/master and immutable `*Audit` tables, plus idempotent seeds for baseline **Currencies** (including USD at `1.000000`) and **Departments**.
3. **Automatic Sequelize Hook Auditing:** Implement a shared `registerAuditHooks(model, auditModel)` helper registered across all 9 core/master models that executes inside the caller's Sequelize managed transaction (`options.transaction`), reads the authenticated actor from `requestContext` (`getUserId() ?? null`), and records immutable `CREATE`, `UPDATE`, and `DELETE` snapshots (`oldValues` → `newValues`) in each entity's `*Audit` table.
4. **Masters API & In-Use Protection:** Expose authenticated CRUD endpoints for **Org Levels**, **Job Groups**, and **Locations** (with currency and pay multiplier), plus read endpoints for **Currencies** and **Departments** (and optional fixed exchange-rate update on **Currency**), enforcing **in-use deletion protection** (`409 Conflict`) whenever a master is referenced by active pay bands or employees.
5. **Compensation Masters UI:** Build the **Pay bands & compensation masters** workspace with tabbed views for **Org Levels**, **Job Groups**, and **Locations**, create/edit forms with client- and server-side validation, and confirm-before-delete dialogs that clearly surface in-use blocks.

---

## User Stories

1. As an HR Manager, I want a persistent top navigation bar across all protected pages, so that I can move between Dashboard, Employees, Pay bands, and Audit trail in one click.
2. As an HR Manager, I want a prominent **Add employee** button in the top navigation bar, so that I can jump directly to adding a new employee from anywhere in the workspace.
3. As an HR Manager, I want to see my signed-in name and role in the header along with a sign-out button, so that I know which account is active and can end my session securely.
4. As an HR Manager, I want to toggle between light and dark themes from the protected header, so that the workspace remains comfortable in any lighting environment.
5. As an HR Manager, I want the navigation shell to adapt cleanly on mobile (`360px+`) and desktop (`1280px+`) viewports, so that I can review compensation data on any screen size.
6. As an HR Manager, I want to view all **Org Levels** ordered by `rankOrder`, so that I can see the full career hierarchy from entry to executive levels at a glance.
7. As an HR Manager, I want to create a new **Org Level** with a unique code, name, and rank order, so that I can define our organization's job leveling structure.
8. As an HR Manager, I want to edit an existing **Org Level**'s code, name, or rank order, so that I can keep level definitions accurate as the organization evolves.
9. As an HR Manager, I want the system to reject duplicate **Org Level** codes with a clear error message, so that level identifiers remain unambiguous.
10. As an HR Manager, I want to delete an unused **Org Level** after confirming in a dialog, so that I do not remove master records accidentally.
11. As an HR Manager, I want the system to block deleting an **Org Level** that is referenced by an active pay band or employee, so that existing compensation records are never orphaned.
12. As an HR Manager, I want to view all **Job Groups** with their code, name, and description, so that I can review the functional role buckets used for pay bands.
13. As an HR Manager, I want to create a new **Job Group** with a unique code, unique name, and optional description, so that roles can be grouped for market benchmarking.
14. As an HR Manager, I want to edit an existing **Job Group**, so that I can refine group names, codes, or descriptions.
15. As an HR Manager, I want the system to reject duplicate **Job Group** codes or names with a clear conflict error, so that role buckets stay distinct.
16. As an HR Manager, I want to delete an unused **Job Group** with a confirmation prompt, while being blocked if it is in use by any pay band or employee, so that pay framework integrity is preserved.
17. As an HR Manager, I want to view all **Locations** showing country, pay multiplier, and assigned currency (code, symbol, and USD exchange rate), so that I can verify regional pay scaling.
18. As an HR Manager, I want to create a new **Location** with a unique country name, positive pay multiplier, and valid currency code, so that new regional offices can be onboarded into the pay framework.
19. As an HR Manager, I want to edit an existing **Location**'s country, pay multiplier, or currency, so that regional adjustments are reflected accurately.
20. As an HR Manager, I want the system to reject non-positive pay multipliers, unknown currency codes, or duplicate country names, so that localized pay calculations never receive invalid inputs.
21. As an HR Manager, I want to delete an unused **Location** after confirmation, while being blocked if any employee is assigned to that location, so that employee location data remains valid.
22. As an HR Manager, I want baseline **Currencies** (including USD at `1.000000`) and **Departments** to be available out of the box, so that I can immediately configure locations and prepare for employee onboarding.
23. As an HR Manager, I want every create, update, and delete action on **Org Levels**, **Job Groups**, and **Locations** to automatically record an immutable audit entry with my user ID, timestamp, and `oldValues` → `newValues`, so that every framework change is traceable.
24. As an HR Manager, I want to search and switch between **Org Levels**, **Job Groups**, and **Locations** tabs with URL-synced state, so that I can bookmark or share a specific master directory view.

---

## Implementation Decisions

### Adherence to Existing Standards & Rules
All backend and frontend implementation must strictly follow the repository's established rules and design system:
- **Backend Engineering & Production Standards** (`backend-standards.md`):
  - Strict layer separation: `routes/` → `validators/` → `controllers/` → `services/` → `repositories/` → `models/`. Controllers remain thin (parse validated input, invoke one service method, return `apiResponse`); services own business logic and Sequelize managed transactions; repositories encapsulate all Sequelize queries and eager-loading.
  - Typed `AppError` subclasses for operational errors (`400` validation, `401` auth, `404` not found, `409` conflict), wrapped with `asyncHandler` and handled centrally by the error middleware.
  - Joi validation at the edge for all `params`, `query`, and `body` inputs with unknown fields rejected.
  - Structured Winston logging correlated with `requestId` from `requestContext`; no `console.log` and no `any`.
- **Next.js & React Frontend Standards** (`nextjs-react-standards.md`):
  - Default to Server Components; isolate `'use client'` to interactive leaf components.
  - Isolate all HTTP calls, DTO types, and Zod schemas inside `services/` using the shared API client (which handles `credentials: 'include'` and single-flight `401` token refresh). Never call `fetch` directly inside components.
  - Use `react-hook-form` with `@hookform/resolvers/zod` and `shadcn/ui` `Form` primitives for all master forms.
  - Sync shareable tab/search state with URL `searchParams`; never use `useEffect` for initial data fetching or state derivation; keep components and services under 250 lines with zero `any`.
- **UI Design Standards** (`design-rules.md`) & **ACME Pay — Soft Bento Design System**:
  - Use CSS variables and semantic tokens only; no raw hex/rgb/px values or Tailwind arbitrary visual values.
  - Full light and dark theme parity, `Plus Jakarta Sans` typography, sentence case copy with verb-first action labels, `tabular-nums` for rank orders, multipliers, and exchange rates, visible `2px solid var(--purple)` focus rings, and at most one nested surface level inside cards.

### Database Migrations & Baseline Seeds (`acm-be`)
- **Migrations:** Create ordered Sequelize CLI migrations covering all 9 core/master tables (`hrEmployees`, `currencies`, `departments`, `orgLevels`, `jobGroups`, `locations`, `orgLevelPayBands`, `employees`, `employeeSalaryDetails`) and all 9 corresponding `*Audit` tables (`hrEmployeesAudit`, `currenciesAudit`, `departmentsAudit`, `orgLevelsAudit`, `jobGroupsAudit`, `locationsAudit`, `orgLevelPayBandsAudit`, `employeesAudit`, `employeeSalaryDetailsAudit`). Migrations must enforce primary keys, foreign keys, `NOT NULL` constraints, and paranoid `deletedAt` columns matching the existing Sequelize models. Use **partial unique indexes (`WHERE "deletedAt" IS NULL`)** for soft-deletable master unique columns (`orgLevels.code`, `jobGroups.code`, `jobGroups.name`, `locations.country`, `departments.code`, `departments.name`) and align the corresponding Sequelize models so soft-deleted codes, names, and countries can be reused.
- **Seeds:** Provide an idempotent seed script for baseline **Currencies** (USD `1.000000` plus major operating currencies such as GBP, EUR, INR, CAD, AUD, SGD) and baseline **Departments** (e.g., Engineering, Product, Design, Sales, Marketing, People Operations, Finance) so a fresh environment is immediately usable.

### Automatic Transactional Audit Hooks (`acm-be`)
- Build a shared `registerAuditHooks(model, auditModel)` helper and register it across all 9 core/master models (`HrEmployee`, `Currency`, `Department`, `OrgLevel`, `JobGroup`, `Location`, `OrgLevelPayBand`, `Employee`, `EmployeeSalaryDetail`).
- Attach `afterCreate`, `afterUpdate`, and `afterDestroy` Sequelize hooks that execute inside the caller's `options.transaction` so domain writes and audit rows commit or roll back atomically. Services must wrap writes in Sequelize managed transactions and pass `{ transaction }` through repositories.
- Repositories must use instance methods (`create`, `save`/`update`, `destroy`) — or pass `individualHooks: true` if bulk operations are ever used — with support for an optional `auditAction` override (e.g., `'IMPORT'` for Slice 5) in Sequelize hook options.
- Automatically resolve `changedBy` from `requestContext` (`getUserId() ?? null`), allowing non-HTTP/test calls to work cleanly while authenticated HTTP requests always populate the acting HR Manager ID via `requireAuth`.
- Strip non-domain noise or serialize plain attribute snapshots consistently for `oldValues` and `newValues` (`CREATE`/`IMPORT`: `oldValues = null`, `newValues = created`; `UPDATE`: `oldValues = before`, `newValues = after`; `DELETE`: `oldValues = before`, `newValues = null`).
- Expose zero update or delete capabilities on `*Audit` models.

### Backend API Contracts (`acm-be`)
All endpoints below are mounted under `/api/v1`, require `requireAuth` (returning `401` when unauthenticated), and return the standard `sendSuccess` / `AppError` JSON envelope:
- **Org Levels (`/api/v1/org-levels`):**
  - `GET /`: returns active org levels ordered by `rankOrder ASC, code ASC` (supports optional `search` query). Duplicate `rankOrder` values are allowed (supporting dual-track levels such as `IC4` and `M4`).
  - `GET /:id`: returns single org level by UUID (`404` if missing).
  - `POST /`: validates `{ code, name, rankOrder }` (`code` trimmed uppercase 1–20 chars, `name` trimmed 1–100 chars, `rankOrder` positive integer). Rejects duplicate `code` among non-deleted records with `409 Conflict` (`ORG_LEVEL_CONFLICT`). Creates record and triggers `OrgLevelAudit` (`CREATE`).
  - `PATCH /:id`: validates partial update `{ code?, name?, rankOrder? }` (at least one field). Checks uniqueness on `code` change (`409`). Updates record and triggers `OrgLevelAudit` (`UPDATE`).
  - `DELETE /:id`: checks in-use references in `OrgLevelPayBand` (non-deleted) and `Employee` (any non-deleted employee, both `ACTIVE` and `LEFT`). If referenced, throws `409 Conflict` (`ORG_LEVEL_IN_USE`) with a clear user-facing message. Otherwise soft-deletes and triggers `OrgLevelAudit` (`DELETE`).
- **Job Groups (`/api/v1/job-groups`):**
  - `GET /`: returns active job groups ordered by `code ASC` (supports optional `search` query).
  - `GET /:id`: returns single job group by UUID (`404` if missing).
  - `POST /`: validates `{ code, name, description? }` (`code` trimmed uppercase 1–30 chars, `name` trimmed 1–120 chars, `description` optional nullable string). Rejects duplicate `code` or `name` among non-deleted records with `409 Conflict` (`JOB_GROUP_CONFLICT`). Creates record and triggers `JobGroupAudit` (`CREATE`).
  - `PATCH /:id`: validates partial update `{ code?, name?, description? }`. Checks uniqueness (`409`). Updates record and triggers `JobGroupAudit` (`UPDATE`).
  - `DELETE /:id`: checks in-use references in `OrgLevelPayBand` (non-deleted) and `Employee` (any non-deleted employee, both `ACTIVE` and `LEFT`). If referenced, throws `409 Conflict` (`JOB_GROUP_IN_USE`). Otherwise soft-deletes and triggers `JobGroupAudit` (`DELETE`).
- **Locations (`/api/v1/locations`):**
  - `GET /`: returns active locations ordered by `country ASC` (supports optional `search` query filtering by `country` or `currencyCode`) with eager-loaded `currency` (`code`, `name`, `symbol`, `usdExchangeRate`).
  - `GET /:id`: returns single location with `currency` (`404` if missing).
  - `POST /`: validates `{ country, payMultiplier, currencyCode }` (`country` trimmed 1–100 chars, `payMultiplier` finite number > 0 up to 4 decimal places, `currencyCode` 3-letter uppercase ISO code). Verifies `currencyCode` exists in `Currency` (`400` or `404` if invalid) and `country` is unique among non-deleted records (`409 Conflict`, `LOCATION_CONFLICT`). Creates record and triggers `LocationAudit` (`CREATE`).
  - `PATCH /:id`: validates partial update `{ country?, payMultiplier?, currencyCode? }`. Re-validates uniqueness and currency existence. Updates record and triggers `LocationAudit` (`UPDATE`).
  - `DELETE /:id`: checks in-use references in `Employee` (any non-deleted employee, both `ACTIVE` and `LEFT`). If referenced, throws `409 Conflict` (`LOCATION_IN_USE`). Otherwise soft-deletes and triggers `LocationAudit` (`DELETE`).
- **Currencies & Departments:**
  - `GET /api/v1/currencies`: returns active currencies ordered by `code ASC`.
  - `PATCH /api/v1/currencies/:code`: backend-only fixed-rate update in Slice 1 (`usdExchangeRate > 0`, `name`, `symbol`) triggering `CurrencyAudit` (`UPDATE`), keeping USD locked to `1.000000` (no Currency edit UI in Slice 1).
  - `GET /api/v1/departments`: returns active departments ordered by `name ASC`.

### Frontend Protected Shell & Masters Workspace (`acm-fe`)
- **Protected App Shell:**
  - Enhance the protected layout (wrapped by `AuthGuard`) with a shared **AppHeader** component rendered above page content across all authenticated routes (`/dashboard`, `/employees`, `/pay-bands`, `/audit-trail`).
  - Header includes: ACME Pay brand link to `/dashboard`, primary nav pills (**Dashboard**, **Employees**, **Pay bands**, **Audit trail**) with `aria-current="page"` and `--yellow` active styling, quick-find employee search input (navigates to `/employees?search=...` on submit), `ThemeToggle`, **Add employee** primary CTA button (`/employees?action=add`), signed-in HR Manager initials/name badge, and Sign-out button calling `authService.logout()`.
  - Include minimal "Coming soon" placeholder pages for `/employees` (handling `?search=` and `?action=add` gracefully) and `/audit-trail` so every `AppHeader` link and CTA works without 404s during Slice 1.
- **Pay Bands & Compensation Masters Page (`/pay-bands`):**
  - Renders summary bento cards for **Org Levels**, **Job Groups**, and **Locations** showing live counts.
  - Renders a tabbed workspace synced to URL query parameters `?tab=org-levels | job-groups | locations` (defaulting to `org-levels`) and `?search=...`, fetching/refetching from the backend `?search=` endpoints per tab with a clean `DataTable` listing.
  - Provides **Add** and **Edit** forms following the referenced UI mockups (`pay_bands_compensation_framework` and `add_pay_band_masters`) using `react-hook-form` + `zod` + `shadcn/ui` `Form`, displaying field-level validation and server `role="alert"` error messages.
  - Provides a **Confirm Delete** dialog naming the target record; when the backend returns `409 Conflict` (in-use protection), keeps the dialog or alert open with the clear domain explanation so the HR Manager understands why deletion was blocked.

---

## Testing Decisions

Tests must verify **external behavior through high-level seams** rather than internal implementation details, following `testing-strategy` (`SKILL.md`):

1. **Backend HTTP API Seam (`acm-be` — Vitest + Supertest):**
   - **Prior art:** `auth.routes.test.ts` (testing against `createApp()` with Supertest and mocked repositories/DB health, plus unit tests for validators/services).
   - **Scope:**
     - Unauthenticated requests (`401`) vs. authenticated requests with `requireAuth` setting `requestContext`.
     - Joi edge validation (`400`) for missing/invalid fields, negative/zero `payMultiplier`, invalid `currencyCode`, and unknown body fields.
     - Full CRUD happy paths for `org-levels`, `job-groups`, and `locations`, plus `GET` for `currencies` and `departments`.
     - Duplicate conflict handling (`409`) on create and update.
     - In-use deletion protection (`409`) when a master is referenced by an active pay band or employee.
     - Audit-hook verification: every `CREATE`, `UPDATE`, and `DELETE` triggers the Sequelize audit hook inside the same managed transaction with the expected `action`, `entityId`, `changedBy`, `oldValues`, and `newValues`.
2. **Frontend Component & Page Seam (`acm-fe` — Vitest + React Testing Library):**
   - **Prior art:** `sign-in-form.test.tsx` and `dashboard-content.test.tsx` using accessible queries (`getByRole`, `getByLabelText`, `getByText`) and `@testing-library/user-event`, mocking only the `services/` boundary.
   - **Scope:**
     - Protected shell header renders all navigation links, active route indicator, HR Manager identity, theme toggle, and sign-out action.
     - Compensation Masters workspace switches tabs (`Org Levels`, `Job Groups`, `Locations`), filters rows by search, submits create/edit forms with Zod validation, and displays API errors (`role="alert"`).
     - Delete confirmation dialog requires explicit confirmation and surfaces `409` in-use error messages without crashing.
3. **End-to-End Seam (`acm-fe` — Playwright):**
   - **Prior art:** `acm-fe/e2e/auth.spec.ts`.
   - **Scope:** Authenticated HR Manager navigates via the top app shell to `/pay-bands`, creates, edits, and deletes a test master record (and verifies confirmation dialog behavior).

---

## Out of Scope

- **Pay Scales (`OrgLevelPayBand`) CRUD & local range preview math:** Covered in Slice 2 (`Pay Scales & Local Range Preview`).
- **Single Employee Add / View / Edit / Mark as Left & 10,000-row Directory:** Covered in Slices 3 and 4.
- **Bulk Excel Import & Export:** Covered in Slice 5.
- **Audit Trail Search UI & Record Timeline Inspector:** Covered in Slice 6 (Slice 1 only writes the immutable audit rows; viewing them comes in Slice 6).
- **Compensation Dashboard KPIs, Charts & Drill-Downs:** Covered in Slice 7 (the `/dashboard` route retains its shell + placeholder until Slice 7).
- **Department & Currency Edit UI:** Only baseline seeding, `GET /api/v1/departments`, `GET /api/v1/currencies`, and backend-only `PATCH /api/v1/currencies/:code` are in scope for Slice 1.

---

## Further Notes

- Note the distinction in `VERTICAL_SLICES.md` vs. the HTML design mockups: the static design mockup (`pay_bands_compensation_framework/code.html`) shows a simplified 2-factor mental model (*Job group × Location multiplier*), whereas the actual PostgreSQL/Sequelize schema (`OrgLevelPayBand`) keys pay bands by `(orgLevelId, jobGroupId)` and localizes via `Location.payMultiplier` and `Currency.usdExchangeRate`. Slice 1 manages **Org Levels**, **Job Groups**, and **Locations** independently against the real Sequelize models, setting up Slice 2 to add the `OrgLevelPayBand` matrix.
- Placeholder routes for `/employees` and `/audit-trail` (or graceful "Coming soon" shell pages) can be linked from the header if not yet built so clicking any top-nav link inside the protected shell never produces a broken 404 during Slice 1 verification.
