---
trigger: model_decision
description: Apply only for frontend tasks involving UI styling, layout, theming, cards, colours, or typography.
---

# UI Design Standards

## 1. Source of Truth
- **Read first:** Read `design.md` before any UI work. It owns all values (colours, type scale, radius, spacing, shadows). Never restate or override them in code.
- **Tokens only:** Use CSS variables from `design.md`. No raw hex, `rgb()`, px radius, or shadow values in components.
- **No arbitrary values:** Never use Tailwind arbitrary values for visual styling (`bg-[#...]`, `rounded-[17px]`, `text-[13px]`).
- **Missing token:** Do not invent one inline. Propose adding it to `design.md` first.

## 2. Theming
- **Both themes:** Every screen must work in light and dark. Never hardcode a colour for one theme.
- **Semantic classes:** When using Tailwind, map tokens once in the theme config and use semantic names (`bg-surface`, `text-muted`). Never use default palette classes (`bg-gray-100`, `text-slate-500`).
- **shadcn/ui:** Theme `components/ui/` once through the token variables. Do not restyle primitives per usage with ad-hoc classes.

## 3. Cards & Surfaces
- **Group in cards:** Wrap related content in the shared Card. Do not recreate card styles with local classes.
- **Max one nested level:** Card → inner panel only. Never card-in-card-in-card.
- **Accent card limit:** At most one accent-filled card per screen.
- **Radius by hierarchy:** Pick the radius token that matches the element's size. Never apply one radius to everything.
- **Space before lines:** Separate with gap and padding first. Add dividers only when space is not enough.

## 4. Colour Use
- **Meaning, not decoration:** Use accent colours only for the roles defined in `design.md`. Everything else stays neutral.
- **No new effects:** No extra gradients, glows, or shadows beyond the tokens.
- **Not colour alone:** Pair every colour-coded status with text or an icon.

## 5. Typography
- **Load once:** Load the font with `next/font` in the root layout and expose it as a CSS variable. No per-component font imports.
- **One family:** No second typeface.
- **Scale only:** Use only the type-scale tokens. Sentence case. No all-caps or tracked-out labels.
- **Numbers:** Use tabular figures for any numeric data.

## 6. CSS Hygiene
- **No inline visual styles:** Do not use `style={{}}` for colour, radius, spacing, or shadow. Dynamic data-driven values (e.g. bar width) are the only exception.
- **No `!important`.**
- **Focus:** Never remove the focus ring. If `outline-none` is used, add a visible `focus-visible` replacement.
- **Motion:** Animate only in response to user action. No page-load animation. Respect `prefers-reduced-motion`.
- **Responsive:** Mobile-first. Must work at 360px wide.

## 7. Before Finishing
- No raw colour, radius, spacing, or shadow values in the diff.
- Checked in both themes.
- Checked at 360px width.
- Keyboard focus is visible.