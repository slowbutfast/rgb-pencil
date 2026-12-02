## Source material

### 2026-12-02 — Feature request (User)
> "can you propose adding a slider to change the width/size of the subgrids in the pixel and stripes view? and can you also propose how we can color the grid and subgrid lines either dynmically or statically so that they have enough contrast with the underlying image?"

Reading taken: "width/size of the subgrids" = how many cells one subgrid block spans (today hard-coded to `5`), not the stroke thickness of the line. See glossary.

### Raised but not acted on

- **User-selectable static line colour (Light / Dark / Auto toggle)**: the request allows "dynamically or statically". This change ships the dynamic (adaptive) scheme only. A manual override is a cheap follow-up if adaptive ever picks wrong, but adaptive with a contrast floor has no known failure case (see Verified facts), so a second control would be UI for its own sake.
- **Line thickness slider**: a second reading of "width". Not requested in that sense; thickness is set per tier in `design.md`.
- **Squint view**: grid lines are deliberately hidden there (`squint-preview`, `interactive-pixel-grid`); unchanged.
- **Non-square subgrids (e.g. 4 × 6)**: no use case raised; one value drives both axes.

## Glossary

| Term | Means | Does NOT mean |
| :--- | :--- | :--- |
| Grid line (minor line) | The thin line drawn on every cell boundary | The outer border, or the axis tick marks |
| Subgrid | A square block of `N × N` cells delimited by emphasised lines; today `N = 5` | A separate canvas or CSS subgrid |
| Subgrid size (`N`) | Integer cell count per subgrid side, `2…16`, default `5` | Line thickness in px; the logical grid width (`cols`) |
| Subgrid line (major line) | An emphasised line drawn every `N` cells from the top-left grid origin | A line drawn every `N` *pixels* |
| Displayed colour | The colour actually painted next to a line: the cell colour in Pixel Grid, the adjacent stripe colour in Stripes, the desaturated grey for completed cells | The matched target colour regardless of completion state |
| Adaptive ink | Per-segment choice between a dark ink and a light ink, whichever contrasts more with the displayed colours on both sides | A blend mode (`difference`, `exclusion`) or a hue shift |
| Edge segment | The one-cell-long (or one-stripe-long) piece of a grid/subgrid line between two specific neighbours | A whole row/column line |
| Contrast ratio | WCAG 2.x relative-luminance ratio `(L1 + 0.05) / (L2 + 0.05)` | APCA Lc |

## External research

| Source | What it establishes | Licence | Accessed |
| :--- | :--- | :--- | :--- |
| WCAG 2.2, SC 1.4.11 Non-text Contrast (w3.org/TR/WCAG22) | Graphical objects needed to understand content should reach `3:1` against adjacent colours; relative-luminance formula | W3C document licence (formula is a standard, not code) | 2026-12-02 (from working knowledge; page not re-fetched) |
| Common "black-or-white text on a swatch" technique (luminance crossover at `Y ≈ 0.179`) | For any background, one of black/white reaches ≥ `4.58:1`; crossover is `sqrt(1.05 × 0.05) − 0.05` | Technique only | 2026-12-02 (derived, see Verified facts) |

## Candidate tech

| Option | Decision | Reason | Date |
| :--- | :--- | :--- | :--- |
| Adaptive ink per edge segment (dark/light by WCAG contrast against both neighbours) | **Adopted** | Guarantees a contrast floor on every segment; ~7k segments per frame is trivially cheap on the CPU; no dependencies | 2026-12-02 |
| Static two-tone "cased" line (dark 1px core + light 1px halo, like the hover ring) | Rejected (kept as fallback) | Always visible, zero per-cell logic, but doubles line weight: at the minimum `4px` cell size the casing eats 50% of each cell and turns the image into a mesh | 2026-12-02 |
| `globalCompositeOperation = 'difference'` / `'exclusion'` | Rejected | Contrast collapses to ~1:1 around mid-grey (white − 50% grey = 50% grey); also hue-shifts lines over saturated cells | 2026-12-02 |
| Single static dark line (e.g. `rgba(23,23,23,.35)`) | Rejected | Fixes light cells, breaks dark cells: the mirror image of today's bug | 2026-12-02 |
| Pre-computed per-grid ink cache | Rejected | Completion toggles change displayed colours; recomputing every frame is cheaper than invalidation bookkeeping (see Verified facts) | 2026-12-02 |

## Patterns adopted

- **Binary ink by luminance crossover** (standard accessible-text-on-swatch pattern) → new pure helper in `src/ui/gridLineInk.ts`, reusing `srgbToLinear` from `src/engine/colorMath.ts`.
- **Contextual floating slider pill with rAF coalescing** — already in this codebase as the Squint Focus pill (`index.html` `[data-ui="focus-bar"]`, `src/ui/topBar.ts` `onFocusInput`). The subgrid pill copies the pattern so each view owns one contextual control in the same spot.

## Verified facts

| Claim | Value | How verified | Date | Volatility |
| :--- | :--- | :--- | :--- | :--- |
| Subgrid interval is hard-coded on screen | `for (x = 5; …; x += 5)` | Read `src/ui/gridCanvas.ts` `draw()` | 2026-12-02 | stable until this change |
| Subgrid interval is hard-coded in the PDF too | `(col + 1) % 5`, `(row + 1) % 5`, `(logical + 1) % 5` (3 sites) | `grep` of `src/engine/pdfExporter.ts` lines 301, 514, 536 | 2026-12-02 | stable |
| Axis label step is `1 / 2 / 5` by cell size | `cellSize < 12 ? 5 : cellSize < 18 ? 2 : 1` | Read `drawAxes()` | 2026-12-02 | stable |
| Current line colours are white-translucent tokens | minor `rgba(255,255,255,.2)`, major `rgba(255,255,255,.45)` | Read `src/styles/tokens.css` and `readTheme()` | 2026-12-02 | stable |
| Today's minor line is effectively invisible on light cells | contrast `1.12:1` on grey 200, `1.00:1` on white, `1.39:1` on grey 128 | Python: alpha-composite in sRGB then WCAG ratio | 2026-12-02 | stable |
| Today's major line is effectively invisible on light cells | `1.28:1` on grey 200, `1.02:1` on grey 250 | Same script | 2026-12-02 | stable |
| Completed cells are always light grey | `gray = lum × 0.42 + 132` → `132…239` | Read `desaturate()` in `gridCanvas.ts` | 2026-12-02 | stable |
| ⇒ Every completed cell has a near-invisible grid | follows from the two rows above | Derived | 2026-12-02 | stable |
| Black/white crossover luminance | `Y ≈ 0.1791` (both give `≈ 4.58:1`) | Computed `sqrt(1.05·0.05) − 0.05` | 2026-12-02 | stable |
| Worst-case contrast of best-of-two ink (`#171717` / `#ffffff`) at alpha `a`, over all 256 greys | `a=.35 → 1.73:1`, `a=.4 → 1.87:1`, `a=.5 → 2.18:1`, `a=.75 → 3.15:1`, `a=.8 → 3.35:1` (worst bg ≈ grey 124–130) | Python sweep, sRGB alpha blend as canvas does | 2026-12-02 | stable |
| Segment count is small | Pixel Grid 56×42 default: `57·42 + 56·43 = 4,802`; Stripes splits horizontals ×3 → `~9.6k`; max 96 cols ≈ `3×` that | Arithmetic from `cols`/`rows` | 2026-12-02 | stable |
| `srgbToLinear` takes 0–255 | `Math.max(0, Math.min(255, value)) / 255` | Read `src/engine/colorMath.ts:29` | 2026-12-02 | stable |
| Focus slider is transient, not persisted | `blurCells` documented "never persisted" | Read `GridStoreState` in `src/store/gridStore.ts` | 2026-12-02 | stable |
| Project record has no display-preference field | `ProjectRecord` fields: id … `settings`, `completedBits`, `doneCount` | Read `src/store/projectDb.ts` | 2026-12-02 | stable |
| Template emphasis was off by one against the screen | Old code emphasised boundaries 4, 9, 14 (`(logical+1) % 5`); new red test expecting `[0, 5, 10, 12]` failed against it | Red test run before the fix, green after (`pdfExporter.test.ts`) | 2026-12-02 | stable |
| Batched per-tier/ink strokes render with no missing or doubled segments | Playwright screenshots at DPR 1 and 2 (`evidence/`) inspected: continuous lines at every boundary, subgrid heavier than grid, no gaps at cell corners | Visual inspection of `evidence/*.png` | 2026-12-02 | decays |
| Older readers tolerate the extra optional record/backup field | `parseProjectFile` reads named keys only and never rejects unknown ones; `ProjectRecord` is stored whole | Read `src/store/projectFile.ts` and `projectDb.ts` | 2026-12-02 | stable |
| `PipelineSettings` feeds the matcher | `cols, contrast, palette, dither, ditherStrength` | Read `src/types/pipeline.ts:59` | 2026-12-02 | stable |

## Unverified assumptions

- _All three original assumptions were resolved during build; see Superseded claims and verification.md._

## Superseded claims

| Believed | Why wrong | Replaced by | Date |
| :--- | :--- | :--- | :--- |
| Adaptive ink can guarantee a contrast floor against *both* neighbours of every segment | On a black / white edge no single ink contrasts with both sides; the floor is only provable when both neighbours share a colour | Floors stated for uniform neighbours; mixed edges maximise the weaker side (spec `grid-line-legibility`) | 2026-12-02 |
| Grid-line alpha `0.35` / subgrid `0.75` give enough margin | Worst grey gives `1.727:1` / `3.146:1` — margin too thin for non-grey colours whose per-channel sRGB blend differs from a grey of equal luminance | Alpha `0.40` (`1.87:1`) / `0.80` (`3.35:1`) | 2026-12-02 |
| PDF output at the default size is byte-identical to today | The template drew emphasis at `(logical + 1) % 5`, i.e. after columns 4, 9, 14, while the screen emphasises after 5, 10, 15 (a pre-existing off-by-one). Matching the screen requires changing it | Template now uses `logical % N`; chart output unchanged (spec `pdf-export`, architecture decision 7) | 2026-12-02 |
| Line inks and tier alphas should be themeable CSS tokens | The contrast floors are derived against those exact values and the blend tables are built from them; a token override could silently void them, and the tokens would be a second source of truth | Constants in `src/ui/gridLineInk.ts`; `--canvas-grid-line*` tokens simply removed | 2026-12-02 |
| Per-frame ink computation takes under ~2 ms at the largest grid | Measured median is `5.4 ms` for `28,008` segments (96 × 72 Stripes) in jsdom/Node, after replacing per-call `Math.pow` with table lookups (`11 ms` before) | Regression bound of `8 ms`; still well inside a 16 ms frame | 2026-12-02 |
| The subgrid size should also drive the PDF chart and template emphasis | The PDF export was removed on `master` in `da655ad` (2026-11-28) while this branch was open; there is no print consumer left | Subgrid size drives the screen and is persisted with the project and backup only; PDF work dropped in PATCH-01 | 2026-12-02 |
| A wall-clock bound (`8 ms`) is an adequate regression test for line cost | `5.4 ms` median gives `1.5×` headroom, which a loaded CI runner can exceed; it also measured the wrong thing, since every hover redraw re-inked all lines | Lines memoised by `createGridLineCache`; deterministic cache-hit/miss tests replace the timing test (PATCH-01) | 2026-12-02 |

## Links out

- `openspec/specs/interactive-pixel-grid/spec.md` — current grid-line, axis and view-mode requirements
- `openspec/specs/squint-preview/spec.md` — Focus pill pattern being mirrored
- `openspec/specs/pdf-export/spec.md` — removed on `master` in `da655ad`; was the source of the "every fifth line emphasised" fact above
- `openspec/specs/project-storage/spec.md`, `openspec/specs/project-backup/spec.md` — record and `.rgbproj` contents
