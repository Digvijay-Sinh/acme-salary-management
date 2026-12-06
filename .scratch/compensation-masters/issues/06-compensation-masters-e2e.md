# 06 — Compensation Masters E2E Verification

**What to build:** Add an end-to-end Playwright test suite verifying an authenticated HR Manager navigating through the protected app shell to `/pay-bands` and managing **Org Levels**, **Job Groups**, and **Locations**.

**Blocked by:** 04 — Job Groups End-to-End CRUD, 05 — Currencies & Departments API + Locations End-to-End CRUD

**Status:** ready-for-agent

- [ ] Playwright E2E tests sign in as an HR Manager, navigate via the persistent top app shell to `/pay-bands`, and switch across **Org Levels**, **Job Groups**, and **Locations** tabs with URL-synced state.
- [ ] Tests verify creating, editing, and deleting a test master record (including the confirm-before-delete dialog behavior) end-to-end against the running application.
- [ ] All Playwright specs pass cleanly without relying on brittle selectors or skipped assertions.
