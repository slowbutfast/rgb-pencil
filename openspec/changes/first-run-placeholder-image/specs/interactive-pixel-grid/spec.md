## MODIFIED Requirements

### Requirement: Centered contrast-boosted pixel grid with crisp grid lines
The application SHALL render the downsampled, contrast-boosted logical pixel grid centered on the blank canvas stage using a `devicePixelRatio`-scaled HTML5 `<canvas>`, with crisp `1px` grid lines between every cell, emphasized reference lines every 5 cells, and a dark `1.25px` outer border.

#### Scenario: Default 4x dense grid renders on initial load
- **WHEN** the application loads with the built-in placeholder photograph (a `683 × 1024` portrait)
- **THEN** the grid SHALL default to `56` logical pixel columns wide with aspect-preserving rows (`56 × 84 = 4,704` logical pixels, `14,112` stripe segments) and fit proportionally within the available canvas stage without clipping

#### Scenario: A 4:3 image keeps the 56 × 42 grid
- **WHEN** a `4:3` image is loaded at the default width
- **THEN** the grid SHALL be `56 × 42 = 2,352` logical pixels (`7,056` stripe segments)

#### Scenario: Grid resizes cleanly on window resize
- **WHEN** the browser viewport is resized
- **THEN** the canvas cell size and backing store SHALL recalculate smoothly to keep the entire grid and axes crisp and centered
