# HR-Only Authentication & Sign-In Spec

**Feature slug:** `hr-auth`  
**Status:** Drafted from `/grill-me` + FE design reference review

## 1. Overview

Allow authorized HR employees to sign in to ACME Pay and restrict all salary/compensation data and mutations to authenticated, active HR accounts. Non-HR employees (records in `employees`) cannot log in, and there is no public self-registration.

## 2. Design Reference & FE Adaptation

**Reference file:** `acm-design/hr_manager_sign_in/code.html`

The `/sign-in` screen in `acm-fe` will follow the visual layout, typography, spacing, and color tokens of `acm-design/hr_manager_sign_in/code.html`:
- **Top bar:** ACME Pay brand link (`/`), `"Audit logging active"` status pill, and `ThemeToggle` (`light`/`dark`).
- **12-column Bento split (`lg:grid-cols-12`):**
  - **Left 7 columns:** Editorial panel (*"Stop losing hours to broken salary spreadsheets."*) with `"No more salary spreadsheets"` & `"Built for global HR teams"` pills and the *Before · Excel files* vs *After · ACME Pay* comparison cards.
  - **Right 5 columns:** Focused Sign-In card (`Sign in` heading + `HR Manager` pill, Work email input, Password input with show/hide toggle, inline `role="alert"` error banner, `"Sign in to workspace"` primary submit button, and audit-trail security footer).
- **Bottom footer:** `"ACME Global Compensation · Internal Use Only"` and `"Need access? Contact People Operations"`.

### Intentional Deviations from `code.html`
1. **No Company SSO tab/panel:** SSO is explicitly out of scope in `Employee Salary Management – Requirements.md`. Omit the `Work email | Company SSO` segmented switcher and `#sso-panel`.
2. **No "Forgot password?" link:** Password reset flow is out of scope for this iteration. Omit `#reset-password`.
3. **No hardcoded input values:** Do not pre-fill email/password values in the form; use empty controlled inputs with placeholders (`name@acme.com`, `Enter your password`).
4. **No `"Keep me signed in"` toggle:** Session lifetime is fixed by the backend cookie policy (15m access token + 7d refresh token).
5. **Use `acm-fe` primitives:** Use `lucide-react` icons, `react-hook-form` + `zod`, and existing shared/UI components (`BentoCard`, `ThemeToggle`, `Button`, `Input`, `Label`, `StatusChip`) rather than raw Material Symbols CDN or inline `<script>` tags.

---

## 3. Backend Specification (`acm-be`)

### 3.1 Identity & Authorization Source
- Authenticate exclusively against the existing `HrEmployee` model (`hrEmployees` table).
- Login and token refresh must require:
  - Matching `email` (case-insensitive / trimmed lookup)
  - `isActive === true`
  - `deletedAt === null` (Sequelize `paranoid: true`)
- Regular `Employee` records (`employees` table) have no login capability.
- **Account provisioning:** Seeded via DB seed / CLI script only; no public registration endpoint.

### 3.2 Session & Token Strategy
- **Cookies:** `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production (`NODE_ENV === 'production'` or `COOKIE_SECURE=true`).
  - `accessToken`: signed JWT, `15m` expiry.
  - `refreshToken`: signed JWT, `7d` expiry (stateless).
- **Password hashing:** `bcryptjs` (or `bcrypt`) with cost factor >= 10.
- **Dependencies to add:** `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `express-rate-limit` (plus `@types/jsonwebtoken`, `@types/bcryptjs`, `@types/cookie-parser`).
- **Env config (`env.validator.ts`):**
  - `JWT_ACCESS_SECRET` (required string, min 32 chars in non-test or sensible dev fallback)
  - `JWT_REFRESH_SECRET` (required string)
  - `JWT_ACCESS_EXPIRES_IN` (default `'15m'`)
  - `JWT_REFRESH_EXPIRES_IN` (default `'7d'`)

### 3.3 Endpoints (`/api/v1/auth`)
All responses use `sendSuccess` / `AppError` envelope conventions.

1. **`POST /api/v1/auth/login`**
   - Protected by `express-rate-limit` (e.g., 10 requests per 15 minutes per IP; returns `429` on limit exceeded).
   - Validates body with Joi: `{ email: string (email, required), password: string (min 1, required) }`.
   - Looks up `HrEmployee` by normalized email. If not found, `isActive === false`, or password doesn't match `passwordHash`, throw `401 Unauthorized` with generic message `"Invalid email or password"`.
   - Updates `lastLoginAt = new Date()`.
   - Issues `accessToken` and `refreshToken` HttpOnly cookies.
   - Returns `200 OK` with sanitized user `{ id, fullName, email, lastLoginAt }`.

2. **`POST /api/v1/auth/refresh`**
   - Reads `refreshToken` from `req.cookies`.
   - Verifies JWT signature & expiry using `JWT_REFRESH_SECRET`.
   - Queries `HrEmployee` by `sub` (`id`) and confirms `isActive === true` and not soft-deleted.
   - If missing, invalid, expired, or inactive, clears auth cookies and returns `401 Unauthorized`.
   - Issues a fresh `accessToken` cookie (and optionally rotates `refreshToken` cookie).
   - Returns `200 OK` with `{ id, fullName, email }`.

3. **`POST /api/v1/auth/logout`**
   - Clears `accessToken` and `refreshToken` cookies with matching cookie options.
   - Returns `200 OK`.

4. **`GET /api/v1/auth/me`**
   - Protected by `requireAuth` middleware.
   - Returns `200 OK` with `{ id, fullName, email, isActive, lastLoginAt }`.

### 3.4 Auth Middleware & Request Context
- **`requireAuth` middleware:**
  - Reads `accessToken` from `req.cookies`.
  - Verifies JWT with `JWT_ACCESS_SECRET`.
  - Confirms `HrEmployee` exists and `isActive === true` (or caches/queries by `id`).
  - Attaches `req.user = { id, email, fullName }` (extend `src/types/express.d.ts`).
  - Updates `requestContext` (`AsyncLocalStorage`) with `userId` so audit trail hooks/factories can read `getUserId()` for `changedBy`.
- Apply `requireAuth` to all protected `/api/v1/*` routes (leaving `/health`, `/api/v1/auth/login`, `/api/v1/auth/refresh`, `/api/v1/auth/logout` public).

---

## 4. Frontend Specification (`acm-fe`)

### 4.1 API Client & Token Refresh (`src/lib/api-client.ts` / `src/services/auth.service.ts`)
- All requests to `NEXT_PUBLIC_API_URL` (default `http://localhost:4000/api/v1`) include `credentials: 'include'`.
- On a `401` response from any non-auth endpoint (or `/auth/me`):
  - Automatically call `POST /auth/refresh` once (deduplicating concurrent refresh calls via a shared in-flight promise).
  - If refresh succeeds, retry the original request once.
  - If refresh fails, propagate unauthorized state so the UI redirects to `/sign-in`.

### 4.2 Pages & Route Protection
- **`/sign-in` (`src/app/sign-in/page.tsx`):**
  - Renders the adapted `hr_manager_sign_in` UI.
  - Client-side validation with `react-hook-form` + `zod` (valid email, non-empty password).
  - Submits to `POST /api/v1/auth/login`.
  - Shows loading state on submit button (`Signing in...`) and displays API/validation errors in the `role="alert"` banner.
  - On success, navigates to `/dashboard`.
  - If already authenticated (optional `/auth/me` check), redirects to `/dashboard`.
- **Protected App Layout (`src/app/(protected)/layout.tsx` or `AuthGuard`):**
  - Client-side `AuthGuard` calls `GET /api/v1/auth/me` (which auto-attempts `/auth/refresh` on `401`).
  - While checking, renders a clean loading state.
  - If unauthenticated, redirects to `/sign-in`.
  - Provides authenticated HR user context + `logout()` action to child routes.
- **`/dashboard` (`src/app/(protected)/dashboard/page.tsx`):**
  - Minimal protected placeholder page displaying the signed-in HR user's name/email and a Sign Out button (to be expanded by the Dashboard feature).

---

## 5. Verification & Testing

- **Backend (Vitest + Supertest):**
  - Unit tests for auth service (password verification, inactive user rejection, token generation/verification).
  - Integration tests for `/api/v1/auth/login`, `/refresh`, `/logout`, `/me`, `requireAuth` middleware, and rate limiting.
- **Frontend (Vitest + React Testing Library):**
  - Sign-in form validation, error banner rendering on failed login, password visibility toggle, and redirect to `/dashboard` on success.
  - `AuthGuard` redirect to `/sign-in` when `/auth/me` fails after refresh.
  - API client single-retry behavior on `401` -> `/auth/refresh`.
