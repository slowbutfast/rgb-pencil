## MODIFIED Requirements

### Requirement: Export a project file
The application SHALL export the open project as a file named `<project-name>.rgbpencil.json` containing `format: "rgb-pencil-project"`, `version`, `name`, `createdAt`, `updatedAt`, `pipelineVersion`, `settings`, `cols`, `rows`, `sourceHash`, `subgridSize`, the completed bitset as base64, and the working bitmap PNG as base64. Export SHALL work in memory-only mode.

#### Scenario: Export contains the full project
- **WHEN** the user exports a project with 10 completed cells
- **THEN** the downloaded file SHALL parse as JSON and contain the settings, a bitset decoding to those 10 cells, and a PNG that decodes to the working bitmap

#### Scenario: Export works without storage
- **WHEN** IndexedDB is unavailable and the user exports
- **THEN** the file SHALL still be produced from in-memory state

#### Scenario: Export carries the subgrid size
- **WHEN** the user exports a project whose subgrid size is `4`
- **THEN** the file SHALL contain `subgridSize: 4`

### Requirement: Strict validation of imported files
Import SHALL reject, with a clear message and without touching storage, any file that: exceeds `8 MB`; is not valid JSON; lacks `format: "rgb-pencil-project"`; has a `version` newer than supported; has `cols` outside `16–96` or non-integer `rows` outside `1–512`; has a bitset whose decoded length differs from `ceil(cols × rows / 8)`; has settings outside permitted ranges (contrast `1.0–2.3`, ditherStrength `0–1`, known `paletteId`); has a `subgridSize` that is present but not an integer in `2–16`; or has a bitmap that fails to decode as PNG or whose longest edge exceeds `1024` px. A file without `subgridSize` SHALL import with subgrid size `5`. Import SHALL NOT execute any content from the file.

#### Scenario: Malformed file is rejected cleanly
- **WHEN** the user imports a text file that is not valid JSON
- **THEN** a rejection message SHALL be shown and no project SHALL be created

#### Scenario: Inconsistent bitset is rejected
- **WHEN** a file declares `cols = 56`, `rows = 42` but carries a 10-byte bitset
- **THEN** import SHALL be rejected and storage SHALL be unchanged

#### Scenario: Oversize file is rejected before parsing
- **WHEN** the selected file is larger than `8 MB`
- **THEN** import SHALL be rejected without reading its contents into JSON

#### Scenario: Newer version is refused
- **WHEN** a file has a `version` greater than the supported version
- **THEN** import SHALL be rejected with a message to update the application

#### Scenario: Invalid subgrid size is rejected
- **WHEN** a file contains `subgridSize: 40` or `subgridSize: "5"`
- **THEN** import SHALL be rejected and storage SHALL be unchanged

#### Scenario: Pre-change backups still import
- **WHEN** a file exported before this change (no `subgridSize`) is imported
- **THEN** the new project SHALL open with subgrid size `5`
