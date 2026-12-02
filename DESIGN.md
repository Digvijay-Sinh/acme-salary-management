# Design System

Soft, roomy, card-based UI. Calm neutral base, one loud orange accent, small pops of purple, green and yellow. Works in dark and light with the same accents.

## 1. Feel

- Quiet surfaces, colour only where it means something.
- Big rounded cards on a slightly different background so they "float".
- Generous padding. Small, tidy text. One large number or heading per card.
- Depth comes from tone and thin borders, not heavy shadows.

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
  --text-2: #6B6B72;     /* secondary */
  --text-3: #A1A1A8;     /* hints, axis labels */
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

### Accents (same in both themes)

```css
:root {
  --orange:      #FF4D1C;  /* hero accent, alerts, "extra" */
  --orange-soft: #FF7A5C;
  --purple:      #7C5CFF;  /* primary data */
  --purple-soft: #A892FF;
  --green:       #1FC77A;  /* positive, active, success */
  --yellow:      #FFD233;  /* highlight, today, selected */
  --on-accent:   #FFFFFF;  /* text on orange/purple/green */
  --on-yellow:   #0B0B0C;  /* text on yellow */
}
```

### Tints (soft status backgrounds)

Use an accent at low opacity for background, full accent for text, 30% accent for border:

```css
background: color-mix(in srgb, var(--green) 14%, transparent);
color: var(--green);
border: 1px solid color-mix(in srgb, var(--green) 30%, transparent);
```

### Colour meaning

| Colour | Use for |
|---|---|
| Orange | One hero moment, warnings, secondary data |
| Purple | Main data series, primary emphasis |
| Green | Good / active / on track |
| Yellow | Highlight or current selection only |
| Grey scale | Everything else |

Heat scale (low to high, light theme): `#DDF6E8 → #A8E9C8 → #5FD69C → #1FC77A`. In dark, use `--surface-2` as the lowest step.

## 3. Typography

- Font: **Plus Jakarta Sans** (fallback: Inter, system-ui, sans-serif). One family only.
- Weights: 400 body, 500 titles and numbers, 600 rare emphasis. Never bold everything.
- Sentence case. No all caps.
- Numbers use `font-variant-numeric: tabular-nums`.

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `--fs-2xs` | 10 / 14 | 400 | Axis labels, tiny hints |
| `--fs-xs` | 12 / 16 | 400 | Body small, captions, descriptions |
| `--fs-sm` | 14 / 20 | 500 | Card titles, labels |
| `--fs-md` | 18 / 24 | 500 | Feature heading, tracking -0.01em |
| `--fs-lg` | 24 / 30 | 500 | Section heading, tracking -0.015em |
| `--fs-stat` | 36 / 40 | 500 | Big number, tracking -0.02em |

Colour: titles and numbers `--text`, descriptions `--text-2`, hints `--text-3`.

## 4. Spacing and shape

- Base unit 4px. Scale: 4, 8, 12, 16, 20, 24, 32.
- Gap between cards: 16px (12px when dense).
- Card padding: 20px (16px compact).

Radius follows size. Bigger thing, bigger radius.

```css
--r-card:    20px;  /* cards, panels */
--r-inner:   14px;  /* nested panels inside a card */
--r-control: 10px;  /* buttons, inputs, small tiles */
--r-pill:    999px; /* chips, tags, toggles */
```

## 5. Cards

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

- Dark cards may add a very soft top-down sheen: `linear-gradient(180deg, rgba(255,255,255,.03), transparent)`.
- Nested panels use `--surface-2` with `--r-inner`. Never put a card inside a card inside a card.
- Accent card: solid `--orange` fill, white text, a lighter same-hue shape as texture. Max one per screen.
- Empty area on the page uses `--bg-subtle` with the same radius as cards.
- Cards can be different sizes (bento grid) but share the same radius, padding and border.

## 6. Small surfaces

- Accent tile: 32–36px square, `--r-control`, solid accent fill, white glyph.
- Chip / tag: `--r-pill`, tint background (see Tints), 12px text.
- Control (select, button): `--surface-2`, 1px `--border-strong`, `--r-control`, 12–14px text.
- Divider: 1px `--border`. Use rarely. Prefer space.

## 7. Motion

- 150–200ms ease-out on colour, background and transform.
- Animate only in response to user action. No page-load animation on every card.
- Respect `prefers-reduced-motion`.

## 8. Quality floor

- Text contrast at least 4.5:1 (body) and 3:1 (large text).
- Visible focus ring: `2px solid var(--purple)`, offset 2px.
- Responsive from 360px wide. Cards stack in one column on mobile.
- Never rely on colour alone to show status. Add text or an icon.