# Intentional AI Development Workflow & Prompts

This document captures how AI coding tools were used **intentionally and systematically** to design, specify, build, review, and optimize **ACME Salary Management (`ACME Pay`)**—without sacrificing engineering rigor, correctness, or code readability.

> **Prompt Log:** **290 chronological prompts** across **55 sessions** (`2026-12-02 07:01 IST` → `2026-12-16 06:56 IST`, prior to `07:00 IST`, with sensitive prompts omitted) are preserved in [`docs/PROMPT_HISTORY.md`](./PROMPT_HISTORY.md).

---

## 1. End-to-End AI Workflow

Rather than ad-hoc prompting directly into code, development followed a structured six-stage pipeline:

```text
1. Product Framing        -> Employee Salary Management – Requirements.md
        │
2. Design System & UI     -> acm-design/acme_pay_design_system.md + DESIGN.md + Stitch HTML screens
        │
3. Vertical Slicing       -> VERTICAL_SLICES.md
        │
4. Spec & Ticket Design   -> /grill-me -> /to-spec (.scratch/*/spec.md) -> /to-tickets (.scratch/*/issues/*.md)
        │
5. Guarded TDD Build      -> AGENTS.md + .agents/rules/* + /tdd + /implement (with parallel subagents)
        │
6. Review & Perf Triage   -> /code-review (Spec + Standards) + live queryTiming -> targeted SQL/crypto fixes
```

### Guardrails Encoded in Repository Instructions

AI agents were constrained by explicit project rules committed in the repo:

- **[`AGENTS.md`](../AGENTS.md)** & **[`docs/agents/`](./agents/)**: Defines the local `.scratch/` issue-tracker convention, triage labels, and domain doc structure.
- **[`.agents/rules/backend-standards.md`](../.agents/rules/backend-standards.md)**: Enforces strict `routes -> validators -> controllers -> services -> repositories -> models` layering, Joi edge validation, `AppError` subclasses, managed transactions, Winston logging with `requestId`, and zero `any`.
- **[`.agents/rules/nextjs-react-standards.md`](../.agents/rules/nextjs-react-standards.md)**: Enforces Server Components by default, leaf-only `'use client'`, isolated `services/` fetchers, `react-hook-form` + Zod validation, URL `searchParams` state, and a **250-line max file limit**.
- **[`.agents/rules/design-rules.md`](../.agents/rules/design-rules.md)**: Enforces Soft Bento token variables from `DESIGN.md` / `acm-design/acme_pay_design_system.md`, light/dark parity, tabular numerals, sentence case, and zero raw hex or arbitrary Tailwind values.
- **[`.agents/skills/testing-strategy/SKILL.md`](../.agents/skills/testing-strategy/SKILL.md)**: Defines the Red-Green-Refactor TDD pyramid across Vitest unit tests, Supertest API tests, React Testing Library component tests, and Playwright E2E specs.

---

## 2. Stage-by-Stage Artifacts & Prompts Used

### Stage 1 — Product Framing & Explicit Non-Goals

- **Artifact**: [`Employee Salary Management – Requirements.md`](../Employee%20Salary%20Management%20–%20Requirements.md)
- **Prompt Pattern**:
  > *"Before writing any code, analyze the HR Manager persona managing 10,000 multi-country employees in spreadsheets. Produce a crisp one-page requirements document covering goal, success metric (<30s to find & update any employee, atomic bulk upload, full traceability), 5 core screens, assumptions, and explicit out-of-scope items with reasoning (no SSO, payroll/tax, live FX, raise cycles, or paid benchmarks)."*

### Stage 2 — Visual Design System & Screen Prototypes (Google Stitch + `DESIGN.md`)

- **Artifacts**: [`DESIGN.md`](../DESIGN.md), [`acm-design/acme_pay_design_system.md`](../acm-design/acme_pay_design_system.md), and 8 screen prototypes under `acm-design/*/code.html` (`enterprise_saas_landing_page`, `hr_manager_sign_in`, `compensation_dashboard`, `employees`, `add_employee`, `pay_bands_compensation_framework`, `add_pay_band_masters`, `audit_trail`).
- **Prompt Pattern**:
  > *"Design a Soft Bento internal compensation workspace for ACME's HR Manager in both light and dark modes using Plus Jakarta Sans, tabular numbers, calm neutral card elevation, green for within-band, purple for primary data, and one orange accent for hero metrics/alerts. Keep copy plain, direct, and jargon-free."*

### Stage 3 — Vertical Slicing & Feature Specifications (`/grill-me` → `/to-spec`)

- **Artifacts**: [`VERTICAL_SLICES.md`](../VERTICAL_SLICES.md) and 8 feature specs under `.scratch/*/spec.md`:
  - `hr-auth`, `compensation-masters`, `pay-scales`, `single-employee-lifecycle`, `employee-directory-at-scale`, `bulk-excel-import-export`, `audit-trail-inspector`, `compensation-dashboard`.
- **Prompt Pattern (`/grill-me` alignment before coding)**:
  > *"Interview me thoroughly on every ambiguity before creating a spec: What happens when a location's currency differs from salary currency? Should pay bands evaluate base pay or total pay? Should bulk Excel import reject the entire file on 1 bad row or partially succeed? What happens to salary history when an employee is marked as Left? Record all resolved edge cases in `.scratch/<feature>/spec.md`."*

### Stage 4 — Context-Sized Tickets & Parallel Subagents (`/to-tickets`)

- Large slices (`compensation-masters`, `compensation-dashboard`) were split into independent vertical-slice issue files under `.scratch/*/issues/01..06-*.md`.
- Each ticket defined exact API contracts, DB migration/index needs, frontend components, and acceptance tests so parallel implementer subagents could work on isolated slices cleanly without merge conflicts or context rot.

### Stage 5 — Test-Driven Implementation (`/tdd` + `/implement`)

- **Prompt Pattern**:
  > *"Implement ticket `.scratch/<feature>/issues/<NN>.md` following `.agents/rules/backend-standards.md`, `.agents/rules/nextjs-react-standards.md`, and `.agents/skills/testing-strategy/SKILL.md`. Write failing Vitest/Supertest/RTL tests first (Red), implement minimal layered code (Green), refactor while keeping files under 250 lines, and verify `npm test`, `npm run typecheck`, and `npm run lint` pass with zero errors."*

### Stage 6 — Dual-Axis Code Review & Evidence-Based Performance Diagnosis

- **Dual-Axis Review (`/code-review`)**: After each slice, two parallel review subagents checked the diff independently against:
  1. **Standards Axis** (strict layering, Joi/Zod validation, no `any`, Soft Bento CSS tokens, no N+1 queries).
  2. **Spec Axis** (every acceptance criterion in `.scratch/*/spec.md` verified end-to-end).
- **Performance Diagnosis & Optimization**:
  - Measured live latency against Render's free tier (`.scratch/performance-optimization/proposals.md`) before changing code.
  - Added request-scoped BE vs DB query timing instrumentation (`acm-be/src/utils/queryTiming.ts`).
  - Targeted the top 3 measured bottlenecks (`crypto.scrypt` auth, single-pass `MATERIALIZED` CTE dashboard query, paginate-first employee directory) and verified each improvement via tests and live benchmarks (see [`docs/PERFORMANCE.md`](./PERFORMANCE.md)).

---

## 3. Verification & Quality Safeguards Against AI Mistakes

Every AI-generated change was gated by deterministic local and CI checks (`.github/workflows/ci-cd.yml`):

1. **No untested logic**: 42 backend test files (221 tests) + 29 frontend test files (131 tests) + 8 Playwright E2E specs.
2. **Strict schema & static checks**: TypeScript (`tsc --noEmit`) across BE and FE, ESLint (`npm run lint`), Joi validation on all API inputs, and Zod validation on all forms.
3. **Human-verified visual & live checks**: Playwright browser flows and screenshots (`acm-fe/e2e/`, `.scratch/pay-scales/`) plus direct verification against the seeded 10,000-employee production database.
