## MODIFIED Requirements

### Requirement: Centered contrast-boosted pixel grid with crisp grid lines
The application SHALL render the downsampled, contrast-boosted logical pixel grid centered on the blank canvas stage using a `devicePixelRatio`-scaled HTML5 `<canvas>`, with crisp `1px` grid lines between every cell, emphasized subgrid lines every `N` cells counted from the top-left grid origin (where `N` is the project's subgrid size, default `5`), and a dark `1.25px` outer border. Grid and subgrid line colours SHALL follow `grid-line-legibility`.

#### Scenario: Default 4x dense grid renders on initial load
- **WHEN** the application loads with the default 4:3 sample scene
- **THEN** the grid SHALL default to `56` logical pixel columns wide (`56 × 42 = 2,352` logical pixels, `7,056` stripe segments) and fit proportionally within the available canvas stage without clipping

#### Scenario: Grid resizes cleanly on window resize
- **WHEN** the browser viewport is resized
- **THEN** the canvas cell size and backing store SHALL recalculate smoothly to keep the entire grid and axes crisp and centered

#### Scenario: Subgrid lines follow the subgrid size
- **WHEN** the subgrid size is `4` on a `56 × 42` grid
- **THEN** subgrid lines SHALL be drawn after columns `4, 8, …, 52` and rows `4, 8, …, 40`, and no subgrid line SHALL be drawn after column `5`

#### Scenario: Default subgrid size matches the previous layout
- **WHEN** a project has no stored subgrid size
- **THEN** subgrid lines SHALL be drawn every `5` cells

### Requirement: Adaptive X and Y axis markings with active coordinate highlight
The grid SHALL display 1-based X-axis column numbers along the top edge and Y-axis row numbers along the left edge with tick marks, adapting label spacing for dense grids so labels never overlap, while always bolding and highlighting the exact hovered `(X, Y)` coordinate and tick. The label step SHALL be `1` when the cell size is at least `18px`, `2` when it is at least `12px`, and otherwise the smallest multiple of the subgrid size `N` whose on-screen spacing is at least `20px`.

#### Scenario: Hovering a dense grid cell highlights its exact X and Y axis labels
- **WHEN** the user hovers over logical pixel `(23, 17)` on a `56 × 42` grid
- **THEN** the X-axis SHALL bold `23` with a darker tick mark, the Y-axis SHALL bold `17` with a darker tick mark, and adjacent non-hovered labels that would collide SHALL be suppressed

#### Scenario: Dense labels land on subgrid boundaries
- **WHEN** the cell size is `8px` and the subgrid size is `4`
- **THEN** axis labels SHALL appear every `4` cells (`32px` apart) and coincide with subgrid lines

#### Scenario: Small subgrid at minimum cell size widens the label step
- **WHEN** the cell size is `4px` and the subgrid size is `2`
- **THEN** the label step SHALL be `6` cells (`24px`), the smallest multiple of `2` spanning at least `20px`

## ADDED Requirements

### Requirement: Contextual Subgrid size slider
When the effective view mode is `Pixel Grid` or `Stripes` and a grid is loaded, the application SHALL display a floating Subgrid pill (`[data-ui="subgrid-bar"]`) at the bottom-center of the stage containing a range input (`[data-ui="subgrid-input"]`, `min 2`, `max 16`, `step 1`) and a live readout of the form `5 × 5`. The input SHALL carry `aria-label="Subgrid size"` and `aria-valuetext` of the form `5 cells`. Slider `input` events SHALL be coalesced through `requestAnimationFrame` so several events within one frame produce one redraw using the last value. The pill SHALL be hidden in `Squint` mode and during a transient Spacebar peek, where the Focus pill or no pill is shown instead. Changing the value SHALL update the subgrid size immediately and mark the project dirty for the existing debounced autosave; in a read-only tab it SHALL still redraw locally but SHALL NOT write.

#### Scenario: Pill visibility follows the view mode
- **WHEN** `viewMode` is `'grid'` or `'stripes'` and no peek is active
- **THEN** `[data-ui="subgrid-bar"]` SHALL be visible and `[data-ui="focus-bar"]` SHALL be hidden
- **WHEN** `viewMode` is `'squint'` or a Spacebar peek is active
- **THEN** `[data-ui="subgrid-bar"]` SHALL be hidden

#### Scenario: Scrubbing updates the grid and readout
- **WHEN** the user drags the slider from `5` to `8`
- **THEN** the readout SHALL show `8 × 8`, `aria-valuetext` SHALL be `8 cells`, and subgrid lines SHALL be redrawn every `8` cells

#### Scenario: Slider events within one frame produce one render
- **WHEN** 10 `input` events fire before the next animation frame
- **THEN** the store SHALL receive exactly one `setSubgridSize` call, with the last value

#### Scenario: Out-of-range values are clamped
- **WHEN** `setSubgridSize` is called with `1`, `17`, or `4.6`
- **THEN** the stored subgrid size SHALL be `2`, `16`, and `5` respectively

#### Scenario: Space peek is not swallowed by the slider
- **WHEN** the slider has keyboard focus and the user holds `Space`
- **THEN** the Squint peek SHALL engage exactly as it does for the Focus slider (range inputs are not text-entry targets)
