## MODIFIED Requirements

### Requirement: Visual parity with the approved prototype
The production application SHALL reuse the approved prototype's markup and styling (`playgrounds/minimal_grid_playground.html`), split into `index.html` and `src/styles/`, so that its visual output matches the prototype at the same viewport, image, and settings.

#### Scenario: Built app matches the prototype side by side
- **WHEN** the built app and the prototype are opened at `1280×800` with the same image loaded into both (uploaded to each) and default settings
- **THEN** layout, colours, typography, pill chrome, grid, axis labels, inspector, and legend SHALL be visually indistinguishable

#### Scenario: Interaction modules do not generate competing markup
- **WHEN** the UI modules mount
- **THEN** they SHALL bind to existing `index.html` elements through `data-ui` attributes rather than re-creating the shell markup
