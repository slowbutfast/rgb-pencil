## 1. Test Scaffolding (TDD)

- [x] 1.1 Write failing `src/ui/__tests__/gridLineInk.test.ts`: `pickInk` dark/light/tie/outer-edge/mixed-edge cases, grey + seeded-random floor sweep at `GRID_ALPHA`/`SUBGRID_ALPHA`, (Adaptive per-segment grid-line ink; Contrast floors)
- [x] 1.2 Write failing canvas tests in `src/ui/__tests__/ui.test.ts`: subgrid boundaries at multiples of `N`, no double-tier stroke, ≤ 4 line `stroke()` calls, completion flips edge ink, Stripes `B | R` pairing, Squint draws no lines (Batched line rendering; Centered grid with crisp grid lines)
- [x] 1.3 Write failing `axisLabelStep(cellSize, N)` tests, including parity with today's `1/2/5` output for `N = 5` at every `cellSize 4…28` (Adaptive X and Y axis markings)
- [x] 1.4 Write failing Subgrid pill tests: visibility per mode/peek/no-grid, rAF coalescing to one `setSubgridSize`, readout + `aria-valuetext`, Space peek with slider focused (Contextual Subgrid size slider)
- [x] 1.5 Write failing store tests: `setSubgridSize` clamp/round/no-op, dirty + autosave, no pipeline dispatch, read-only no-write (Contextual Subgrid size slider; Project record contents)
- [x] 1.6 Write failing storage and backup tests: save/load round trip, legacy record → `5`, export field, strict import rejection of `40`/`1`/`"5"`/`4.5`, pre-change fixture → `5` (Project record contents; Export a project file; Strict validation)

## 2. Ink Helpers and Shared Normalisation

- [x] 2.1 Add `src/ui/gridLineInk.ts` with `relativeLuminance`, `contrastRatio`, `pickInk`, ink constants and tier alphas (`0.40` / `0.80`) built on `srgbToLinear`
- [x] 2.2 Add `normalizeSubgridSize` (integer clamp `2–16`, non-number → `5`) and `MIN/MAX/DEFAULT_SUBGRID_SIZE` to `src/types/pipeline.ts`

## 3. Store and Persistence

- [x] 3.1 Add `subgridSize` to `GridStoreState` and `setSubgridSize` to the store API, wired to the existing dirty/autosave hook; initialise from the opened project
- [x] 3.2 Add optional `subgridSize` to `ProjectRecord`; write it on save, normalise on load; no `SCHEMA_VERSION` bump
- [x] 3.3 Add `subgridSize` to `.rgbpencil.json` export; strict validation on import with `5` when absent

## 4. Canvas Rendering

- [x] 4.1 Refactor `desaturate` to return `Rgb` and add `displayedColour(cellIndex, part, mode, done)` shared by `drawCell` and line enumeration
- [x] 4.2 Replace the two full-line passes with per-segment enumeration into four bucketed paths (tier × ink); subgrid boundaries only in the subgrid tier; `1px`/`2px` subgrid width by `cellSize`; keep border and hover ring order
- [x] 4.3 Extract and export `axisLabelStep(cellSize, N)` and use it in `drawAxes`
- [x] 4.4 Remove the `--canvas-grid-line*` tokens from `tokens.css` and `readTheme()`; inks and alphas live as constants in `gridLineInk.ts` (themeable tokens would be a second source of truth for the contrast floors)

## 5. Subgrid Pill UI

- [x] 5.1 Add `[data-ui="subgrid-bar"]` markup to `index.html` (label, `[data-ui="subgrid-input"]` range `2–16` step `1`, readout)
- [x] 5.2 Wire rAF-coalesced input, readout, `aria-valuetext`, and mode/peek/no-grid visibility in `src/ui/topBar.ts`, mirroring `onFocusInput`
- [x] 5.3 Style `.subgrid-bar` / `.subgrid-input` / readout in `main.css` sharing the `.focus-bar` rules, including the `< 768px` rule and `≥ 44px` thumb hit area

## 6. Review Patch (PATCH-01)

- [x] 6.1 Rebase onto `master` after the PDF export removal (`da655ad`) and drop every PDF piece: `ExportOptions.subgridSize`, `pdfExporter.ts` edits, PDF tests, the export pass-through in `topBar.ts`, and `specs/pdf-export/`
- [x] 6.2 Add `createGridLineCache` so hover-only redraws reuse the line buckets; use it in `gridCanvas.ts`
- [x] 6.3 Replace the wall-clock benchmark test with deterministic cache-hit / cache-miss tests
- [x] 6.4 Correct the stale token comment in `gridLineInk.ts` and the PDF references across the change artifacts

## 7. Verification & Empirical Audit

- [x] 7.1 Run `npm test` and `npx tsc --noEmit`; confirm all new and existing tests pass and record pass counts
- [x] 7.2 Run the manual checks in `tests.md` (light image, completed block, Stripes, slider, DPR 1/2 screenshots) and save screenshots under `evidence/` (the mobile-viewport check is covered by CSS reuse and unit tests only; see verification.md deferrals)
- [x] 7.3 Resolve or move the research.md "Unverified assumptions" (benchmark result, batching parity, old-reader tolerance) into Verified facts or Superseded claims
- [x] 7.4 Populate `verification.md` with the Requirement Adherence Audit Matrix, resolved assumptions, and verbatim execution logs
