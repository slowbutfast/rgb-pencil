## 1. Test Scaffolding (TDD)

- [ ] 1.1 Write failing `src/ui/__tests__/gridLineInk.test.ts`: `pickInk` dark/light/tie/outer-edge/mixed-edge cases, grey + seeded-random floor sweep at `GRID_ALPHA`/`SUBGRID_ALPHA`, and the `96 × 72` Stripes segment-inking micro-benchmark (Adaptive per-segment grid-line ink; Contrast floors)
- [ ] 1.2 Write failing canvas tests in `src/ui/__tests__/ui.test.ts`: subgrid boundaries at multiples of `N`, no double-tier stroke, ≤ 4 line `stroke()` calls, completion flips edge ink, Stripes `B | R` pairing, Squint draws no lines (Batched line rendering; Centered grid with crisp grid lines)
- [ ] 1.3 Write failing `axisLabelStep(cellSize, N)` tests, including parity with today's `1/2/5` output for `N = 5` at every `cellSize 4…28` (Adaptive X and Y axis markings)
- [ ] 1.4 Write failing Subgrid pill tests: visibility per mode/peek/no-grid, rAF coalescing to one `setSubgridSize`, readout + `aria-valuetext`, Space peek with slider focused (Contextual Subgrid size slider)
- [ ] 1.5 Write failing store tests: `setSubgridSize` clamp/round/no-op, dirty + autosave, no pipeline dispatch, read-only no-write (Contextual Subgrid size slider; Project record contents)
- [ ] 1.6 Write failing storage and backup tests: save/load round trip, legacy record → `5`, export field, strict import rejection of `40`/`1`/`"5"`/`4.5`, pre-change fixture → `5` (Project record contents; Export a project file; Strict validation)
- [ ] 1.7 Write failing PDF tests: chart + template emphasis at `N = 4`, default unchanged when option omitted (Optional template; Symbol chart emphasis)

## 2. Ink Helpers and Shared Normalisation

- [ ] 2.1 Add `src/ui/gridLineInk.ts` with `relativeLuminance`, `contrastRatio`, `pickInk`, ink constants and tier alphas (`0.40` / `0.80`) built on `srgbToLinear`
- [ ] 2.2 Add `normalizeSubgridSize` (integer clamp `2–16`, non-number → `5`) and `MIN/MAX/DEFAULT_SUBGRID_SIZE` to `src/types/pipeline.ts`

## 3. Store and Persistence

- [ ] 3.1 Add `subgridSize` to `GridStoreState` and `setSubgridSize` to the store API, wired to the existing dirty/autosave hook; initialise from the opened project
- [ ] 3.2 Add optional `subgridSize` to `ProjectRecord`; write it on save, normalise on load; no `SCHEMA_VERSION` bump
- [ ] 3.3 Add `subgridSize` to `.rgbpencil.json` export; strict validation on import with `5` when absent

## 4. Canvas Rendering

- [ ] 4.1 Refactor `desaturate` to return `Rgb` and add `displayedColour(cellIndex, part, mode, done)` shared by `drawCell` and line enumeration
- [ ] 4.2 Replace the two full-line passes with per-segment enumeration into four bucketed paths (tier × ink); subgrid boundaries only in the subgrid tier; `1px`/`2px` subgrid width by `cellSize`; keep border and hover ring order
- [ ] 4.3 Extract and export `axisLabelStep(cellSize, N)` and use it in `drawAxes`
- [ ] 4.4 Replace `--canvas-grid-line*` tokens with ink/alpha tokens in `tokens.css` and `readTheme()` (constants as fallbacks)

## 5. Subgrid Pill UI

- [ ] 5.1 Add `[data-ui="subgrid-bar"]` markup to `index.html` (label, `[data-ui="subgrid-input"]` range `2–16` step `1`, readout)
- [ ] 5.2 Wire rAF-coalesced input, readout, `aria-valuetext`, and mode/peek/no-grid visibility in `src/ui/topBar.ts`, mirroring `onFocusInput`
- [ ] 5.3 Style `.subgrid-bar` / `.subgrid-input` / readout in `main.css` sharing the `.focus-bar` rules, including the `< 768px` rule and `≥ 44px` thumb hit area

## 6. PDF Export

- [ ] 6.1 Add `subgridSize?` to `ExportOptions`, normalise it, and replace the three `% 5` emphasis sites in `pdfExporter.ts`
- [ ] 6.2 Pass `state.subgridSize` from the export call site

## 7. Verification & Empirical Audit

- [ ] 7.1 Run `npm test` and `npx tsc --noEmit`; confirm all new and existing tests pass and record pass counts
- [ ] 7.2 Run the manual checks in `tests.md` (light image, completed block, Stripes, slider desktop/mobile, reload + PDF, DPR 1/2 screenshots) and save screenshots under `evidence/`
- [ ] 7.3 Resolve or move the research.md "Unverified assumptions" (benchmark result, batching parity, old-reader tolerance) into Verified facts or Superseded claims
- [ ] 7.4 Populate `verification.md` with the Requirement Adherence Audit Matrix, resolved assumptions, and verbatim execution logs
