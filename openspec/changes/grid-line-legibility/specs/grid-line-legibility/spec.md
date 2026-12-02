## ADDED Requirements

### Requirement: Adaptive per-segment grid-line ink
In Pixel Grid and Stripes views, every grid line and subgrid line SHALL be drawn as edge segments, one per pair of neighbouring displayed colours, and each segment SHALL use either the dark ink `#171717` or the light ink `#ffffff`, whichever yields the higher *minimum* WCAG 2.x contrast ratio against the displayed colours on both sides of that segment after alpha compositing. The displayed colour SHALL be the colour actually painted next to the segment: the cell colour in Pixel Grid, the adjacent stripe colour in Stripes (the right-hand `B` stripe and left-hand `R` stripe for vertical boundaries; the vertically aligned stripes for horizontal boundaries), and the desaturated grey for completed cells. Segments on the outer edge of the grid SHALL consider only the inner neighbour. Ties SHALL resolve to the dark ink.

#### Scenario: Line over light cells turns dark
- **WHEN** two horizontally adjacent uncompleted cells are both `rgb(240, 240, 240)` in Pixel Grid view
- **THEN** the vertical segment between them SHALL be drawn with the dark ink

#### Scenario: Line over dark cells turns light
- **WHEN** two vertically adjacent uncompleted cells are both `rgb(20, 20, 40)` in Pixel Grid view
- **THEN** the horizontal segment between them SHALL be drawn with the light ink

#### Scenario: Completing a cell re-evaluates its edges
- **WHEN** a dark cell whose four edges use the light ink is marked completed and its displayed colour becomes a grey of luminance above the crossover
- **THEN** on the next frame those four edges SHALL be drawn with the dark ink, and undoing completion SHALL restore the light ink

#### Scenario: Stripes view uses stripe colours, not cell colours
- **WHEN** in Stripes view a cell's `B` stripe is dark, the right neighbour's `R` stripe is dark, and both cells' target colours are light
- **THEN** the vertical segment between the two cells SHALL be chosen against the two dark stripes and therefore use the light ink

### Requirement: Contrast floors and tiered line weights
Grid lines (every cell boundary) and subgrid lines (every `N`-th boundary) SHALL be distinguished by stroke width and ink opacity only, never by hue. Where both neighbours of a segment share the same displayed colour, the composited segment SHALL reach at least `1.7:1` (grid line) or `3:1` (subgrid line) contrast against that colour, for every possible colour. Where the neighbours differ, the boundary is already visible as a colour edge and the ink choice SHALL only maximise the lower of the two contrasts; no floor applies. Subgrid lines SHALL be drawn on top of grid lines, and both SHALL be drawn beneath the outer border and hover ring.

#### Scenario: Floors hold across every grey
- **WHEN** the ink helper is evaluated for both neighbours set to each grey `0…255`
- **THEN** the composited grid-line contrast SHALL be `≥ 1.7:1` and the composited subgrid-line contrast SHALL be `≥ 3:1` for every value

#### Scenario: Mixed-neighbour edges maximise the weaker side
- **WHEN** a segment separates `rgb(0, 0, 0)` and `rgb(255, 255, 255)`
- **THEN** the chosen ink SHALL be the one whose lower contrast of the two sides is higher, and no floor SHALL be asserted

#### Scenario: Subgrid lines are visible over a completed region
- **WHEN** a `10 × 10` block of cells is completed (all displayed as light grey) with subgrid size `5`
- **THEN** the subgrid line through the block SHALL be drawn with the dark ink and SHALL reach `≥ 3:1` against the grey

### Requirement: Batched line rendering
Grid-line and subgrid-line segments SHALL be accumulated into at most one path per (tier, ink) pair and stroked once per path per frame, so a frame issues at most four line `stroke()` calls regardless of grid size.

#### Scenario: Stroke count is independent of grid size
- **WHEN** a `96 × 72` grid is drawn in Stripes view
- **THEN** the grid and subgrid lines SHALL be produced by no more than `4` `stroke()` calls
