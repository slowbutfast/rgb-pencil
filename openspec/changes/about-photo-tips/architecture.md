> [!NOTE]
> This document specifies **technical system architecture only** (data flow, storage, APIs, concurrency, state synchronization, and security).
> All visual, aesthetic, and UI design decisions (colors, typography, component styling, responsive layout) must be defined in `design.md`.

## Context

The shell is static markup in `index.html`, and each UI module binds to it through `data-ui` attributes and returns a dispose function (`src/main.ts` mounts them). The stage hint (`data-ui="grid-meta"`) is owned by `topBar.ts` and is hidden when no grid exists. This change adds static guidance and needs no store, pipeline, or storage access.

## System Architecture Diagram

```mermaid
flowchart TD
    Trigger["About button (index.html)"] -->|click| Dlg["mountAboutDialog (src/ui/aboutDialog.ts)"]
    Dlg -->|"hidden=false, focus Close"| Overlay["Overlay + dialog (index.html)"]
    Esc["Escape / backdrop / Close"] --> Dlg
    Dlg -->|"hidden=true, focus About"| Trigger
    Store["gridStore state.grid"] --> Top["topBar render()"]
    Top -->|"grid null: best-photos line"| Hint["stage hint (data-ui=grid-meta)"]
    Top -->|"grid present: existing text"| Hint
```

## Goals / Non-Goals

**Goals:**
- A self-contained dialog module with no state beyond open/closed, fully testable in jsdom.
- Correct modal behaviour: Escape, backdrop, focus move, focus trap, focus return, `aria-*`.
- A best-photos line shown only when no image is loaded.

**Non-Goals:**
- Persisting that the dialog was seen, onboarding flows, analytics, or localisation.
- Any change to the store, engine, worker, storage, or dependencies.

## Technical Decisions

### 1. A plain overlay, not `<dialog>`
- **Decision**: Static markup `div.about-overlay[data-ui="about-overlay"][hidden]` containing `div.about-dialog[role="dialog"][aria-modal="true"][aria-labelledby]`. `mountAboutDialog(root)` toggles `hidden` and `aria-expanded` on the trigger.
- **Rationale**: Native `<dialog>.showModal()` is unavailable in jsdom, so behaviour could not be tested; the overlay matches the other popovers.
- **Alternatives**: Native `<dialog>` (rejected, untestable here); a library (rejected, dependency for one static page).

### 2. Event handling and focus
- **Decision**: One `keydown` listener on `document` while open handles `Escape` (close) and `Tab`/`Shift+Tab` (wrap between the first and last focusable inside the dialog). A `click` listener on the overlay closes only when `event.target === overlay`. Opening stores `document.activeElement` (the trigger), focuses `Close`, and closing restores focus to it. All listeners are removed by the returned dispose function.
- **Rationale**: Avoids stopping propagation (inner clicks never reach the overlay target check) and leaves no listeners behind after dispose.
- **Alternatives**: `inert` on the rest of the page (rejected, uneven support and unnecessary with a focus wrap).

### 3. Hint when no image shows
- **Decision**: In `topBar.ts` `render`, when `grid` is null set `gridMeta.textContent` to the best-photos line and show it; with a grid keep the existing text. The line is a module constant exported for tests.
- **Rationale**: The hint element already exists and is owned by the top bar; no new state.
- **Alternatives**: A new overlay in the stage (rejected, new surface and z-index interplay with the drop overlay).

### 4. Copy lives in markup, hint constant lives in code
- **Decision**: Dialog copy is static HTML in `index.html` (no JS string assembly); only the hint line is a TypeScript constant.
- **Rationale**: Prototype-parity rule: shell markup stays in `index.html`. A test scans both for forbidden words.

## Risks / Trade-offs

- [The dialog opens behind the Settings popover (`z-index: 60`)] → The overlay gets a higher `z-index`, and Settings closes on the outside click that the About button press constitutes.
- [A focus trap that misses a control] → Focusable set is queried at keydown time, and the dialog has only a `Close` button and a link-free body, so the trap is trivially correct; covered by a test.
- [The hint reads as an error on first run] → Plain, neutral phrasing; it is the existing hint slot, same size and colour.
- [Copy drifts and mentions the preview image] → A test reads `index.html` and the hint constant.

## Migration & Rollback Plan

- No data migration. Rollback: revert the commit.

## Open Questions

- None.
