## Automated Tests

- `npm test` (Vitest unit and UI suite). **Baseline**: branch from `origin/master`; before any edit run the suite and record file and test counts. After this change every pre-existing test must pass, except assertions that name the old chips (`Tree`, `Sunset`, `Orbs`), the `Sample scene` project name, the three-chip count, or the old injected option name `sampleImage`; list each in `verification.md`.
  - **Loader (`src/ui/__tests__/placeholderImage.test.ts`)**:
    - With injected `fetch` and decoder, `loadPlaceholderImage` fetches the asset URL once, passes the decoder a `File` named `placeholder.jpg`, and returns its `SourceImage`; a failed fetch, a non-OK response, and a `null` decode each resolve to `null` without throwing.
  - **Asset (`src/ui/__tests__/placeholderAsset.test.ts`, Node file reads)**:
    - `src/assets/placeholder.jpg` is at most `300 KB`, decodes (`jpeg-js`) to a long edge of at most `1024` px with about a `2:3` aspect; `src/assets/CREDITS.md` exists and names the source.
  - **Store (`src/store/__tests__/placeholder.test.ts`, plus `projectLifecycle.test.ts`)**:
    - `loadImage(image, { placeholder: true })`: `placeholder` is true, `projectId` is null, the project list is empty, a spy database records zero writes, and no same-image offer appears even when a matching project exists.
    - Changing columns, contrast, palette, dither, and filters recomputes the grid but creates no project and schedules no autosave.
    - `toggleCell`/`paintCell` do nothing; `exportProject` and `startNewDrawingFromImage` return `no-project`.
    - A real `loadImage`, `applyLoadedProject`, and `importProject` each set `placeholder` false, and marking then works and lazily creates a project.
    - Fallbacks (delete the last project, project deleted elsewhere) await the seam and show the placeholder unsaved; a `null` or rejecting seam leaves the stage empty with no notice; the deleted-elsewhere notice no longer says `Opened the sample scene`.
    - Resume wins: with a saved project the seam is never called. Both synchronous and asynchronous fakes work.
  - **UI (`src/ui/__tests__/ui.test.ts`, `persistenceUi.test.ts`, new `placeholderUi.test.ts`)**:
    - No `[data-ui="sample"]` elements and no `Sample Scenes` heading; visible text of the shell, Settings, and inspector contains none of `sample`, `demo`, `placeholder`, `Christmas`, `Tree` (case-insensitive) while the placeholder shows.
    - Click, drag, and `Mark Done` do nothing on the placeholder; hover inspection works; the inspector hint and disabled `Mark Done`, `Export project`, and `Start new drawing` are as specified.
    - The shell (top bar, Settings, inspector) is mounted before a deliberately delayed placeholder resolves; uploading while it shows replaces it and re-enables marking.
- `npm run build`: strict TypeScript build passes; `placeholder.jpg` is emitted as a separate hashed asset (not inlined) and the worker chunk is still separate.

## Manual Verification

- **First run**:
  - **WHEN** opening the app in a fresh profile (no saved project) at `1280×800` and `1280×720`
  - **THEN** the shell appears at once, the tree grid appears shortly after and fits without clipping, the Settings popover has no sample row, and nothing on screen mentions a demo, sample, or the tree.
- **Preview behaviour**:
  - **WHEN** hovering cells, switching Pixel Grid, Stripes, and Squint, changing grid width, contrast, and filters, and clicking cells
  - **THEN** everything works except marking, and the inspector hint says to upload an image to start marking cells.
- **Disappears on upload**:
  - **WHEN** uploading an image (and separately dropping one)
  - **THEN** the placeholder is gone, marking works, and reloading resumes the uploaded project, not the placeholder.
- **Not saved**:
  - **WHEN** reloading with no saved project, and checking IndexedDB and the project list
  - **THEN** no project exists and the placeholder shows again.
- **Failure**:
  - **WHEN** blocking the placeholder request and reloading with no saved project
  - **THEN** the empty stage and `Drop any image` prompt show, no error UI appears, and uploading still works.
- **Weight and look**:
  - **WHEN** reading the network panel in a production build and viewing the tree in each view mode
  - **THEN** one image at most `300 KB` is requested at startup and it reads well as stripes; screenshots are saved for maintainer review.
