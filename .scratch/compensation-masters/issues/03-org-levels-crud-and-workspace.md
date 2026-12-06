# 03 — Org Levels End-to-End CRUD & Pay Bands Tabbed Workspace

**What to build:** Deliver the **Pay bands & compensation masters** workspace (`/pay-bands`) with summary bento cards and URL-synced tabs, together with full end-to-end **Org Levels** management (API, validation, in-use deletion protection, transactional audit logging, and UI).

**Blocked by:** 01 — Protected App Shell & Placeholder Routes, 02 — Database Migrations, Baseline Seeds & Transactional Audit Hooks

**Status:** ready-for-agent

- [ ] Authenticated `/api/v1/org-levels` endpoints (`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`) require `requireAuth` (`401` when unauthenticated), validate inputs with Joi (rejecting unknown fields and invalid values with `400`), order list results by `rankOrder ASC, code ASC` (supporting duplicate `rankOrder` and optional `search`), reject duplicate active `code` with `409 Conflict`, block deletion with `409 Conflict` when referenced by any non-deleted `OrgLevelPayBand` or `Employee` (`ACTIVE` or `LEFT`), and record `OrgLevelAudit` rows transactionally.
- [ ] `/pay-bands` renders live-count summary bento cards for **Org Levels**, **Job Groups**, and **Locations** and a tabbed workspace synced to `?tab=org-levels|job-groups|locations` (defaulting to `org-levels`) and `?search=`.
- [ ] The **Org Levels** tab displays a searchable `DataTable`, **Add** and **Edit** forms (`react-hook-form` + `zod` + `shadcn/ui` `Form`) with field-level validation and server `role="alert"` error handling, and a confirm-before-delete dialog that keeps the dialog/alert open with a clear explanation if `409` in-use protection blocks deletion.
- [ ] Backend Supertest API tests and frontend React Testing Library tests verify auth, validation, CRUD happy paths, duplicate `409` conflicts, in-use deletion blocks, audit hook execution, tab/search URL sync, and form/dialog behavior.
