## MODIFIED Requirements

### Requirement: Optional true-to-scale faint template
When enabled, template pages SHALL draw the grid at the configured cell size in millimetres (`1 mm = 72 / 25.4` PDF points), with each cell split into three equal stripe columns, light-grey stripe guides, a darker outer border, every `N`-th line emphasised (where `N` is the project's subgrid size, default `5`), and a printed scale note. Grids larger than one page SHALL be tiled with `paginateChart` and carry corner registration marks and tile labels.

#### Scenario: Cell width matches configuration
- **WHEN** the template cell size is `6` mm
- **THEN** each drawn cell SHALL be `6 × 72 / 25.4 ≈ 17.01` PDF points wide

#### Scenario: Large grid spans multiple template pages
- **WHEN** a `96 × 72` grid is exported at `6` mm on A4
- **THEN** more than one template page SHALL be produced and each SHALL show registration marks and its tile label

#### Scenario: Template emphasis follows the subgrid size
- **WHEN** a project with subgrid size `4` is exported with the template enabled
- **THEN** template lines after absolute columns and rows `4, 8, 12, …` SHALL be emphasised and the line after column `5` SHALL NOT be

#### Scenario: Template lines fall on the same boundaries as the screen
- **WHEN** a project with the default subgrid size is exported with the template enabled
- **THEN** template lines after absolute columns and rows `5, 10, 15, …` SHALL be emphasised, matching the on-screen subgrid lines (the previous output emphasised the lines after `4, 9, 14, …`)

## ADDED Requirements

### Requirement: Symbol chart emphasis follows the subgrid size
Symbol chart tiles SHALL emphasise the boundaries after every `N`-th absolute column and row, where `N` is the project's subgrid size passed to the exporter (default `5` when absent), so the printed chart groups cells the same way as the on-screen grid.

#### Scenario: Chart emphasis matches the screen
- **WHEN** a project with subgrid size `8` is exported
- **THEN** chart cells in absolute columns `8, 16, …` and rows `8, 16, …` SHALL use the emphasised border and cells in column `5` SHALL NOT

#### Scenario: Exporter default keeps the every-fifth grouping
- **WHEN** `exportGuidePdf` is called without a subgrid size
- **THEN** chart emphasis SHALL fall on every fifth absolute column and row exactly as before
