# 01 — Protected App Shell & Placeholder Routes

**What to build:** Upgrade the authenticated workspace layout with a persistent top navigation header across all protected routes (`/dashboard`, `/pay-bands`, `/employees`, `/audit-trail`), along with minimal placeholder pages for `/pay-bands`, `/employees`, and `/audit-trail` so every navigation link and header CTA works without 404s.

**Blocked by:** None — can start immediately

**Status:** ready-for-agent

- [ ] Authenticated pages share a persistent top navigation header with the ACME Pay brand link to `/dashboard`, primary nav pills (**Dashboard**, **Employees**, **Pay bands**, **Audit trail**) with `aria-current="page"` on the active route, a quick employee search input (navigating to `/employees?search=...` on submit), an **Add employee** primary CTA (`/employees?action=add`), theme toggle, signed-in HR Manager name/initials, and a sign-out button.
- [ ] The navigation shell adapts cleanly across mobile (`360px+`) and desktop (`1280px+`) viewports in both light and dark modes using semantic design tokens and visible focus rings.
- [ ] Clicking **Pay bands**, **Employees**, **Audit trail**, or **Add employee** renders a valid protected page (minimal placeholder for `/employees` handling `?search=` and `?action=add`, `/audit-trail`, and `/pay-bands`) instead of a 404.
- [ ] Frontend component tests verify navigation links, active route indicator, HR Manager identity display, theme toggle, quick search submission, and sign-out action.
