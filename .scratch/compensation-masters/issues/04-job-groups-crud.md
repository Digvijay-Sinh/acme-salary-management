# 04 — Job Groups End-to-End CRUD

**What to build:** Deliver full end-to-end **Job Groups** management across the backend API and the **Job Groups** tab in the `/pay-bands` workspace, including duplicate conflict detection, in-use deletion protection, and transactional audit logging.

**Blocked by:** 03 — Org Levels End-to-End CRUD & Pay Bands Tabbed Workspace

**Status:** ready-for-agent

- [ ] Authenticated `/api/v1/job-groups` endpoints (`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`) require `requireAuth`, validate `{ code, name, description? }` with Joi (rejecting unknown fields), order list results by `code ASC` with optional `search`, reject duplicate active `code` or `name` with `409 Conflict`, block deletion with `409 Conflict` when referenced by any non-deleted `OrgLevelPayBand` or `Employee` (`ACTIVE` or `LEFT`), and record `JobGroupAudit` rows transactionally.
- [ ] The **Job Groups** tab on `/pay-bands` updates the summary bento card count, lists job groups in a `DataTable` with URL-synced `?search=`, provides Add/Edit forms (`react-hook-form` + `zod`) with field and server `role="alert"` errors, and provides a confirm-before-delete dialog that clearly surfaces `409` in-use blocks.
- [ ] Backend Supertest API tests and frontend React Testing Library tests verify auth, validation, CRUD happy paths, duplicate `409` conflicts on `code` and `name`, in-use deletion blocks, audit logging, and UI interactions.
