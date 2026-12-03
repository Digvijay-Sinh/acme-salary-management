# ACME Pay — Soft Bento Design System

> **Primary Source of Truth:** [`acm-design/acme_pay_design_system.md`](acm-design/acme_pay_design_system.md) is the canonical design specification for ACME Pay. This `DESIGN.md` mirrors those tokens in CSS-variable form for implementation. If any discrepancy arises, `acm-design/acme_pay_design_system.md` takes precedence.

Soft, roomy, card-based UI on a calm neutral base with one loud orange accent and purposeful pops of purple, green, and yellow. Works in light and dark themes with identical semantic and data accents.

## 1. Feel & Overview

ACME Pay is an internal HR compensation workspace built for clarity, speed, and trust.

- Quiet neutral surfaces so big rounded cards appear to float with generous padding and crisp, tabular typography.
- Colour is reserved strictly for meaning: purple anchors primary compensation data, green signals healthy in-band pay, yellow highlights current selections, and one loud orange accent calls attention to hero totals or out-of-band alerts.
- Generous padding. Small, tidy text. One large number or heading per card.
- Depth comes from tonal separation (`--bg` → `--surface` → `--surface-2`) and thin `1px` hairline borders, never heavy drop shadows.

## 2. Colour

### Neutrals (change per theme)

```css
:root, [data-theme="light"] {
  --bg:        #EBEBEC;  /* page */
  --bg-subtle: #E3E3E5;  /* empty/placeholder tiles */
  --surface:   #FFFFFF;  /* card */
  --surface-2: #F6F6F7;  /* nested: inputs, chips, inner panels */
  --surface-3: #EEEEF0;  /* hover / pressed */
  --border:        rgba(0,0,0,.06);
  --border-strong: rgba(0,0,0,.10);
  --text:   #0B0B0C;
  --text-2: #58585F;     /* secondary */
  --text-3: #6E6E76;     /* hints, axis labels */
}

[data-theme="dark"] {
  --bg:        #0D0D0E;
  --bg-subtle: #141415;
  --surface:   #19191A;
  --surface-2: #222223;
  --surface-3: #2B2B2D;
  --border:        rgba(255,255,255,.07);
  --border-strong: rgba(255,255,255,.12);
  --text:   #FFFFFF;
  --text-2: #A3A3A8;
  --text-3: #6E6E74;
}
```

### Accents & Heat Scale (same in both themes)

```css
:root {
  --orange:        #FF4D1C;  /* hero accent, warnings, out-of-band alerts */
  --orange-soft:   #FF7A5C;
  --orange-ink:    #B52D07;
  --purple:        #7C5CFF;  /* primary data, primary emphasis, focus ring */
  --purple-soft:   #A892FF;
  --purple-action: #5E3FE0;
  --purple-ink:    #4F34C2;
  --green:         #1FC77A;  /* positive, active, within-band status */
  --green-ink:     #0C6B3F;
  --yellow:        #FFD233;  /* current selection or today highlight only */
  --on-accent:     #FFFFFF;  /* text on orange/purple/green */
  --on-yellow:     #0B0B0C;  /* text on yellow */

  /* Heat scale (light theme; in dark mode, use --surface-2 as lowest step) */
  --heat-1: #DDF6E8;
  --heat-2: #A8E9C8;
  --heat-3: #5FD69C;
  --heat-4: #1FC77A;
}
```

### Tints (soft status backgrounds)

Soft status chips use `14%` accent background, full accent text, and `30%` accent border:

```css
background: color-mix(in srgb, var(--green) 14%, transparent);
color: var(--green);
border: 1px solid color-mix(in srgb, var(--green) 30%, transparent);
```

### Colour meaning

| Colour | Tokens | Use for |
|---|---|---|
| Orange | `--orange`, `--orange-soft`, `--orange-ink` | One hero moment/total per screen, warnings, out-of-band alerts |
| Purple | `--purple`, `--purple-soft`, `--purple-action`, `--purple-ink` | Primary compensation data series, primary emphasis, keyboard focus rings (`2px solid`, `2px` offset) |
| Green | `--green`, `--green-ink`, `--heat-1..4` | Positive, active, within-band pay/status, heat-map scale |
| Yellow | `--yellow`, `--on-yellow` | Current selection or today highlight only (`--on-yellow` dark text) |
| Grey scale | `--bg`, `--surface*`, `--text*` | Everything else |

## 3. Typography

- Font: **Plus Jakarta Sans** (fallback: `Inter, system-ui, sans-serif`). Single font family across the entire system.
- Weights: `400` body and captions, `500` titles and numbers, `600` only for rare emphasis. Never bold everything.
- All copy uses sentence case — never all caps.
- All numbers, currencies, percentages, and table figures use `font-variant-numeric: tabular-nums`.

| Token | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `--fs-2xs` | 10px / 14px | 400 | — | Axis labels, tiny hints |
| `--fs-xs` | 12px / 16px | 400 | — | Body small, captions, descriptions |
| `--fs-sm` | 14px / 20px | 500 | — | Card titles, labels |
| `--fs-md` | 18px / 24px | 500 | `-0.18px` (`-0.01em`) | Feature heading |
| `--fs-lg` | 24px / 30px | 500 | `-0.36px` (`-0.015em`) | Section heading |
| `--fs-stat-mobile` | 28px / 32px | 500 | `-0.56px` (`-0.02em`) | Big number on mobile |
| `--fs-stat` | 36px / 40px | 500 | `-0.72px` (`-0.02em`) | Big number on desktop |

Colour: titles and numbers `--text`, descriptions `--text-2`, hints `--text-3`.

## 4. Layout, Spacing, and Shape

- Grid: 12-column bento grid on desktop (`1280px+`) that stacks into a single column on mobile (`360px+`).
- Base unit `4px`. Scale: `--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 20px`, `--space-6: 24px`, `--space-8: 32px`.
- Gap between cards: `16px` (`12px` when dense).
- Card padding: `20px` (`16px` compact).

Corner radius scales with element size — larger containers get larger radii:

```css
--r-control: 10px;  /* buttons, inputs, small tiles */
--r-inner:   14px;  /* nested panels inside a card */
--r-card:    20px;  /* cards, panels */
--r-pill:    999px; /* chips, tags, toggles */
```

## 5. Cards & Elevation

The card is the core unit. Everything sits in one.

```css
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-card);
  padding: 20px;
  box-shadow: var(--shadow-card);
}
```

```css
/* light */
--shadow-card: 0 1px 2px rgba(0,0,0,.04), 0 12px 32px -12px rgba(0,0,0,.08);

/* dark: no outer glow, a faint top highlight instead */
--shadow-card: inset 0 1px 0 rgba(255,255,255,.05), 0 20px 40px -20px rgba(0,0,0,.6);
```

- Dark cards may add a soft top-down sheen: `linear-gradient(180deg, rgba(255,255,255,.03), transparent)`.
- Nested panels use `--surface-2` with `--r-inner` at most one level deep. Never put a card inside a card inside a card.
- Accent card: solid `--orange` fill, `--on-accent` white text, a lighter same-hue shape as texture. Max one per screen.
- Empty/placeholder areas on the page use `--bg-subtle` with `--r-card`.
- Cards can be different sizes (bento grid) but share the same radius, padding, and border.

## 6. Small Surfaces

- Accent tile: `32–36px` square, `--r-control`, solid accent fill, `--on-accent` glyph.
- Chip / tag: `--r-pill`, tint background (see Tints), `12px` text.
- Control (select, button): `--surface-2`, `1px` `--border-strong`, `--r-control`, `12–14px` text.
- Divider: `1px` `--border`. Use rarely; prefer space.

## 7. Motion & Micro-interaction

- Transitions run `150–200ms ease-out` on colour, background, and transform only:
  - `--motion-state-change`: `150ms` `0ms` `ease-out`
  - `--motion-surface-enter`: `200ms` `0ms` `ease-out`
- Animate only in response to user action — no page-load entrance animations on cards.
- Always honour `prefers-reduced-motion`.

## 8. Voice & Content Strategy

- Plain, direct, jargon-free HR language.
- Sentence case everywhere.
- Button and action labels start with a clear verb (`Export to Excel`, `Add employee`, `Review band`).
- Status is never communicated by colour alone — always pair colour with a label or icon (`Below band`, `Within band`, `Above band`).

## 9. Quality Floor

- Text contrast at least `4.5:1` (body) and `3:1` (large text).
- Visible focus ring: `2px solid var(--purple)`, offset `2px`.
- Responsive from `360px` wide; cards stack into a single column on mobile.
- Never rely on colour alone to show status; always pair with text or an icon.
