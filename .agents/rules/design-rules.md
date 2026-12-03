---
trigger: model_decision
description: Apply only for frontend tasks involving UI styling, layout, theming, cards, colours, or typography.
---

# UI Design Standards

## 1. Source of Truth
- **Primary spec first:** Read `acm-design/acme_pay_design_system.md` (primary source of truth for ACME Pay — Soft Bento) and `DESIGN.md` (synced CSS-token reference) before any UI work. If they ever diverge, `acm-design/acme_pay_design_system.md` takes precedence. Never restate or override token values in code.
- **Tokens only:** Use CSS variables from `DESIGN.md` / `acm-design/acme_pay_design_system.md`. No raw hex, `rgb()`, px radius, or shadow values in components.
- **No arbitrary values:** Never use Tailwind arbitrary values for visual styling (`bg-[#...]`, `rounded-[17px]`, `text-[13px]`).
- **Missing token:** Do not invent one inline. Propose adding it to `acm-design/acme_pay_design_system.md` and syncing `DESIGN.md` first.

## 2. Theming
- **Both themes:** Every screen must work in light and dark. Neutral surfaces shift per theme while all semantic, data, and heat-map accents stay identical (except heat-map lowest step in dark mode uses `--surface-2`). Never hardcode a colour for one theme.
- **Semantic classes:** When using Tailwind, map tokens once in the theme config and use semantic names (`bg-surface`, `text-muted`). Never use default palette classes (`bg-gray-100`, `text-slate-500`).
- **shadcn/ui:** Theme `components/ui/` once through the token variables. Do not restyle primitives per usage with ad-hoc classes.

## 3. Layout, Cards & Surfaces
- **Bento grid:** Use a 12-column bento grid on desktop (`1280px+`) that stacks into a single column on mobile (`360px+`). Base unit `4px`; card gap `16px` (`12px` dense); card padding `20px` (`16px` compact).
- **Group in cards:** Wrap related content in the shared Card (`--surface`, `--r-card`, `1px` hairline `--border`). Do not recreate card styles with local classes.
- **Max one nested level:** Card (`--surface`) → inner panel (`--surface-2` with `--r-inner`) only. Never card-in-card-in-card.
- **Accent & empty cards:** At most one accent-filled (`--orange`, `--on-accent`) hero card per screen. Empty/placeholder areas use `--bg-subtle` with `--r-card`.
- **Radius by hierarchy:** Pick the radius token that matches the element's size (`--r-control`, `--r-inner`, `--r-card`, `--r-pill`). Never apply one radius to everything.
- **Space before lines:** Separate with gap and padding first. Add `1px` `--border` dividers only when space is not enough.

## 4. Colour Use
- **Meaning, not decoration:** Reserve colour strictly for the roles in `acm-design/acme_pay_design_system.md`:
  - `--orange` / `--orange-soft` / `--orange-ink`: one hero moment/total per screen, warnings, out-of-band alerts.
  - `--purple` / `--purple-soft` / `--purple-action` / `--purple-ink`: primary compensation data series, primary emphasis, and keyboard focus rings (`2px solid`, `2px` offset).
  - `--green` / `--green-ink` / `--heat-1..4`: positive, active, within-band pay, and heat-map scale.
  - `--yellow` (with `--on-yellow` dark text): current selection or today highlight only.
  - Soft status chips: `14%` accent background, full accent text, `30%` accent border.
  - Everything else stays neutral.
- **No new effects:** No extra gradients, glows, or shadows beyond the tokens (including the subtle dark-mode top-down sheen).
- **Not colour alone:** Pair every colour-coded status with a clear text label or icon (`Below band`, `Within band`, `Above band`).

## 5. Typography & Voice
- **Load once:** Load **Plus Jakarta Sans** (fallback: `Inter, system-ui, sans-serif`) with `next/font` in the root layout and expose it as a CSS variable. No per-component font imports.
- **One family:** No second typeface.
- **Scale & weights:** Use only the type-scale tokens (`--fs-2xs` through `--fs-stat`, including `--fs-stat-mobile` for mobile hero stats). Weights stay restrained: `400` body/captions, `500` titles/numbers, `600` rare emphasis only.
- **Sentence case & voice:** Use sentence case everywhere — no all-caps or tracked-out labels. Keep HR copy plain and direct, with action labels starting with a clear verb (`Export to Excel`, `Add employee`, `Review band`).
- **Numbers:** Use `font-variant-numeric: tabular-nums` for all numbers, currencies, percentages, and table figures.

## 6. CSS Hygiene & Motion
- **No inline visual styles:** Do not use `style={{}}` for colour, radius, spacing, or shadow. Dynamic data-driven values (e.g. bar width) are the only exception.
- **No `!important`.**
- **Focus:** Never remove the focus ring. Always keep a visible `2px solid var(--purple)` ring with `2px` offset (`focus-visible`).
- **Motion:** Transitions run `150–200ms ease-out` (`state-change` `150ms`, `surface-enter` `200ms`) on colour, background, and transform only. Animate only in response to user action — no page-load entrance animations on cards. Always honour `prefers-reduced-motion`.
- **Responsive:** Mobile-first. Must work cleanly from `360px` wide.

## 7. Before Finishing
- No raw colour, radius, spacing, or shadow values in the diff.
- Checked in both light and dark themes.
- Checked at `360px` width.
- Keyboard focus (`2px solid var(--purple)`, `2px` offset) is visible.
- Status indicators pair colour with text or an icon, and copy is sentence case with tabular numbers.
