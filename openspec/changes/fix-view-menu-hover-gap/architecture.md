> [!NOTE]
> This document specifies **technical system architecture only** (data flow, storage, APIs, concurrency, state synchronization, and security).
> All visual, aesthetic, and UI design decisions (colors, typography, component styling, responsive layout) must be defined in `design.md`.

## Context

The view-mode dropdown is positioned `top: calc(100% + 6px)` below the trigger, with an invisible `::before` bridge (`top: -6px; height: 6px`) so the pointer can cross the gap. Hover open/close is JS-driven in `src/ui/topBar.ts` (`mouseenter` opens, `mouseleave` closes immediately, only on `(hover: hover) and (pointer: fine)` devices). The reproduction (`research.md`) shows the menu closing at `y = 48.00`, a `1px` line under the trigger that the bridge misses.

Constraints: no visual change; no change to click, tap, keyboard, or focus-out behaviour; no new dependencies.

## System Architecture Diagram

```mermaid
flowchart TD
    Ptr["Pointer moves over trigger / bridge / dropdown"] -->|mouseenter| Cancel["cancel close timer; open (hover-capable only)"]
    Ptr -->|mouseleave of .view-mode-menu| Arm["arm 150 ms close timer"]
    Arm -->|fires| Check{"menu.matches(':hover')?"}
    Check -->|yes| Keep["stay open"]
    Check -->|no| Close["setMenuOpen(false)"]
    CSS["--view-menu-gap + --view-menu-border"] --> Offset["dropdown top offset"]
    CSS --> Bridge["::before bridge: top = -(gap + border), height = gap + border"]
    Esc["Escape / option select / outside press / focus-out"] -->|immediate| Close
```

## Goals / Non-Goals

**Goals:**
- No pointer position between trigger and dropdown closes the menu, at any pixel ratio or zoom.
- Forgiving hover intent (`150 ms`) without making the menu feel sticky.

**Non-Goals:**
- Changing the visual gap, the animation, or the touch/keyboard paths.
- A CSS-only hover implementation.

## Technical Decisions

### 1. Derive the bridge from the same variables as the offset
- **Decision**: Define `--view-menu-gap: 6px` and `--view-menu-border: 1px` on `.view-mode-menu`. The dropdown uses `top: calc(100% + var(--view-menu-gap))` and `border: var(--view-menu-border) solid ...`; the bridge uses `top: calc(-1 * (var(--view-menu-gap) + var(--view-menu-border)))` and `height: calc(var(--view-menu-gap) + var(--view-menu-border))`.
- **Rationale**: An absolutely positioned child is placed against its parent's padding box, so a bridge sized to the gap alone ends one border-width short. Sharing the variables makes the two values change together and removes the class of bug.
- **Alternatives**: Hard-coding `7px` (rejected, silently breaks if either value changes); bridge on the menu element (rejected, narrower than the dropdown, leaves diagonal paths uncovered); removing the gap (rejected, visual change).

### 2. Hover intent with re-validation
- **Decision**: `onViewModeMenuLeave` (hover-capable only) arms a `150 ms` timer instead of closing; `onViewModeMenuEnter` clears it; when it fires, the menu closes only if `!viewModeMenu.matches(':hover')` and the menu is still open. The timer is cleared in `setMenuOpen(false)` from any other path and in dispose.
- **Rationale**: Covers diagonal movement, sub-pixel rounding, and any residual uncovered pixel. Re-checking `:hover` guards against a missed `mouseenter` (for example after a layout change under a stationary pointer).
- **Alternatives**: Longer delays (rejected, feels sticky); no re-check (rejected, a stale timer could close a menu the pointer is on).

## Risks / Trade-offs

- [Delay makes the menu linger `150 ms` after the pointer leaves] → Short enough to be imperceptible as lag; Escape, selection, outside press, and focus-out stay immediate.
- [Timer leaks after dispose or after a non-hover close] → Cleared in `setMenuOpen(false)` and in dispose; covered by a fake-timer test.
- [Other browsers round the bridge differently] → The close delay is the safety net; manual pass in Firefox and Safari is listed.

## Migration & Rollback Plan

- Additive CSS and one timer. No data changes. Rollback: revert the commit.

## Open Questions

- None.
