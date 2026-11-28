## MODIFIED Requirements

### Requirement: Project list operations
The Settings popover SHALL contain a Projects section listing saved projects (newest first) with thumbnail, name, `done / total`, and last-updated time, and SHALL support open, rename, and delete. Delete SHALL require explicit confirmation and SHALL remove both the metadata and image records. Opening a project SHALL make it the resume target.

#### Scenario: Opening a project switches the grid
- **WHEN** the user opens a different project from the list
- **THEN** the grid, settings, and completed cells SHALL switch to that project and the previous project SHALL be saved first

#### Scenario: Delete removes all records after confirmation
- **WHEN** the user confirms deleting a project
- **THEN** its metadata and image records SHALL be removed and it SHALL no longer appear in the list

#### Scenario: Cancelled delete keeps the project
- **WHEN** the user cancels the delete confirmation
- **THEN** the project SHALL be unchanged

#### Scenario: Deleting the open project falls back
- **WHEN** the currently open project is deleted
- **THEN** the application SHALL open the next most recent project, or show the built-in placeholder image (unsaved) if none remain
