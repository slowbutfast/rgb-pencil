## Overview

Two small visual additions, built from existing tokens and component patterns. No new colours, fonts, or tokens.

### About button
- A `.btn` labelled `About` placed after `Settings` in the right pill group, separated by the existing `.divider`. `title="About this tool and which photos work best"`. At phone width it keeps `min-height: var(--touch-min)` like its neighbours.

### Dialog
- **Backdrop**: fixed, full-viewport, `rgba(23, 23, 23, 0.32)` (the `--ink` hue at low alpha, defined once as a local custom property `--about-backdrop`), `z-index: 80` (above the Settings popover at `60`). Centered content with `var(--space-md)` page padding.
- **Panel**: `background: var(--surface)`, `border: 1px solid var(--line)`, `border-radius: var(--radius-xl)`, `box-shadow: var(--shadow-popover)`, `width: min(520px, 100%)`, `max-height: calc(100dvh - 2 * var(--space-md))`, `overflow-y: auto`, `padding: var(--space-lg)`.
- **Header**: title `About RGB Pencil Grid` in `--font-sans` 600, `1.05rem`, `--ink`; a `Close` `.btn` at the right.
- **Sections** (each: an uppercase `0.68rem` `--ink-faint` label in the style of `.sidebar-label`, then body text `0.85rem / 1.55` `--ink-soft`): `What this does`, `Photos that work best`, `Photos that are harder`, `Tips`. Lists use plain bullets with `var(--space-sm)` gaps; emphasised phrases use `--ink` weight 500.
- **Behaviour**: no animation beyond an opacity fade of `150ms` (the existing menu timing) that respects `prefers-reduced-motion`.

### Top bar after the removal
- The right pill reads `Pixel Grid ▾ | Settings | About`, with the existing dividers. The `Export PDF` button (and its `Exporting…` state) is gone, so there is no trailing control; no spacing token changes.
- The Settings popover loses the Page Size selector, `Include faint template`, and Template Cell Size rows; the remaining rows keep their order and spacing, so the popover is shorter.
- The quiet inline export-error line no longer exists; the pipeline-error line and banners are unchanged.

### Best-photos hint
- Reuses `.corner-hint` exactly (`0.72rem`, `--ink-faint`, bottom-left). Hidden on phone width like today; the About button covers phones.

### Copy (final)
- **Hint**: `Drop any image to begin · Best: high contrast, saturated colour, a bold subject`
- **What this does**: `Your photo becomes a grid of cells. Each cell is three stripes — red, green, and blue — shaded in one of five states with coloured pencils. Side by side, the stripes blend optically into the cell's colour.`
- **Works best**: `High contrast`, `Saturated colour (warm yellows and oranges, bright primaries)`, `A bold, simple silhouette`, `A dark or plain background — a lit subject on black is ideal`
- **Harder**: `Soft mid-tone gradients such as skin, fur, or overcast sky come out muddy`, `Fine detail such as faces, whiskers, or text is averaged away at the default grid width`
- **Tips**: `Raise Contrast Boost for flat photos`, `Crop tight on the subject`, `Switch to Squint to judge the result before you start drawing`, `A wider grid keeps more detail but means more cells to draw, and it locks once you mark your first cell`
