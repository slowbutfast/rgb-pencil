---
name: Minimalist Studio Blank-Canvas (inherited)
colors:
  primary: "#171717"      # --ink: slider accent, readout text
  secondary: "#525252"    # --ink-muted: pill end labels
  background: "#fafafa"   # --bg
  surface: "#ffffff"      # --surface; pill uses --surface-pill rgba(255,255,255,.9)
  text:
    primary: "#171717"
    muted: "#525252"
  border: "#e5e5e5"       # --line
  status:
    success: "#15803d"
    warning: "#b45309"
    error: "#dc2626"
  canvas:
    gridInkDark: "#171717"       # INK_DARK in src/ui/gridLineInk.ts
    gridInkLight: "#ffffff"      # INK_LIGHT in src/ui/gridLineInk.ts
    gridLineAlpha: 0.40          # GRID_ALPHA in src/ui/gridLineInk.ts
    subgridLineAlpha: 0.80       # SUBGRID_ALPHA in src/ui/gridLineInk.ts
typography:
  fontFamily:
    sans: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace"
  scale:
    h1: "n/a"
    h2: "n/a"
    body: "11.5px (0.72rem), weight 500 — pill label"
    caption: "11.5px mono, weight 500 — pill readout"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
rounded:
  sm: "4px"
  md: "8px"
  lg: "16px"
  full: "9999px"
---

## 1. Visual Overview & Philosophy

- **Aesthetic Tone**: Unchanged "blank-canvas studio" — the grid should read like graph paper laid over the artwork: present enough to count by, quiet enough that the image stays the subject. Today's grid fails the "present enough" half on any light region.
- **Target Surfaces**: Desktop and mobile browser; the canvas stage and its bottom-center contextual pill slot.
- **Visual References**: The Squint Focus pill (`.focus-bar`) for the control; the existing double-stroke hover ring for the "dark + light ink" vocabulary.

---

## 2. Color System & Contrast Rationale

Grid-line colour is no longer one token: each segment picks one of two inks at a tier alpha. Hue never encodes meaning; tiers differ by alpha and width.

| Token Name | Value | Semantic Role | Background Pair | Contrast Ratio | Compliance |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--canvas-grid-ink-dark` | `#171717` | Line ink over light displayed colours | any colour with luminance above ≈ `0.18` | see tiers | — |
| `--canvas-grid-ink-light` | `#ffffff` | Line ink over dark displayed colours | any colour below ≈ `0.18` | see tiers | — |
| Grid line | ink @ `0.40`, `1px` | Every cell boundary | worst uniform grey (≈ `#818181`) | `≥ 1.87:1` | Deliberately below 3:1: 2,000+ minor lines at 3:1 would overpower the image; the subgrid tier carries the 3:1 obligation |
| Subgrid line | ink @ `0.80`, `1px` / `2px` | Every `N`-th boundary | worst uniform grey | `≥ 3.35:1` | **PASS** WCAG 1.4.11 (3:1) |
| Today, for comparison | white @ `0.20` / `0.45` | — | grey `200` | `1.12:1` / `1.28:1` | FAIL |
| Pill readout `--ink` | `#171717` | `5 × 5` value | `--surface-pill` over `--bg` | `≈ 17:1` | **PASS (AAA)** |
| Pill label `--ink-muted` | `#525252` | `Subgrid` label | `--surface-pill` | `≈ 7.8:1` | **PASS (AAA)** |

Tokens removed: `--canvas-grid-line`, `--canvas-grid-line-major`. The inks and tier alphas are **not** CSS tokens: they live as constants in `src/ui/gridLineInk.ts`, because the contrast floors are a mathematical contract derived against those exact values (the blend tables are built from them) and are asserted by the unit tests. A themeable token would be a second source of truth that could silently void the floors.

---

## 3. Typography Hierarchy

| Level | Font Family | Size | Weight | Line Height | Intended Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Pill label | Sans | `11.5px` | `500` | `1` | `Subgrid` (matches `.focus-end`) |
| Pill readout | Mono | `11.5px` | `500` | `1` | `5 × 5`, tabular, fixed `5ch` min-width so the pill doesn't jitter between `5 × 5` and `16 × 16` |
| Axis labels | Mono | `9px` / `10px` bold | unchanged | — | Step now follows `N` |

---

## 4. Component Anatomy & States

### Component: Subgrid pill (`[data-ui="subgrid-bar"]`)

- **Visual Hierarchy & Placement**: Same slot and styling as `.focus-bar` (bottom-center of `.stage`, `bottom: 42px`, `z-index: 35`, pill radius, `--surface-pill` + blur, `1px --line` border, `--shadow-pill`). Layout: `Subgrid` label · range input (`140px`, `accent-color: var(--ink)`) · readout `5 × 5`. Exactly one of the two pills is visible at a time, so they share the slot rather than stacking.
- **Component States**:
  - **Default / Idle**: as above.
  - **Hover**: native range thumb hover only; no pill-level change (matches Focus pill).
  - **Active / Pressed**: readout updates live each coalesced frame.
  - **Focus**: `.subgrid-input:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }` (matches `.focus-input`).
  - **Disabled**: never disabled; in a read-only tab it works locally (view preference) and simply isn't saved.
  - **Hidden**: `[hidden]` in Squint, during Space peek, and when no grid is loaded.

### Canvas: grid and subgrid lines

- Grid line: `1px`, pixel-snapped (`+0.5`), ink per segment @ `0.40`.
- Subgrid line: `1px` when `cellSize < 10`, `2px` when `cellSize ≥ 10` (snapped to whole device pixels, no `+0.5`), ink per segment @ `0.80`. A subgrid boundary is drawn only in the subgrid tier.
- Draw order: cells → grid lines → subgrid lines → outer border (`1.25px`, `--canvas-border`) → hover ring. Unchanged border and ring.
- Major axis ticks (`--canvas-tick-major`, `5px`) land on multiples of the label step, which is a multiple of `N` on dense grids, so ticks and subgrid lines line up.

---

## 5. Responsive Layout & Breakpoints

| Viewport | Breakpoint | Layout Pattern | Sizing Rules |
| :--- | :--- | :--- | :--- |
| **Mobile** | `< 768px` | Pill at `bottom: 14px`, `max-width: calc(100vw − 24px)`, input `120px` (copy of the `.focus-bar` media rule) | Range thumb hit area padded to `≥ 44px` tall via `padding-block` on the input; the Mark Done button stays in the inspector, never over the grid |
| **Desktop** | `≥ 768px` | Pill at `bottom: 42px` | Compact, as Focus pill |

---

## 6. Interaction, Motion & Sound

- **Transitions**: none on lines (instant redraw per frame); the pill shows/hides without animation, like the Focus pill. `prefers-reduced-motion` needs no special case.
- **Feedback**: readout text and line positions update on the next animation frame while scrubbing; keyboard arrows step by `1`, `PageUp/PageDown` by native default.
- **Audio Affordance**: none.

---

## 7. Do's and Don'ts

- **DO** take line inks and alphas only from the constants in `gridLineInk.ts`; the floor tests are written against them.
- **DO** compute ink from the *displayed* colour (desaturated for completed cells, stripe colour in Stripes) — the same function that paints the fill.
- **DON'T** distinguish grid vs subgrid lines by hue, or tint lines with the channel colours.
- **DON'T** use `globalCompositeOperation` blend modes for lines (they collapse at mid-grey).
- **DON'T** draw a cased/halo line for the grid tier; it swamps `4px` cells.
- **DON'T** stack the Subgrid and Focus pills; they share one slot.
