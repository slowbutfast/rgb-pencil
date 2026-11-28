## Why

The app opens on a flat procedural scene and offers three "Sample Scenes" chips. The maintainer wants it to open on a real photograph instead, purely as a **placeholder** so the effect can be previewed immediately, with nothing in the UI that names or offers it, and gone as soon as the user loads their own image. The supplied photograph is `3.1 MB`, which the pipeline would shrink to a `512` px working copy anyway.

## What Changes

- Replace the three procedural scenes and their chips with **one bundled placeholder photograph** (the Christmas tree). Delete the procedural generators and the `Sample Scenes` row.
- The placeholder is **ephemeral and unlabeled**: it is not a project, is never saved, does not appear in the project list, creates no database writes, and nothing in the UI mentions a demo, sample, or the tree.
- While it shows, the app is **preview-only**: hover inspection, view modes, Squint, settings, and filters work; marking cells is blocked; `Export project` and `Start new drawing from this image` are unavailable. The inspector hint says to upload an image to start marking cells.
- Any real image (upload, drop, import, or opening a project) **replaces** it. It returns only on startup or after deleting the last project, when no project exists.
- Bundle an optimized derivative (`1024` px long edge, at most `300 KB`) in `src/assets/` with a credit file; do not commit the original. Load it through the existing upload decode path, fetched only when needed and never blocking the shell. A failed load is silent.
- Update the specs that described the old defaults (3 procedural scenes, the `4:3` `56 × 42` default grid, the prototype-parity scenario, first-run project creation, and the fallback after deleting the last project).
- **BREAKING (first-run content)**: the app opens on a portrait photo (`56 × 84` at the default width); first run no longer creates a `Sample scene` project on the first change. Existing projects are unaffected.
- **Not in this change**: more than one placeholder, user-selectable samples, a gallery, or any pipeline change.

## Capabilities

### New Capabilities
- `placeholder-image`: The single bundled placeholder, its ephemeral and unlabeled nature, preview-only behaviour, replacement by real images, lazy silent loading, asset budget, and the meaning of "sample scene" in older specs.

### Modified Capabilities
- `optical-mixing-pipeline`: the upload/drag-drop/built-in scenes requirement is renamed and describes a first-run placeholder.
- `interactive-pixel-grid`: the default-grid scenario no longer assumes a `4:3` default scene.
- `design-language`: the prototype-parity requirement compares the same uploaded image.
- `project-storage`: first run shows a placeholder and creates no project.
- `project-management`: deleting the last project shows the placeholder.

## Impact

- **Modified files**: `src/main.ts`, `src/store/gridStore.ts` (a `placeholder` state, `loadImage` option, async seam, guards), `src/ui/gridCanvas.ts`, `src/ui/inspectorSidebar.ts`, `src/ui/settingsPopover.ts`, `index.html`, `src/engine/sampleScenes.ts` (deleted), tests that use the chips.
- **New files**: `src/ui/placeholderImage.ts`, `src/assets/placeholder.jpg`, `src/assets/CREDITS.md`, `src/ui/__tests__/placeholderImage.test.ts`.
- **Dependencies**: none new.
- **Coupling**: `default-gamut-aware-matching` (planned) edits the same `loadImage` and fallback sites in `gridStore.ts`; either order works, the second should rebase.
- **Rollback**: revert the commit to restore the procedural scenes.
