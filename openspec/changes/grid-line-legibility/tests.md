## Automated Tests

- `npx vitest run src/ui/__tests__/gridLineInk.test.ts`: `pickInk` returns dark over `rgb(240,240,240)` pairs and light over `rgb(20,20,40)` pairs; ties resolve to dark; `null` second neighbour (outer edge) uses only the inner colour; mixed black/white edge picks the ink with the higher *minimum* contrast. Floor sweep: for every grey `0…255` and a seeded sample of 5,000 random sRGB colours as uniform neighbours, composited contrast is `≥ 1.7:1` at `GRID_ALPHA` and `≥ 3:1` at `SUBGRID_ALPHA`. Micro-benchmark: enumerating and inking all `28,008` segments of a `96 × 72` Stripes grid stays under an `8 ms` median (observed `5.4 ms`; the original `2 ms` aim was missed and is not a requirement).
- `npx vitest run src/ui/__tests__/ui.test.ts`: (canvas mocked) subgrid boundaries land at multiples of `N` for `N ∈ {2, 4, 5, 16}` and never at `5` when `N = 4`; no boundary is stroked in both tiers; ≤ `4` line `stroke()` calls per frame on a `96 × 72` grid; completing a dark cell flips its edges to dark ink on the next frame and undo flips them back; Stripes vertical edges use the `B | R` stripe colours; Squint draws no grid lines. `axisLabelStep(cellSize, N)` matches today's `1/2/5` output for `N = 5` at every `cellSize 4…28`, returns `4` for `(8, 4)` and `6` for `(4, 2)`.
- `npx vitest run src/ui/__tests__/ui.test.ts -t "Subgrid pill"`: pill visible in grid/stripes, hidden in squint, during Space peek and with no grid; 10 `input` events in one frame → one `setSubgridSize` call with the last value; readout `8 × 8` and `aria-valuetext="8 cells"`; holding Space with the slider focused still engages the peek.
- `npx vitest run src/store/__tests__/gridStore.test.ts`: `setSubgridSize` clamps `1 → 2`, `17 → 16`, rounds `4.6 → 5`, no-ops on equal value; marks dirty and triggers autosave; never dispatches a pipeline job or changes `sourceHash`; read-only tab updates state without writing.
- `npx vitest run src/store/__tests__/projectDb.test.ts src/store/__tests__/projectLifecycle.test.ts`: `subgridSize: 8` survives save → fresh-session load; a record without the field (and one with `"abc"` / `99`) loads as `5` with no schema notice.
- `npx vitest run src/store/__tests__/projectFile.test.ts`: export includes `subgridSize`; round trip preserves it; import rejects `40`, `1`, `"5"`, `4.5`; a pre-change fixture without the field imports as `5`.
- `npx vitest run src/engine/__tests__/pdfExporter.test.ts`: with `subgridSize: 4` the chart and template emphasise absolute columns/rows `4, 8, …` and not `5`; with the option omitted, emphasis matches the previous every-5 output.
- `npm test && npx tsc --noEmit`: full regression suite and type check stay green.

## Manual Verification

- **Legibility over light and completed regions**:
  - **WHEN** a mostly-white image is loaded (e.g. the `white_cat.jpg` fixture) in Pixel Grid, then a `10 × 10` block is drag-completed
  - **THEN** grid lines are visibly dark over the light cells and the completed grey block, the subgrid lines are clearly stronger than grid lines, and lines over dark fur are light
- **Stripes view**:
  - **WHEN** switching to Stripes on the same image
  - **THEN** vertical cell boundaries stay distinguishable from the internal R/G/B stripe joins (which have no line), and line ink tracks stripe colours rather than cell averages
- **Slider**:
  - **WHEN** scrubbing the Subgrid pill from `2` to `16` on a `96`-column grid, desktop and a `< 768px` viewport
  - **THEN** lines and axis labels move together without lag, labels never overlap, the pill never overlaps the grid's bottom row or the corner hint, and switching to Squint swaps it for the Focus pill in the same spot
- **Persistence and export**:
  - **WHEN** setting `N = 4`, reloading, then exporting a PDF with the template enabled
  - **THEN** the reloaded grid still shows `4 × 4`, and both the chart pages and template pages emphasise every fourth line
- **DPR crispness**:
  - **WHEN** viewing at DPR 1 and DPR 2 (Playwright screenshots) at `cellSize` 6 and 20
  - **THEN** grid lines are single-device-pixel crisp, `2px` subgrid lines are not blurred across three pixels, and batching produced no missing or doubled segments
