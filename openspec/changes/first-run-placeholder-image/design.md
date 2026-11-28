## Overview

**Status: Non-visual / Backend change.**
No user-facing components, layout, or styling affected.

### Inherited UI surface (removals and one text change)

- **Removed**: the `Sample Scenes` row and its three chips in the Settings popover, and the CSS that only they used. No replacement control is added.
- **Inspector hint** while the placeholder shows: `Preview — upload an image to start marking cells` (existing hint style, no new tokens).
- **Disabled controls** while the placeholder shows (`Export project`, `Start new drawing from this image`, `Mark Done / Undo`) use the existing disabled style.
- **First impression**: the placeholder is a `2:3` portrait, so the grid is `56 × 84` with smaller cells than the old `4:3` default; the existing fit logic handles it. No new tokens, colours, or layout.
