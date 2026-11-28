# Verification — about-photo-tips

## Test results

| Run | Files | Tests |
| --- | --- | --- |
| Baseline (`origin/master` at `ba25861`) | 27 | 363 |
| After the About dialog and hint (before PDF removal) | 28 | 373 |
| After the PDF removal (final) | 28 | 340 |

`npm run build`: clean; `npm ci --dry-run` reports the lockfile in sync; the app bundle is `index-*.js` 127.06 kB with no `pdf-lib`.

New tests: `aboutDialog.test.ts` (10), `pdfRemoved.test.ts` (4), `pdfRemovedSource.test.ts` (2).

### Tests removed or changed with the PDF export (39 removed, 6 added)

- Deleted files: `src/engine/__tests__/pdfExporter.test.ts`, `src/engine/__tests__/guideBuilder.test.ts`.
- `touchAndExport.test.ts`: removed the Export PDF button, Export options, and `downloadPdf` describes; kept the touch tests and the Pipeline error line tests; the pending-readout case now lives in a `Progress readout` describe without the button assertions.
- `gridStore.test.ts`: the pointer-type test no longer checks export options (renamed `tracks the last pointer type`).
- `filtersUi.test.ts`: the safety-rail test no longer asserts the Export PDF button (renamed `shows a dismissible banner and clears it after reset`).
- Filters banner text changed from `Marking cells and PDF export are disabled` to `Marking cells is disabled` (no test quoted it; the test checks `preview only`).

## Real-browser check (production build, Chromium, `evidence/about-check.mjs`)

| Check | Result |
| --- | --- |
| Closed by default (desktop, phone, short 1280×360) | yes |
| Opens from `About`; focus lands on `Close` | yes, all viewports |
| `Escape`, `Close` button, backdrop click close it; focus returns to `About` | yes |
| Dialog fits the viewport; on a 326 px-high viewport content (631 px) scrolls inside the panel | yes |
| Settings open, then `About` pressed | Settings closes, dialog shows, dialog is the top-most element |
| `Tab` x4 never leaves the dialog | yes |
| Forbidden words in visible text (`sample`, `demo`, `placeholder`, `christmas`, `tree`) | none |
| Preview image request blocked | stage hint visible: `Drop any image to begin · Best: high contrast, saturated colour, a bold subject` |
| PDF export gone | 0 `export-pdf` elements; top-right pill is `Pixel Grid ▾`, `Settings`, `About`; Settings labels are Projects, Grid Width, Contrast Boost, Pencil Palette, Dithering and the filter controls only; 0 page-size/template controls; `Export project` still present; no page errors |
| Grid showing | hint is the existing `56 × 84 grid (14,112 stripes) · Click (or drag) cells to mark done / undo · Drop any image` |

Screenshots in `evidence/` (`about-desktop.png`, `about-phone.png`, `about-short.png`, `empty-hint.png`, `with-grid.png`, `settings-no-pdf.png`). Captures are taken 400 ms after opening so the 150 ms fade has finished.

## Requirement adherence

| Requirement | Evidence |
| --- | --- |
| About button opens an About dialog | `aboutDialog.test.ts` (default hidden, ARIA, open/Escape/Close/backdrop/inner click, dispose); browser run |
| Focus is managed | focus-in/return/trap test; browser Tab and focus checks |
| Documents which photos work best | section-heading and key-phrase test; screenshots |
| Best-photos hint when no image is loaded | hint tests; browser blocked-preview run |
| `pdf-export` and `guide-builder` deprecated (REMOVED deltas with Reason and Migration) | main specs deleted on sync; `pdfRemovedSource.test.ts` finds no `pdf-lib`, `exportGuidePdf`, `guideBuilder`, `exportOptions`, `downloadPdf`, or `export-pdf` in non-test source and no `pdf-lib` in `package.json` or the lockfile |
| No PDF control exists (`design-language`) and filter gating no longer mentions PDF (`filter-experiments-ui`) | `pdfRemoved.test.ts` (controls, store state, backup export kept); browser run |
| Copy never names the built-in preview image | forbidden-word tests (dialog markup and hint constant); browser visible-text scan; `placeholderUi.test.ts` still passes |

## Notes

- The earlier claim that an empty stage already showed a `Drop any image` prompt was wrong; the hint was hidden with no grid. This change supplies it (recorded in `research.md`).
- No stored-data migration: export options were in-memory only. `Export project` (`.rgbpencil.json`) is the remaining export.
- The older `worker-pipeline-and-pdf-export` change directory is a historical planning record and was left untouched.
- The stage hint stays hidden at phone width (existing rule); the `About` button covers phones.
