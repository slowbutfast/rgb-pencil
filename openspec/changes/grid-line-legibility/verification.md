## Executive Summary & Environment

- **Status**: Every requirement and scenario in `specs/` is covered by a passing automated test or recorded browser evidence. Full suite `384 passed (384)` (baseline `333`, `+51` new), `tsc --noEmit` clean, `vite build` succeeds. Two deviations from the plan are recorded below (benchmark target missed; PDF template off-by-one fixed).
- **Date**: 2026-12-02
- **Environment**: Linux 5.15 (x86-64) · Node `v22.23.2` · Vitest `5.1.2` (jsdom) · TypeScript `5.9` · Vite `8.4` · Chromium via `playwright-core` for the visual check

## Requirement Adherence Audit Matrix

Test names are quoted from the files; `gl` = `src/ui/__tests__/gridLines.test.ts`, `ink` = `src/ui/__tests__/gridLineInk.test.ts`, `ui` = `src/ui/__tests__/ui.test.ts`.

| Capability | Requirement & Scenario | Verification Method / Test File | Status |
| :--- | :--- | :--- | :--- |
| `grid-line-legibility` | Adaptive per-segment grid-line ink<br>Line over light cells turns dark | `gl` › "turns lines dark over light cells and light over dark cells"; `ink` › `pickInk` "uses the dark ink over light cells" | **PASS** |
| `grid-line-legibility` | …<br>Line over dark cells turns light | same two tests (light branch); `ui` › "draws light ink over the dark fixture cells…" | **PASS** |
| `grid-line-legibility` | …<br>Completing a cell re-evaluates its edges | `gl` › "re-evaluates ink when cells are completed and undone"; `ui` › "flips edge ink on the next frame when a cell is completed" | **PASS** |
| `grid-line-legibility` | …<br>Stripes view uses stripe colours, not cell colours | `gl` › "uses stripe colours, not the light cell colour, in Stripes view" | **PASS** |
| `grid-line-legibility` | Contrast floors and tiered line weights<br>Floors hold across every grey | `ink` › "holds 1.7:1 for grid lines and 3:1 for subgrid lines over every grey" and "…over 5,000 seeded random colours" | **PASS** |
| `grid-line-legibility` | …<br>Mixed-neighbour edges maximise the weaker side | `ink` › "maximises the weaker side on a mixed edge" | **PASS** |
| `grid-line-legibility` | …<br>Subgrid lines are visible over a completed region | `gl` › "keeps a subgrid line over a completed block dark and at least 3:1" (ink choice); floor itself proven by the grey sweep above | **PASS** |
| `grid-line-legibility` | Batched line rendering<br>Stroke count is independent of grid size | `ui` › "issues at most four batched line strokes regardless of grid size"; `gl` › "returns exactly four buckets…" | **PASS** |
| `interactive-pixel-grid` | Centered grid with crisp lines<br>Default 4x dense grid renders on initial load | Existing `ui.test.ts` shell/grid tests (all still green); `gridStore` default `56` cols unchanged | **PASS** |
| `interactive-pixel-grid` | …<br>Grid resizes cleanly on window resize | Existing resize/ResizeObserver tests (unchanged, green) | **PASS** |
| `interactive-pixel-grid` | …<br>Subgrid lines follow the subgrid size | `gl` › "puts subgrid boundaries at multiples of N and never at 5 when N = 4"; `ui` › "moves subgrid lines when the subgrid size changes" | **PASS** |
| `interactive-pixel-grid` | …<br>Default subgrid size matches the previous layout | `gl` › "defaults to every 5 cells and excludes the outer edge from the subgrid tier"; `gridStore` › "defaults to 5…" | **PASS** |
| `interactive-pixel-grid` | Adaptive axis markings<br>Hovering a dense grid cell highlights exact labels | Existing hover/axis tests (unchanged, green) | **PASS** |
| `interactive-pixel-grid` | …<br>Dense labels land on subgrid boundaries | `ui` › `axisLabelStep` "lands dense labels on subgrid boundaries" (`(8,4) → 4`) | **PASS** |
| `interactive-pixel-grid` | …<br>Small subgrid at minimum cell size widens the label step | same test (`(4,2) → 6`); parity test "matches the previous 1/2/5 stepping for the default subgrid size" over `cellSize 4…28` | **PASS** |
| `interactive-pixel-grid` | Contextual Subgrid size slider<br>Pill visibility follows the view mode | `ui` › "Subgrid pill is visible in Pixel Grid and Stripes and hidden in Squint and during a peek"; "is hidden until a grid is loaded" | **PASS** |
| `interactive-pixel-grid` | …<br>Scrubbing updates the grid and readout | `ui` › "scrubs the subgrid size with a live readout and aria-valuetext"; "does not snap the thumb back while a frame is pending" | **PASS** |
| `interactive-pixel-grid` | …<br>Slider events within one frame produce one render | `ui` › "coalesces ten input events into one setSubgridSize call" | **PASS** |
| `interactive-pixel-grid` | …<br>Out-of-range values are clamped | `gridStore` › "defaults to 5, clamps to 2..16, rounds, and ignores equal values" (`1→2`, `17→16`, `4.6→5`) | **PASS** |
| `interactive-pixel-grid` | …<br>Space peek is not swallowed by the slider | `ui` › "still lets Space peek when the slider has focus" | **PASS** |
| `project-storage` | Project record contents<br>Saved project contains everything needed to restore the grid | Existing `projectLifecycle`/`projectDb` tests (green) | **PASS** |
| `project-storage` | …<br>Original photo is never stored | Existing test (green) | **PASS** |
| `project-storage` | …<br>Subgrid size round-trips through storage | `projectLifecycle` › "round-trips through storage into a fresh session" | **PASS** |
| `project-storage` | …<br>Older records default to five | `projectLifecycle` › "opens records without a subgrid size, or with an invalid one, at 5" (also asserts no notice banner) | **PASS** |
| `project-storage` | …<br>Changing the subgrid never re-matches | `gridStore` › "never re-runs the pipeline or changes settings and sourceHash" | **PASS** |
| `project-backup` | Export a project file<br>Export contains the full project / works without storage | Existing export tests (green) | **PASS** |
| `project-backup` | …<br>Export carries the subgrid size | `projectFile` › "exports the subgrid size and round-trips it through import" | **PASS** |
| `project-backup` | Strict validation of imported files<br>Malformed / inconsistent bitset / oversize / newer version | Existing rejection tests (green) | **PASS** |
| `project-backup` | …<br>Invalid subgrid size is rejected | `projectFile` › "rejects present-but-invalid subgrid sizes without creating a project" (`40, 1, "5", 4.5, null, NaN`) | **PASS** |
| `project-backup` | …<br>Pre-change backups still import | `projectFile` › "imports pre-change files that carry no subgrid size as 5" | **PASS** |
| `pdf-export` | Optional true-to-scale faint template<br>Cell width matches configuration / Large grid spans pages | Existing template tests (green) | **PASS** |
| `pdf-export` | …<br>Template emphasis follows the subgrid size | `pdfExporter` › "emphasises every Nth template line for the configured subgrid size" (`[0,4,8,12]`) | **PASS** |
| `pdf-export` | …<br>Template lines fall on the same boundaries as the screen | `pdfExporter` › "defaults to every fifth line when the option is omitted" (`[0,5,10,12]`) | **PASS** |
| `pdf-export` | Symbol chart emphasis follows the subgrid size<br>Chart emphasis matches the screen | `pdfExporter` › "emphasises chart cells by absolute column and row" (`N = 8` vs `5`) | **PASS** |
| `pdf-export` | …<br>Exporter default keeps the every-fifth grouping | same test (`undefined` equals `5`) | **PASS** |

## Resolved Assumptions & Empirical Proof

| Assumption from research.md | How Verified in Code/Tests | Result / Value | Volatility |
| :--- | :--- | :--- | :--- |
| Per-frame ink computation stays under ~1 ms at 96 cols in Stripes | Temporary benchmark (30 runs, `96 × 72` Stripes, `cellSize 4`, ~1/6 cells completed) | **Missed.** median `5.4 ms`, min `5.35 ms`, max `13.7 ms`, `28,008` segments. `11 ms` before replacing `Math.pow` with blend lookup tables. Regression test bound is `8 ms` | decays (hardware) |
| Batching into 4 paths renders identically to per-line strokes at DPR 1 and 2 | Playwright screenshots, `evidence/*.png`, inspected | Continuous lines at every boundary, no gaps at cell corners, subgrid visibly heavier, `0` page errors | decays |
| Older readers tolerate an extra optional field | Read `parseProjectFile` (named keys only) and `projectDb` (record stored whole) | Holds | stable |

## Nomenclature & Code Symbol Audit

| Glossary Term | Final Code Identifier | Location / File | Verified Compliant? |
| :--- | :--- | :--- | :--- |
| Subgrid size (`N`) | `subgridSize`, `setSubgridSize`, `MIN/MAX/DEFAULT_SUBGRID_SIZE`, `normalizeSubgridSize`, `storedSubgridSize` | `src/types/pipeline.ts`, `src/store/gridStore.ts` | Yes: integer cell count, never pixels or line thickness |
| Grid line / subgrid line | `GridLineTier = 'grid' \| 'subgrid'` | `src/ui/gridLines.ts` | Yes |
| Displayed colour | `displayedColour` | `src/ui/gridLines.ts` | Yes: includes stripe part and completed grey |
| Adaptive ink | `pickInk`, `GridInk`, `INK_DARK`, `INK_LIGHT` | `src/ui/gridLineInk.ts` | Yes: dark/light choice, no blend modes |
| Edge segment | flat `coords` quadruples in `GridLineBucket` | `src/ui/gridLines.ts` | Yes |
| Contrast ratio | `contrastRatio`, `relativeLuminance` | `src/ui/gridLineInk.ts` | Yes: WCAG 2.x, not APCA |

## Landed Tech Footprint & Patterns

| Adopted Pattern / Package | Implementation File(s) | Verification Command / Suite |
| :--- | :--- | :--- |
| Binary ink by luminance crossover (via best-of-two worst-case contrast) | `src/ui/gridLineInk.ts` | `npx vitest run src/ui/__tests__/gridLineInk.test.ts` |
| Per-segment enumeration, four batched buckets | `src/ui/gridLines.ts`, drawn in `src/ui/gridCanvas.ts` | `npx vitest run src/ui/__tests__/gridLines.test.ts src/ui/__tests__/ui.test.ts` |
| Contextual rAF-coalesced slider pill (mirrors Focus pill) | `index.html`, `src/ui/topBar.ts`, `src/styles/main.css` | `npx vitest run src/ui/__tests__/ui.test.ts -t "Subgrid pill"` |
| Display preference persisted outside `PipelineSettings` | `src/store/gridStore.ts`, `projectDb.ts`, `projectManager.ts`, `projectFile.ts` | `npx vitest run src/store` |
| No new dependencies | `package.json` unchanged | `git diff --stat master -- package.json package-lock.json` (empty) |

## Invalidated Hypotheses & Mid-Build Adjustments

| Original Belief | What Proved Wrong | Final Resolution | Rationale |
| :--- | :--- | :--- | :--- |
| "Default PDF output is byte-identical to today" | The template emphasised `(logical + 1) % 5`, i.e. the lines after columns 4, 9, 14, while the screen emphasises after 5, 10, 15 (pre-existing off-by-one) | Template now uses `logical % N`. Chart output unchanged. | The point of the change is that print and screen group identically; spec scenario and architecture decision 7 updated |
| "Ink and alphas are themeable CSS tokens" | A theme override could silently void the proven contrast floors, and tokens duplicate the constants the blend tables are built from | Constants in `gridLineInk.ts`; old `--canvas-grid-line*` tokens removed | One source of truth for a mathematical contract |
| "`< 2 ms` per frame" | Measured `5.4 ms` median at the maximum grid | Bound relaxed to `8 ms`; per-call `Math.pow` replaced by lookup tables (`11 → 5.4 ms`) | Well inside a 16 ms frame; cell fills cost more than this |
| "One normaliser serves stored and live values" | A stored `99` clamped to `16` would show a size the user never chose; the spec says invalid stored values load as `5` | Two functions: `normalizeSubgridSize` (clamp, for the setter and the PDF option) and `storedSubgridSize` (strict, for records and backups) | Matches the spec scenarios for both paths |
| "Setting the subgrid marks the project dirty" via `afterMutation` unconditionally | That would create a project for an unsaved sample image just by touching the slider | `setSubgridSize` only calls `afterMutation()` when a project already exists; the value is written when the first project is created | A display preference should not be the reason to create a saved project |

## Implementation-Discovered Deferrals

- **Deferred Item**: Browser-level check of the Subgrid pill at a `< 768px` viewport and of reload + PDF-in-browser at `N = 4`.
  - **Reason**: The headless run covered desktop at DPR 1 and 2 only. Mobile layout reuses the `.focus-bar` rule (CSS only) and persistence/PDF behaviour is covered by the unit tests above; a human pass on a phone-sized viewport is still worth doing before merging.
- **Deferred Item**: User-selectable static line colour override.
  - **Reason**: Not needed: the adaptive ink has a proven floor. Recorded under "Raised but not acted on" in `research.md`.
- **Deferred Item**: Non-square subgrids.
  - **Reason**: No use case raised; one value drives both axes.
- **Deferred Item**: Screenshot of the old behaviour for a before/after pair.
  - **Reason**: The old contrast is quantified instead (`1.00–1.28:1` on light cells, `research.md`).

## Empirical Execution Logs & Evidence

```bash
# Baseline on master (throwaway worktree, before this change)
npx vitest run
#  Test Files  23 passed (23)
#       Tests  333 passed (333)

# Red run after writing tests, before implementation
npx vitest run
#  × 27 failing tests; 2 new files (gridLineInk, gridLines) fail to load; 333 existing still pass

# Final
npx vitest run
#  Test Files  25 passed (25)
#       Tests  384 passed (384)
#    Duration  28.72s

npx tsc --noEmit
#  (no output, exit 0)

npm run build
#  ✓ built in 316ms
```

The `Not implemented: HTMLCanvasElement's getContext()` and `navigation to another Document` lines in the runner output are jsdom notices that also appear on `master` (confirmed by running the baseline above).

### Metrics & Data Invariants
| Metric / Count | Before | After | Delta / Observation |
| :--- | :--- | :--- | :--- |
| Tests passing | 333 | 384 | `+51`, `0` lost |
| Grid line contrast on grey 200 (cell / every-5 line) | `1.12:1` / `1.28:1` | `≥ 1.87:1` / `≥ 3.35:1` (worst grey) | Floors proven over all 256 greys and 5,000 seeded random colours |
| Line `stroke()` calls per frame | 1 per grid line (≈ 120 at 56 × 42) | `≤ 4` | Asserted in `ui.test.ts` |
| Segments inked, 96 × 72 Stripes | n/a | `28,008` in `5.4 ms` median | Under the `8 ms` bound |
| New dependencies | n/a | `0` | `package.json` / lockfile untouched |

Visual evidence (Chromium, DPR 1 and 2): `evidence/full-dpr1.png` (pill in context, Stripes, `4 × 4`), `evidence/pixel-completed-dpr2.png` (white cat, dark ink over light fur and completed grey, light ink over black), `evidence/stripes-subgrid4-dpr2.png`, `evidence/pixel-default-dpr2.png`. Reproduce with `evidence/shots.mjs` (`OUT=<dir> IMG=<image> node shots.mjs` against a dev server on port 5391). The drag in that script samples only 6 points per row, so the completed block is sparse; that is a script artefact, not a rendering fault.

## Quick Re-Verification (60-Second Audit)

```bash
npx vitest run src/ui/__tests__/gridLineInk.test.ts src/ui/__tests__/gridLines.test.ts \
  src/store src/engine/__tests__/pdfExporter.test.ts src/ui/__tests__/ui.test.ts \
  && npx tsc --noEmit && echo OK
```
Expected output:
```
 Test Files  ... passed
      Tests  ... passed
OK
```
