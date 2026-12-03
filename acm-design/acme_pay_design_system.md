---
name: "ACME Pay — Soft Bento"
description: "Soft, roomy, card-based UI on a calm neutral base with one loud orange accent and purposeful pops of purple, green, and yellow."
---

## Overview

ACME Pay is an internal HR compensation workspace built for clarity, speed, and trust. The interface uses quiet neutral surfaces so big rounded cards appear to float with generous padding and crisp, tabular typography. Colour is reserved strictly for meaning: purple anchors primary compensation data, green signals healthy in-band pay, yellow highlights current selections, and one loud orange accent calls attention to hero totals or out-of-band alerts.

## Colors

Quiet neutral surfaces shift between light and dark modes while all semantic and data accents stay identical across both themes.

- **Orange (`orange`):** One hero moment per screen, warnings, and out-of-band alerts.
- **Purple (`purple`):** Primary data series, primary emphasis, and keyboard focus rings (`2px solid`, `2px` offset).
- **Green (`green`):** Positive, active, within-band status, and heat-map scale.
- **Yellow (`yellow`):** Current selection or today highlight only (`on-yellow` dark text).
- **Tints:** Soft status chips use `14%` accent background, full accent text, and `30%` accent border.
- **Heat scale (light):** `#DDF6E8` → `#A8E9C8` → `#5FD69C` → `#1FC77A` (in dark mode, use `dark-surface-2` as the lowest step).

```yaml
colors:
  orange: "#FF4D1C"
  orange-soft: "#FF7A5C"
  orange-ink: "#B52D07"
  purple: "#7C5CFF"
  purple-soft: "#A892FF"
  purple-action: "#5E3FE0"
  purple-ink: "#4F34C2"
  green: "#1FC77A"
  green-ink: "#0C6B3F"
  yellow: "#FFD233"
  on-accent: "#FFFFFF"
  on-yellow: "#0B0B0C"
  heat-1: "#DDF6E8"
  heat-2: "#A8E9C8"
  heat-3: "#5FD69C"
  heat-4: "#1FC77A"
  light:
    bg: "#EBEBEC"
    bg-subtle: "#E3E3E5"
    surface: "#FFFFFF"
    surface-2: "#F6F6F7"
    surface-3: "#EEEEF0"
    text: "#0B0B0C"
    text-2: "#58585F"
    text-3: "#6E6E76"
  dark:
    bg: "#0D0D0E"
    bg-subtle: "#141415"
    surface: "#19191A"
    surface-2: "#222223"
    surface-3: "#2B2B2D"
    text: "#FFFFFF"
    text-2: "#A3A3A8"
    text-3: "#6E6E74"
```

## Typography

**Plus Jakarta Sans** is the single font family across the entire system (fallback: Inter, system-ui, sans-serif). Weights stay restrained: `400` for body and captions, `500` for titles and numbers, `600` only for rare emphasis. All copy uses sentence case—never all caps. All numbers, currencies, percentages, and table figures use `font-variant-numeric: tabular-nums`.

```yaml
typography:
  fs-stat:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 500
    lineHeight: 40px
    letterSpacing: -0.72px
  fs-stat-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 32px
    letterSpacing: -0.56px
  fs-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 500
    lineHeight: 30px
    letterSpacing: -0.36px
  fs-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: -0.18px
  fs-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  fs-xs:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  fs-2xs:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 10px
    fontWeight: 400
    lineHeight: 14px
```

## Layout & Spacing

A 12-column bento grid on desktop (`1280px+`) that stacks into a single column on mobile (`360px+`). Base unit is `4px`. Gap between cards is `16px` (`12px` when dense); card padding is `20px` (`16px` compact). Never put a card inside a card inside a card—use `surface-2` with `rounded-inner` for nested panels at most one level deep.

```yaml
spacing:
  unit-1: 4px
  unit-2: 8px
  unit-3: 12px
  unit-4: 16px
  unit-5: 20px
  unit-6: 24px
  unit-8: 32px
```

## Elevation & Depth

Depth comes from tonal separation (`bg` → `surface` → `surface-2`) and thin `1px` hairline borders (`rgba(0,0,0,.06)` in light, `rgba(255,255,255,.07)` in dark), never heavy drop shadows. Light cards use a subtle ambient shadow (`0 1px 2px rgba(0,0,0,.04), 0 12px 32px -12px rgba(0,0,0,.08)`); dark cards use a faint top highlight (`inset 0 1px 0 rgba(255,255,255,.05)`) with a soft top-down sheen. Empty/placeholder areas on the page use `bg-subtle` with the same card radius.

## Shapes

Corner radius scales with element size: larger containers get larger radii.

```yaml
rounded:
  control: 10px
  inner: 14px
  card: 20px
  pill: 999px
```

## Motion & Micro-interaction

Transitions run `150–200ms ease-out` on colour, background, and transform only. Animate only in response to user action—no page-load entrance animations on cards. Always honour `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

Plain, direct, jargon-free HR language. Use sentence case everywhere. Button and action labels start with a clear verb (`Export to Excel`, `Add employee`, `Review band`). Status is never communicated by colour alone—always pair colour with a label or icon (`Below band`, `Within band`, `Above band`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
