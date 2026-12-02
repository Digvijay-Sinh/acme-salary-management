---
trigger: model_decision
description: Apply only for frontend tasks involving Next.js App Router routes, React components, forms, client state, or frontend services.
---

# Next.js & React Frontend Standards

## 1. Boundaries
- **Frontend-only:** No DB queries, ORM code, or backend business rules in Next.js. All persistence lives in the separate backend API.
- **Secrets:** Never import server-only tokens/env vars into `'use client'` files or prefix internal secrets with `NEXT_PUBLIC_`.

## 2. Server vs. Client Components
- **Default to Server Components:** Omit `'use client'` unless the component uses React hooks (`useState`, `useReducer`, `useEffect`), event handlers (`onClick`, `onChange`), or browser APIs (`window`, `localStorage`).
- **Leaf-only `'use client'`:** Isolate interactivity in small leaf components. Never import a Server Component into a Client Component—pass it via `children` or props.
- **Serializable props only:** Props passed from Server → Client Components must be JSON-serializable (no functions, class instances, or unserialized `Date` objects).

## 3. App Router Conventions
- **Thin `page.tsx`:** Only `await params` / `await searchParams`, export `metadata` / `generateMetadata`, wrap async sections in `<Suspense>`, and render the feature Server Component.
- **Async request APIs:** Always `await` `params`, `searchParams`, `cookies()`, and `headers()`.
- **Loading & errors:** Use `loading.tsx` / `<Suspense fallback={...}>` for streaming; `'use client'` `error.tsx` (with `error` + `reset`) for route errors (note: does not catch same-segment `layout.tsx`); `notFound()` + `not-found.tsx` for 404s.
- **Built-ins & UI:** Use `next/link`, `next/image`, `next/font`, and `components/ui/` (`shadcn/ui`) for standard primitives (only create custom UI primitives if `shadcn/ui` lacks them).

## 4. Backend API Calls, Forms & `services/`
- **Isolate in `services/`:** Put all backend `fetch` calls, typed DTO mappers, Zod schemas, and pure client helpers in `services/`. Never call `fetch` directly inside components.
- **Parallel server reads:** Start independent Server Component fetches concurrently with `Promise.all(...)` or separate `<Suspense>` boundaries.
- **Forms:** Always use `react-hook-form` with `@hookform/resolvers/zod` and Zod schemas for all forms (paired with `shadcn/ui` `Form` components).
- **Mutations:** Submit validated form/event payloads through `services/` in Client Component handlers, handle typed errors, and call `router.refresh()` when server-rendered data must update.

## 5. React Hooks & State
- **Rules of Hooks & purity:** Keep render pure; call hooks only at the top level of components/custom hooks. Never use array index as `key` on dynamic/reorderable lists.
- **No `useEffect` for data flow:**
  - Never fetch initial page data in `useEffect` (fetch in Server Components).
  - Never sync/derive state in `useEffect` (compute during render).
  - Never trigger mutations in `useEffect` (use event handlers).
  - Use `useEffect` solely for external browser/DOM synchronization with cleanup.
- **State placement:** URL `searchParams` for shareable state (filters, pagination, tabs); `useState`/`useReducer` for local UI state; scoped React Context only to avoid >2-level prop drilling. Do not add Redux or Zustand.

## 6. TypeScript, Size & Testing
- **No `any`:** Explicitly type all props, DTOs, API errors, and `Promise<...>` route params.
- **250-line limit:** Split any component or service file exceeding 250 lines into focused sub-components or helpers.
- **TDD for `services/`:** Write failing unit tests (`Red`), implement (`Green`), then refactor (`Refactor`) for all API clients and pure logic in `services/`.
