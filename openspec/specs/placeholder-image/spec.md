# placeholder-image Specification

## Purpose
Defines the single built-in placeholder photograph shown on an empty canvas: an unlabeled, unsaved, preview-only image that disappears as soon as the user loads their own.

## Requirements

### Requirement: One bundled placeholder photograph
The application SHALL bundle exactly one placeholder image, a photograph of a lit Christmas tree, stored as an optimized derivative at `src/assets/placeholder.jpg` with a long edge of at most `1024` px and a file size of at most `300 KB`. The original photograph SHALL NOT be committed. `src/assets/CREDITS.md` SHALL record its source (Pexels, photographer `tvoyasasha`, photo `6313915`), licence status, and the processing applied. The procedural scenes (`Tree`, `Sunset`, `Orbs`) and their generator code SHALL be removed, and no other built-in scene SHALL exist.

#### Scenario: Asset respects the budget
- **WHEN** `src/assets/placeholder.jpg` is inspected
- **THEN** it SHALL be at most `300 KB` and at most `1024` px on its long edge, and `CREDITS.md` SHALL exist and name its source

#### Scenario: Procedural scenes are gone
- **WHEN** the source tree is searched for the sample scene generators and for `Sunset` and `Orbs`
- **THEN** none SHALL remain

### Requirement: The placeholder is never named or offered in the UI
Nothing in the interface SHALL mention, label, or offer the placeholder: there SHALL be no sample or demo chips (the `Sample Scenes` row and its `data-ui="sample"` buttons are removed), no banner or notice that refers to it, and no project name for it. Existing generic prompts such as `Drop any image` SHALL be unchanged.

#### Scenario: No sample controls exist
- **WHEN** the shell is mounted
- **THEN** no element with `data-ui="sample"` and no `Sample Scenes` heading SHALL exist

#### Scenario: No visible text names it
- **WHEN** the placeholder is showing and the visible text of the shell, Settings, and inspector is read
- **THEN** it SHALL contain none of `sample`, `demo`, `placeholder`, `Christmas`, or `Tree` (case-insensitive)

### Requirement: The placeholder is ephemeral and never saved
The placeholder SHALL NOT be a project: showing it SHALL NOT create a project, SHALL NOT write to IndexedDB or any storage, SHALL NOT start autosave, and SHALL NOT appear in the project list. Changing grid width, contrast, palette, dithering, or filters while it shows SHALL recompute the displayed grid but SHALL NOT create a project or write anything.

#### Scenario: First run creates no project
- **WHEN** the application starts with no saved project
- **THEN** the placeholder SHALL show, `projectId` SHALL be `null`, the project list SHALL be empty, and zero database writes SHALL have occurred

#### Scenario: Settings changes stay ephemeral
- **WHEN** the user changes the grid width, contrast, palette, or dithering while the placeholder shows
- **THEN** the grid SHALL update and no project SHALL be created and no write SHALL occur

#### Scenario: Reload shows it again
- **WHEN** the page is reloaded with no saved project
- **THEN** the placeholder SHALL show again with default settings

### Requirement: While showing, the app is a preview
While the placeholder shows, hover and touch inspection, view modes (Pixel Grid, Stripes, Squint), settings, and filters SHALL work normally. Marking cells (click, drag-paint, the touch `Mark Done / Undo` button, and the store's cell toggles) SHALL be blocked, `Export project` and `Start new drawing from this image` SHALL be unavailable, and the inspector hint SHALL read `Preview — upload an image to start marking cells`.

#### Scenario: Marking is blocked
- **WHEN** the placeholder shows and the user clicks, drags over, or taps `Mark Done` for a cell
- **THEN** the completed set and progress counter SHALL be unchanged

#### Scenario: Inspection and views still work
- **WHEN** the placeholder shows and the pointer hovers cell `(12, 8)` and the user switches to Squint
- **THEN** the inspector SHALL show `X12, Y8` and the Squint preview SHALL render

#### Scenario: Project actions are unavailable
- **WHEN** the placeholder shows
- **THEN** `Export project` and `Start new drawing from this image` SHALL be disabled

### Requirement: Any real image replaces the placeholder
Loading an image of the user's own (upload, drag and drop, importing a project file, or opening a saved project) SHALL replace the placeholder immediately and permanently for that session: the app SHALL then behave as for any image (a project is created on the first change, same-image detection applies, marking works). The placeholder SHALL show again only on startup or after the last project is deleted, when no project exists.

#### Scenario: Upload replaces it
- **WHEN** the user uploads an image while the placeholder shows
- **THEN** the grid SHALL be computed from the upload, marking SHALL work, and the placeholder SHALL no longer be displayed

#### Scenario: Opening a project replaces it
- **WHEN** the user opens a saved project while the placeholder shows
- **THEN** the project's grid and cells SHALL be shown and the placeholder SHALL be gone

#### Scenario: Deleting the last project brings it back
- **WHEN** the last saved project is deleted
- **THEN** the placeholder SHALL show again, unsaved and unlabeled

### Requirement: Loading is lazy, non-blocking, and silent on failure
The application SHALL mount the interface without waiting for the placeholder to download. At startup it SHALL request the placeholder only when no project is resumed, and SHALL decode it through the same path as an uploaded file. If it cannot be fetched or decoded, the application SHALL show nothing special (the empty stage and its existing prompts), SHALL NOT raise any error message that mentions it, SHALL NOT throw, and SHALL remain fully usable through upload and drag and drop.

#### Scenario: Shell appears before the image arrives
- **WHEN** the placeholder is slow to load
- **THEN** the top bar, Settings, and inspector SHALL be mounted and interactive before the grid appears

#### Scenario: Resume wins and costs nothing
- **WHEN** a saved project exists
- **THEN** it SHALL be resumed and the placeholder SHALL NOT be requested

#### Scenario: Failure is silent and recoverable
- **WHEN** the placeholder request fails
- **THEN** no error UI SHALL appear, no exception SHALL escape, and uploading an image SHALL still work

### Requirement: "Sample scene" in earlier specs means the placeholder
Wherever earlier requirements refer to "the sample scene", they SHALL be read as this placeholder image.

#### Scenario: Older wording resolves to the placeholder
- **WHEN** an earlier requirement says the sample scene shows when no project exists
- **THEN** the placeholder SHALL show and no project SHALL be created
