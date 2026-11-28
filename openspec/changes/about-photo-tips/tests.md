## Automated Tests

- `npm test` (Vitest unit and UI suite). **Baseline**: branch from `origin/master` (27 files, 363 tests). Every pre-existing test must still pass; any assertion that changes (for example one expecting the stage hint hidden with no grid) is listed in `verification.md` with the reason.
  - **Dialog (`src/ui/__tests__/aboutDialog.test.ts`)**:
    - Hidden by default; `About` opens it (`aria-expanded` true, `role="dialog"`, `aria-modal`, labelled by the title); `Escape`, `Close`, and a backdrop click close it; a click inside does not.
    - Focus moves to `Close` on open and returns to `About` on close; `Tab` on the last control wraps to the first and `Shift+Tab` on the first wraps to the last.
    - Contains the four headed sections with their key phrases (`High contrast`, `Saturated`, `silhouette`, `mid-tone`, `Squint`).
    - After dispose, `Escape` and the trigger click do nothing and no listeners remain (spy on `removeEventListener` calls).
  - **Hint (`src/ui/__tests__/ui.test.ts` or `aboutDialog.test.ts`)**:
    - With no grid the stage hint is visible and contains `Drop any image` and the best-photos line; with a grid it equals the existing text.
  - **Copy guard**:
    - The visible text of the shell with the dialog open, and the hint constant, contain none of `sample`, `demo`, `placeholder`, `christmas`, `tree` (case-insensitive whole word); the existing `placeholderUi.test.ts` visible-text check still passes with the `About` button present.
  - **PDF removal (`src/ui/__tests__/aboutDialog.test.ts` or `touchAndExport.test.ts`)**:
    - No `[data-ui="export-pdf"]` element exists with or without an image, and no `page-size`, `template-toggle`, `template-mm`, or `template-mm-value` control exists in Settings; the store state has no `exportOptions` key and exposes no `setExportOptions`.
    - Deleted with the feature: `src/engine/__tests__/pdfExporter.test.ts`, `src/engine/__tests__/guideBuilder.test.ts`, the Export PDF button, export options, and `downloadPdf` blocks of `touchAndExport.test.ts`, the export-options case in `gridStore.test.ts`, and the Export PDF assertions in `filtersUi.test.ts`. The touch tests in `touchAndExport.test.ts` stay.
    - `Export project` (`.rgbpencil.json`) behaviour is unchanged (its existing tests still pass).
  - **Repo guard**: a search of `src` and `package.json` finds no `pdf-lib`, `exportGuidePdf`, `guideBuilder`, or `exportOptions`.
- `npm run build`: strict TypeScript build passes and the bundle no longer contains `pdf-lib`. `npm ci --dry-run` reports the lockfile in sync.

## Manual Verification

- **Open and close**:
  - **WHEN** pressing `About` in Chromium at `1280×800` and `390×844`, then `Escape`, `Close`, and a backdrop click
  - **THEN** the dialog opens above the Settings popover, closes each way, focus returns to `About`, and content scrolls inside the panel on a short viewport.
- **Settings interplay**:
  - **WHEN** Settings is open and `About` is pressed
  - **THEN** Settings closes and the dialog shows.
- **Hint**:
  - **WHEN** the preview image request is blocked and the page reloads
  - **THEN** the bottom-left hint shows the best-photos line; after uploading an image it shows the existing grid text.
- **PDF gone**:
  - **WHEN** loading the app with and without an image and opening Settings
  - **THEN** the top-right pill shows `Pixel Grid ▾ | Settings | About` only, and Settings has no Page Size, template, or Template Cell Size rows.
- **Look**: screenshots of the dialog (desktop and phone) and the empty-stage hint are saved for maintainer review.
