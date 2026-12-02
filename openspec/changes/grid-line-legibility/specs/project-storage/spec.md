## MODIFIED Requirements

### Requirement: Project record contents
A saved project SHALL consist of a metadata record (`id` as a random UUID, `name`, `createdAt`, `updatedAt`, `schemaVersion`, `pipelineVersion`, `sourceHash`, `cols`, `rows`, `settings`, `completedBits`, `doneCount`, and an optional `subgridSize`) and a separate image record holding the working bitmap as a lossless PNG `Blob` plus a small thumbnail. `settings` SHALL contain `cols`, `contrast`, `dither`, `ditherStrength`, and `paletteId`. `subgridSize` SHALL be an integer `2–16` stored outside `settings`; a record without it, or with an invalid value, SHALL load with subgrid size `5`. Changing `subgridSize` SHALL NOT change `settings`, `sourceHash`, or `pipelineVersion`, and SHALL NOT re-run the matching pipeline. The original uploaded photo SHALL NOT be stored.

#### Scenario: Saved project contains everything needed to restore the grid
- **WHEN** a project with 10 completed cells is saved and then loaded in a fresh session
- **THEN** the restored image, settings, and 10 completed cells SHALL reproduce the same grid and the same completed cells

#### Scenario: Original photo is never stored
- **WHEN** a `4032 × 3024` photo is loaded and saved
- **THEN** the stored image SHALL have its longest edge at most `512` px

#### Scenario: Subgrid size round-trips through storage
- **WHEN** the subgrid size is set to `8`, the autosave flushes, and the project is reopened in a fresh session
- **THEN** the subgrid size SHALL be `8`

#### Scenario: Older records default to five
- **WHEN** a record saved before this change (no `subgridSize`) is opened
- **THEN** the subgrid size SHALL be `5` and the record SHALL open without a schema-version notice

#### Scenario: Changing the subgrid never re-matches
- **WHEN** the subgrid size changes from `5` to `10`
- **THEN** no pipeline job SHALL be dispatched and `sourceHash` SHALL be unchanged
