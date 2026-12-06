# 05 — Currencies & Departments API + Locations End-to-End CRUD

**What to build:** Expose read endpoints for **Currencies** and **Departments** (plus backend-only fixed-rate updates on **Currency**), and deliver full end-to-end **Locations** management across the backend API and the **Locations** tab in `/pay-bands` with currency validation, eager-loaded currency details, in-use deletion protection, and transactional audit logging.

**Blocked by:** 03 — Org Levels End-to-End CRUD & Pay Bands Tabbed Workspace

**Status:** ready-for-agent

- [ ] Authenticated `GET /api/v1/currencies` (ordered by `code ASC`), `PATCH /api/v1/currencies/:code` (backend-only fixed-rate update keeping USD locked to `1.000000` and recording `CurrencyAudit`), and `GET /api/v1/departments` (ordered by `name ASC`) are available.
- [ ] Authenticated `/api/v1/locations` endpoints (`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`) validate `{ country, payMultiplier, currencyCode }` (`payMultiplier > 0` up to 4 decimal places, valid existing `currencyCode`), eager-load `currency` (`code`, `name`, `symbol`, `usdExchangeRate`), order by `country ASC` with optional `search` across `country` or `currencyCode`, reject duplicate active `country` with `409 Conflict`, block deletion with `409 Conflict` when referenced by any non-deleted `Employee` (`ACTIVE` or `LEFT`), and record `LocationAudit` rows transactionally.
- [ ] The **Locations** tab on `/pay-bands` updates the summary bento card count, displays country, `tabular-nums` pay multiplier, and currency details in a `DataTable` with URL-synced `?search=`, provides Add/Edit forms populated with available currencies from `GET /api/v1/currencies`, and provides a confirm-before-delete dialog surfacing `409` in-use blocks.
- [ ] Backend Supertest API tests and frontend React Testing Library tests verify all currency, department, and location endpoints, validation rules, `409` conflict/in-use protection, audit logging, and UI interactions.
