---
name: testing-strategy
description: Project testing pyramid and conventions for acm-be (Vitest + Supertest) and acm-fe (Vitest + React Testing Library + Playwright). Use when writing tests, implementing features with /tdd or /implement, or reviewing test coverage.
---

# Testing Strategy — ACME Salary Management

This project follows a **production-grade testing pyramid** across both the backend (`acm-be`) and frontend (`acm-fe`), designed to keep tests **fast, deterministic, and easy to understand**.

## 1. Testing Pyramid

| Layer | Scope | Tooling | DB / Network |
| --- | --- | --- | --- |
| **Unit Tests** | Services, Joi/Zod validators, formatters, utilities, error classes | **Vitest** | Mocked (zero external I/O) |
| **API Integration Tests** | Express routes, middleware, validation, error handling | **Vitest + Supertest** | Mocked services/repos |
| **Component Tests** | React UI components, forms, state & user interactions | **Vitest + React Testing Library** | Mocked API/hooks |
| **End-to-End (E2E) Tests** | Critical user journeys across full stack | **Playwright** (`acm-fe/e2e`) | Real local/staging stack |

## 2. Backend (`acm-be`)

- **Runner**: Vitest (`vitest.config.ts`, `node` environment).
- **Conventions**:
  - Co-locate unit tests next to source files (`*.test.ts`).
  - Mock repositories/database health checks so tests run in milliseconds without requiring a live PostgreSQL instance.
  - Use **Supertest** against `createApp()` to verify HTTP status codes, response envelopes, validation middleware, and error handling.
- **Commands**:
  - `npm test` — run all tests once
  - `npm run test:watch` — watch mode during development
  - `npm run test:coverage` — generate coverage report

## 3. Frontend (`acm-fe`)

- **Runner**: Vitest (`vitest.config.ts`, `jsdom` environment, `@testing-library/jest-dom` setup).
- **Conventions**:
  - Co-locate unit & component tests next to source files (`*.test.ts`, `*.test.tsx`).
  - Test pure utilities and Zod schemas with Vitest.
  - Test interactive components with **React Testing Library** and `@testing-library/user-event` using accessible queries (`getByRole`, `getByText`, `getByLabelText`).
  - Keep **Playwright** (`npm run test:e2e`) for end-to-end browser flows.
- **Commands**:
  - `npm test` — run unit & component tests
  - `npm run test:watch` — watch mode
  - `npm run test:coverage` — generate coverage report
  - `npm run test:e2e` — run Playwright E2E suite

## When to Use Each Layer

1. **Unit Tests (Vitest)**
   - **Backend (`acm-be`)**: Test services (with mocked repositories), Joi validators, mappers, and error classes (`*.test.ts`).
   - **Frontend (`acm-fe`)**: Test pure utilities, formatters, and Zod schemas (`*.test.ts`).
2. **Integration / Component Tests**
   - **Backend (`acm-be`)**: Use **Supertest** against `createApp()` with mocked services/repos to verify routes, middleware, validation, and status codes.
   - **Frontend (`acm-fe`)**: Use **React Testing Library** + `@testing-library/user-event` to test interactive components (`*.test.tsx`).
3. **End-to-End Tests (Playwright)**
   - **Frontend (`acm-fe/e2e`)**: Cover critical full-stack HR Manager user journeys against the running app.

## Combining with `/tdd` or `/implement`

- **With `/tdd`**:
  1. Write a failing **unit** (or **Supertest/RTL**) test first (`Red`).
  2. Implement the minimal code in `acm-be` or `acm-fe` to pass (`Green`).
  3. Refactor while keeping `npm test` green (`Refactor`).
  4. Add/update a Playwright E2E test only if the change introduces a new critical user journey.
- **With `/implement`**:
  - Every new backend endpoint or service must include unit + Supertest tests.
  - Every new frontend utility or interactive component must include Vitest + RTL tests.
  - Run `npm test` in the affected package (`acm-be` / `acm-fe`) before finishing.
