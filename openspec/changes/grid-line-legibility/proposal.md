## Why

The grid exists to let someone find "column 23, row 17" and keep their place, but today its lines only work on dark cells. They are white at 20 % / 45 % alpha, which measures `1.00–1.28:1` contrast on light cells and on **every completed cell** (completed cells are always grey `132–239`), so the grid disappears exactly where a user has been working (research.md → Verified facts). Separately, the subgrid is hard-coded to `5 × 5` cells, which is too fine on a dense `96`-column grid and too coarse for people who count in fours or tens.

## What Changes

- **Subgrid size slider** in Pixel Grid and Stripes views: a contextual floating pill (same slot and pattern as the Squint Focus pill) that sets the subgrid size `N` from `2` to `16` cells, step `1`, default `5`. Subgrid lines, major axis ticks and axis label stepping all follow `N`.
- **Subgrid size is saved with the project** as a display preference (outside `PipelineSettings`, so changing it never re-runs the matcher or changes `sourceHash`) and carried in `.rgbpencil.json` backups.
- **Adaptive grid-line ink**: every grid-line and subgrid-line segment picks a dark ink (`#171717`) or a light ink (`#ffffff`) according to which gives more WCAG contrast against the *displayed* colours on both sides of that segment (cell colour, adjacent stripe in Stripes, desaturated grey for completed cells). Subgrid lines are distinguished from grid lines by weight and opacity, never by hue. Guaranteed floors over any uniform region: grid line `≥ 1.7:1`, subgrid line `≥ 3:1`; where the two neighbours differ, the ink maximises the weaker side (the colour edge is already visible there).
- The two `--canvas-grid-line*` tokens are removed; the inks and tier alphas are constants in `gridLineInk.ts` because the contrast floors are proven against those exact values. No change to the outer border, hover ring, hatch, or Squint view.

Not breaking: projects and backups without a subgrid size load as `5`, which reproduces today's layout.

## PDF export

The PDF export was removed from the application in `da655ad` (2026-11-28) before this change merged; the reason and migration are recorded in that commit's `REMOVED` deltas for `pdf-export` and `guide-builder`. This change has no PDF footprint: the subgrid size drives the on-screen grid and is saved with the project and its `.rgbpencil.json` backup only.

## Capabilities

### New Capabilities
- `grid-line-legibility`: adaptive per-segment ink selection for grid and subgrid lines, its contrast floors, and the tiered line weights.

### Modified Capabilities
- `interactive-pixel-grid`: the grid-line requirement now draws subgrid lines every `N` cells with adaptive ink; axis label stepping follows `N`; new contextual Subgrid slider requirement.
- `project-storage`: the project record gains an optional `subgridSize` display preference.
- `project-backup`: export carries `subgridSize`; import validates it (`2–16` integer, absent → `5`).

## Impact

- `src/ui/gridCanvas.ts` — line drawing rewritten as batched, per-segment paths; `drawAxes` label step; reads `subgridSize`.
- New `src/ui/gridLineInk.ts` — pure ink/contrast helpers (unit-testable without a canvas).
- `src/store/gridStore.ts` — `subgridSize` state + `setSubgridSize`, persisted through the existing debounced autosave.
- `src/store/projectDb.ts`, `src/store/projectFile.ts` — optional field, no `SCHEMA_VERSION` bump.
- `index.html`, `src/ui/topBar.ts`, `src/styles/main.css`, `src/styles/tokens.css` — Subgrid pill; old grid-line tokens removed.
- No new dependencies.
