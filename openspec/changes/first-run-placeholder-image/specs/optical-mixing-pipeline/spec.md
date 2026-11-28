## RENAMED Requirements

- FROM: `### Requirement: Image upload, full-canvas drag-and-drop, and built-in sample scenes`
- TO: `### Requirement: Image upload, full-canvas drag-and-drop, and a first-run placeholder image`

## MODIFIED Requirements

### Requirement: Image upload, full-canvas drag-and-drop, and a first-run placeholder image
The application SHALL allow loading any browser-supported image (`image/*`) via the `Upload Image` button or by dragging and dropping a file onto the canvas stage, and SHALL show a single built-in placeholder photograph on an empty canvas so the workspace can be previewed immediately; the placeholder is replaced as soon as the user loads an image of their own.

#### Scenario: Uploading an image replaces the grid and resets completed cells
- **WHEN** the user selects or drops a valid image file onto the canvas stage
- **THEN** the application SHALL downsample and match the uploaded image at the active grid width, preserve its aspect ratio, and clear previous completed cells

#### Scenario: Dropping a non-image file is safely ignored
- **WHEN** the user drops a non-image file (e.g. `.txt` or `.pdf`) onto the canvas stage
- **THEN** the application SHALL ignore the file without crashing or clearing the current grid
