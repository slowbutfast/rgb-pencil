## MODIFIED Requirements

### Requirement: Preview-only gating while filters are active
While any filter differs from its default (`filtersActive`), the application SHALL block every completion path (click, drag-paint, and the touch `Mark Done / Undo` button, which SHALL render disabled), and SHALL show one dismissible quiet banner reading that filters are experimental, preview-only, and reset on reload. Inspector hover and touch inspection SHALL keep working and the inspector hint SHALL read `Experimental filters — clicks inspect only`. Squint and Stripes views SHALL work normally.

#### Scenario: Completion is blocked
- **WHEN** a filter is active and the user clicks, drags over, or taps `Mark Done` for a cell
- **THEN** the completed set and progress counter SHALL be unchanged

#### Scenario: Inspection stays live
- **WHEN** a filter is active and the pointer hovers cell `(12, 8)`
- **THEN** the inspector SHALL show `X12, Y8` and the post-filter `Target` swatch
