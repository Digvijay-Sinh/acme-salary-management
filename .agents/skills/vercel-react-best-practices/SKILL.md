---
name: vercel-react-best-practices
description: React re-render performance optimization guidelines from Vercel Engineering. Use when writing, reviewing, or refactoring React components and hooks to prevent unnecessary re-renders.
license: MIT
metadata:
  author: vercel
  version: "1.0.0"
---

# Vercel React Re-render Best Practices

Focused subset of Vercel's React guidelines covering **Re-render Optimization** (`rerender-*`).

## When to Apply

Reference these guidelines when:
- Writing or refactoring React Client Components and custom hooks
- Reviewing components for unnecessary re-renders or sluggish UI updates

## Quick Reference

### Re-render Optimization

- `rerender-defer-reads` - Don't subscribe to state only used in callbacks
- `rerender-memo` - Extract expensive work into memoized components
- `rerender-memo-with-default-value` - Hoist default non-primitive props
- `rerender-dependencies` - Use primitive dependencies in effects
- `rerender-derived-state` - Subscribe to derived booleans, not raw values
- `rerender-derived-state-no-effect` - Derive state during render, not effects
- `rerender-functional-setstate` - Use functional setState for stable callbacks
- `rerender-lazy-state-init` - Pass function to useState for expensive values
- `rerender-simple-expression-in-memo` - Avoid memo for simple primitives
- `rerender-split-combined-hooks` - Split hooks with independent dependencies
- `rerender-move-effect-to-event` - Put interaction logic in event handlers
- `rerender-transitions` - Use startTransition for non-urgent updates
- `rerender-use-deferred-value` - Defer expensive renders to keep input responsive
- `rerender-use-ref-transient-values` - Use refs for transient frequent values
- `rerender-no-inline-components` - Don't define components inside components

## How to Use

Read individual rule files in `rules/` for detailed explanations and code examples, e.g.:

```
rules/rerender-memo.md
rules/rerender-functional-setstate.md
```
