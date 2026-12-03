---
trigger: model_decision
description: Apply only for backend tasks involving Express routes, controllers, services, repositories, Sequelize models/migrations, validators, or error handling in acm-be.
---

# Backend Engineering & Production Standards

## 1. Architecture & Layering
- **Strict layer flow:** `routes/` → `validators/` → `controllers/` → `services/` → `repositories/` → `models/`. Never skip layers (e.g., controllers calling repositories/models directly, or routes containing business logic).
- **Thin controllers:** Parse validated request data (`params`, `query`, `body`), call a single service method, and return a standardized response via `apiResponse`. Zero business rules or DB logic in controllers.
- **Services own business logic:** Orchestrate domain rules, transactions, and cross-repository calls in `services/`. Keep services transport-agnostic (never pass `req` or `res` into services).
- **Repositories own persistence:** Encapsulate all Sequelize queries, scopes, and eager-loading in `repositories/`. Never scatter raw ORM queries in services or controllers.

## 2. Error Handling & Responses
- **Typed operational errors:** Throw domain-specific `AppError` subclasses (`src/errors/`) with explicit HTTP status codes, machine-readable error codes, and safe user-facing messages.
- **Centralized handling:** Wrap async route handlers with `asyncHandler` (`src/utils/asyncHandler.ts`) and let errors flow to `error.middleware.ts`. Never swallow errors in empty `catch` blocks or send ad-hoc error JSON from controllers.
- **No internal leaks:** In production, never expose stack traces, SQL errors, or internal file paths in API responses. Map unexpected/programmer errors to a generic `500` response while logging the full context internally.
- **Consistent envelope:** Use `apiResponse` (`src/utils/apiResponse.ts`) for all success responses so clients receive a predictable contract.

## 3. Input Validation & Configuration
- **Validate at the edge:** Every route accepting input must validate `body`, `params`, and `query` using Joi schemas (`src/validators/`) before reaching the controller. Reject unknown/unexpected fields (`stripUnknown` or `allowUnknown: false` as appropriate).
- **Fail-fast config:** Validate all required environment variables at startup in `src/config/env.ts`. Never read `process.env` directly inside services, repositories, or controllers.

## 4. Database, Transactions & Migrations
- **Migrations only:** All schema changes must go through `src/db/migrations/` (`sequelize-cli`). Never use `sequelize.sync({ alter: true })` or `{ force: true }` in production.
- **Explicit transactions:** Wrap multi-step writes or read-modify-write operations in a Sequelize managed transaction so partial failures roll back cleanly.
- **Bounded queries & N+1:** Always paginate list endpoints (`limit`/`offset` or cursor) with a sensible max cap. Use explicit `attributes` and `include` to avoid over-fetching and N+1 queries.
- **Idempotency & constraints:** Enforce uniqueness, foreign keys, and `NOT NULL` at the database level—not just in application code.

## 5. Security & Production Hardening
- **Middleware baseline:** Keep `helmet`, strict `cors` origin configuration, and request body size limits enabled.
- **No SQL/injection:** Always use parameterized Sequelize queries or bind parameters; never interpolate user input into raw SQL strings.
- **Sanitize logs:** Never log passwords, tokens, API keys, or sensitive PII (e.g., salary/bank details) in Winston logs.

## 6. Observability & Reliability
- **Structured logging:** Use the shared Winston `logger` (`src/utils/logger.ts`)—never `console.log` or `console.error`. Include `requestId` from `requestContext` (`src/utils/requestContext.ts`) on all logs for request correlation.
- **Graceful shutdown:** Handle `SIGTERM` and `SIGINT` to stop accepting new connections, drain in-flight requests, and close DB pools cleanly.
- **Health checks:** Keep health/readiness endpoints lightweight and decoupled from heavy business queries.

## 7. TypeScript & Verification
- **Strict typing:** No `any`; define explicit request/response DTOs and domain interfaces in `src/types/`.
- **Verify before finishing:** Run `npm run typecheck` (in `acm-be/`) after backend changes and ensure it passes with zero errors.
