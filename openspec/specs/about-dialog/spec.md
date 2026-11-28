# about-dialog Specification

## Purpose
Defines the About dialog and the empty-stage hint that tell people what the tool does and which photos work best with it.

## Requirements

### Requirement: About button opens an About dialog
The top bar SHALL contain an `About` button (`data-ui="about-trigger"`) that opens a modal About dialog (`data-ui="about-dialog"`, `role="dialog"`, `aria-modal="true"`, labelled by its title). The dialog SHALL close on the `Escape` key, on a click on the backdrop outside the dialog, and on its `Close` button, and SHALL not close on clicks inside the dialog.

#### Scenario: Opening and closing
- **WHEN** the user presses `About`, then `Escape`
- **THEN** the dialog SHALL open, then close, and the trigger's `aria-expanded` SHALL follow

#### Scenario: Backdrop click closes, inner click does not
- **WHEN** the dialog is open and the user clicks inside the dialog, then on the backdrop
- **THEN** it SHALL stay open after the first click and close after the second

#### Scenario: Closed by default
- **WHEN** the application loads
- **THEN** the dialog SHALL be hidden and SHALL NOT be reachable by keyboard focus

### Requirement: Focus is managed
Opening the dialog SHALL move focus into it (to the `Close` button), `Tab` and `Shift+Tab` SHALL cycle within the dialog while it is open, and closing it SHALL return focus to the `About` button.

#### Scenario: Focus moves in and returns
- **WHEN** the user opens the dialog and closes it
- **THEN** focus SHALL be inside the dialog while open and SHALL return to `About` on close

#### Scenario: Focus stays inside
- **WHEN** focus is on the last focusable control in the dialog and the user presses `Tab`
- **THEN** focus SHALL move to the first focusable control in the dialog

### Requirement: The dialog documents which photos work best
The dialog SHALL explain, in plain language, what the tool does (each cell is three red, green, and blue stripes in five shading states that blend optically), which photos work best (high contrast; saturated colour such as warm yellows, oranges, and bright primaries; a bold simple silhouette; a dark or plain background), which are harder (soft mid-tone gradients such as skin, fur, or overcast sky; fine detail such as faces, whiskers, or text, which is averaged away at the default grid width), and practical tips (raise Contrast Boost for flat photos, crop tight on the subject, check with the Squint view before drawing, and that a wider grid keeps more detail but means more cells and locks once marking begins).

#### Scenario: Guidance sections are present
- **WHEN** the dialog is open
- **THEN** it SHALL contain headed sections for what the tool does, photos that work best, photos that are harder, and tips, each with its content

### Requirement: Best-photos hint when no image is loaded
When no image is showing, the stage hint SHALL be visible and SHALL read a single line that includes `Drop any image` and the best-photos guidance (high contrast, saturated colour, a bold subject). When an image (or the built-in preview image) is showing, the stage hint SHALL be unchanged.

#### Scenario: Hint shows on an empty stage
- **WHEN** no image is loaded (for example the built-in preview image failed to load)
- **THEN** the stage hint SHALL be visible with the best-photos line

#### Scenario: Hint is unchanged once an image shows
- **WHEN** a grid is showing
- **THEN** the stage hint SHALL read the existing `{cols} × {rows} grid (...) · Click (or drag) cells to mark done / undo · Drop any image`

### Requirement: Copy never names the built-in preview image
Neither the dialog, the trigger, nor the hint SHALL contain the words `sample`, `demo`, `placeholder`, `christmas`, or `tree` (case-insensitive, whole word).

#### Scenario: Forbidden words are absent
- **WHEN** the visible text of the shell with the dialog open is read
- **THEN** none of the five words SHALL appear
