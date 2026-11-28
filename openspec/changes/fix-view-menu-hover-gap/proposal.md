## Why

Resting the pointer in the small gap under the `Pixel Grid ▾` trigger makes the dropdown vanish. Reproduced: a dead `1px` line at `y = 48` (directly under the trigger) is covered by neither the trigger nor the hover bridge, because the bridge is positioned against the dropdown's padding box inside its `1px` border, so it starts at `y = 49` instead of `y = 48`. Browser zoom makes the line wider in device pixels, and the menu closes instantly on `mouseleave`, so there is no forgiveness at all.

## What Changes

- Fix the hover bridge geometry so it spans from the trigger's bottom edge to the dropdown's top border edge, including the border width, driven by shared CSS custom properties for the gap and border.
- Add a `150 ms` close delay on `mouseleave` (hover intent): cancelled if the pointer re-enters, and re-validated against `:hover` before closing.
- No visual change: the gap, spacing, and styling stay as designed.
- Touch and keyboard behaviour unchanged.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
- `interactive-pixel-grid`: adds one requirement (`View menu tolerates pointer travel`) alongside the existing view-mode dropdown requirement; no existing requirement text changes.

## Impact

- **Modified files**: `src/styles/main.css` (bridge and custom properties), `src/ui/topBar.ts` (close delay), `src/ui/__tests__/ui.test.ts` (new timer tests).
- **No new dependencies**, no data or API changes.
- **Rollback**: revert the commit.
