> [!NOTE]
> This document specifies **technical system architecture only** (data flow, storage, APIs, concurrency, state synchronization, and security).
> All visual, aesthetic, and UI design decisions (colors, typography, component styling, responsive layout) must be defined in `design.md`.

## Context

Grid lines are drawn at the end of `draw()` in `src/ui/gridCanvas.ts`: one `beginPath/stroke` per full row and column using two static theme colours, then a second pass for the hard-coded every-5 lines. The same `5` lives in `drawAxes()` (label step) and in three places in `src/engine/pdfExporter.ts`. The canvas already redraws the whole grid every frame a store change lands (rAF-coalesced), so per-frame work is the budget we care about, not caching.

State today splits into persisted `PipelineSettings` (feeds the matcher; changes re-run the worker pipeline) and transient view state (`viewMode`, `blurCells`, `squintPeek`). The subgrid size is neither: it must persist with the project but must not touch the pipeline.

## System Architecture Diagram

```mermaid
flowchart LR
  subgraph UI
    Pill["Subgrid pill<br/>[data-ui=subgrid-input]"] -- "input (rAF-coalesced)" --> TB[topBar.ts]
  end
  TB -- "setSubgridSize(n)" --> Store[(gridStore<br/>state.subgridSize)]
  Store -- "subscribe → scheduleDraw" --> GC[gridCanvas.draw]
  GC -- "displayed colours per segment" --> Ink["gridLineInk.ts<br/>pickInk / luminance"]
  Ink -- "ink id" --> GC
  GC -- "≤4 batched paths" --> Canvas[(2D canvas)]
  Store -- "dirty → debounced autosave" --> DB[(projectDb<br/>ProjectRecord.subgridSize?)]
  Store -- "export" --> PF[projectFile.ts<br/>.rgbpencil.json subgridSize]
  Store -- "ExportOptions.subgridSize" --> PDF[pdfExporter.ts]
```

## Goals / Non-Goals

**Goals:**
- One source of truth for `N` (`state.subgridSize`) consumed by canvas lines, axis labels, and PDF.
- Per-segment ink selection as a pure, canvas-free module so it can be exhaustively unit-tested.
- Line rendering cost independent of the number of lines in `stroke()` calls (≤ 4 per frame).
- Backward-compatible storage: no `SCHEMA_VERSION` bump, no migration.

**Non-Goals:**
- Changing the Squint renderer, hover ring, hatch, outer border, or `PipelineSettings`.
- A user-facing static ink override (see research → Raised but not acted on).
- Moving line rendering to a worker or WebGL.

## Technical Decisions

**1. `subgridSize` lives on the store and `ProjectRecord`, not in `PipelineSettings`.**
`PipelineSettings` participates in matching and in `settings` validation for backups; adding a display field there would force a re-match on change (or special-casing the diff). Alternative considered: global `localStorage` preference — rejected because the PDF reads it and a project exported to a friend should print the same grouping it showed. The record field is optional; readers default to `5` via a single `normalizeSubgridSize(value): number` (integer clamp `2–16`, non-numbers → `5`) shared by the store, `projectDb` load, and `projectFile` export. Import uses a *strict* validator (present-but-invalid → reject) per `project-backup`.

**2. Setting the subgrid marks the project dirty through the existing autosave path.**
`setSubgridSize` commits state and calls the same dirty hook `paintCell` uses, so autosave debounce, lifecycle flush, read-only suppression and the save-status indicator all apply unchanged. No new persistence code path.

**3. Ink selection is a pure function on displayed sRGB triples.**
`src/ui/gridLineInk.ts` exports:
- `relativeLuminance(rgb)` — WCAG, built on `srgbToLinear` from `colorMath.ts`.
- `pickInk(a: Rgb, b: Rgb | null, alpha: number): 'dark' | 'light'` — composites each ink over each neighbour in sRGB (matching canvas `source-over`), takes the minimum contrast across neighbours per ink, returns the larger; ties → `'dark'`.
- `INK_DARK`, `INK_LIGHT`, `GRID_ALPHA = 0.40`, `SUBGRID_ALPHA = 0.80` (the alphas are the contract the floors were computed against; CSS tokens mirror them for theming but `readTheme` falls back to these constants).
A 256-entry memo keyed by quantised luminance was considered and rejected: `pickInk` depends on per-channel blending, not just luminance, and the uncached cost is ~10 k cheap calls per frame.

**4. Segment enumeration produces displayed colours per neighbour, not per cell.**
A `displayedColour(cellIndex, part)` helper returns the cell colour (Pixel Grid) or the stripe `part ∈ {0,1,2}` colour (Stripes), desaturated when the cell is completed — the same function `drawCell` uses, so line and fill can never disagree. Vertical boundaries pair `(left, part 2)` with `(right, part 0)`; horizontal boundaries in Stripes are split into three sub-segments pairing equal `part`s. `desaturate()` is refactored to return an `Rgb` (with a `cssRgb` wrapper) so both callers share it.

**5. Batched paths: 2 tiers × 2 inks.**
Segments are appended (`moveTo/lineTo`) to one of four `Path2D`s chosen by `(isSubgridBoundary, ink)`, then stroked grid-tier first, subgrid-tier second, then border and hover ring as today. A boundary that is a subgrid line is drawn **only** in the subgrid tier (no double stroke underneath), so its alpha is exactly the one the floor was computed for. Pixel snapping (`+0.5`) is kept.

**6. Axis label step becomes a function of `(cellSize, N)`.**
Extracted as `axisLabelStep(cellSize, n)` in `gridCanvas.ts` (exported for tests): `≥18 → 1`, `≥12 → 2`, else smallest `k·N` with `k·N·cellSize ≥ 20`. At `N = 5` this reproduces the current output for every `cellSize ≥ 4`.

**7. PDF takes `subgridSize` through `ExportOptions`.**
`exportGuidePdf` clamps it with `normalizeSubgridSize` (absent → `5`) and threads it into the three emphasis sites. The worker/export call site passes `state.subgridSize`. Default behaviour is byte-identical to today.

## Risks / Trade-offs

- [Per-frame cost at 96 × 72 Stripes, ~30 k segment evaluations] → measured in a unit micro-benchmark (target < 2 ms on CI); fallback is a per-cell displayed-colour/luminance cache invalidated on `grid` or `completedCells` change.
- [Ink flicker while drag-painting, as edges flip dark↔light] → acceptable and correct (the cell colour itself flips); no animation is applied to lines.
- [Batched `Path2D` unavailable in jsdom tests] → use a single context path per bucket (`beginPath` / `stroke` four times) rather than `Path2D`; jsdom canvas mocks already support that.
- [Exporter default drift] → snapshot/assertion test that `exportGuidePdf` without `subgridSize` emphasises the same cells as before.
- [Old app version opening a record written by the new one] → it ignores the unknown optional field; nothing breaks.

## Migration & Rollback Plan

- No data migration: `subgridSize` is optional everywhere and defaults to `5`.
- Rollback = revert the commit. Records written in the meantime keep an extra field the old reader ignores; `.rgbpencil.json` files with `subgridSize` still pass the old validator (which does not reject unknown keys — verify in task 1.x round-trip test).
