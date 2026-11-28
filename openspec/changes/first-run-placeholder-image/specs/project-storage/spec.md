## MODIFIED Requirements

### Requirement: Resume last project on start
On startup the application SHALL open the most recently opened project if one exists, restoring its image, settings, and completed cells before first render of the grid, and SHALL show the built-in placeholder image (which is never saved as a project) only when no project exists.

#### Scenario: Reload restores the drawing
- **WHEN** the user marks 10 cells done on an uploaded image and reloads the page
- **THEN** the same image, settings, and those 10 cells SHALL be shown without re-uploading

#### Scenario: First run shows the placeholder without creating a project
- **WHEN** no project exists
- **THEN** the placeholder image SHALL show, no project SHALL be created, and nothing SHALL be written to storage until the user loads an image of their own and changes it
