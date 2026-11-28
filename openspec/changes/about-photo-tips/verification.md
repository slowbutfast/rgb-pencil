# Verification — about-photo-tips

## Test results

| Run | Files | Tests |
| --- | --- | --- |
| Baseline (`origin/master` at `ba25861`) | 27 | 363 |
| After the change | 28 | 373 |

`npm run build`: clean. No pre-existing assertion changed. New: `src/ui/__tests__/aboutDialog.test.ts` (10 tests).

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
| Grid showing | hint is the existing `56 × 84 grid (14,112 stripes) · Click (or drag) cells to mark done / undo · Drop any image` |

Screenshots in `evidence/` (`about-desktop.png`, `about-phone.png`, `about-short.png`, `empty-hint.png`, `with-grid.png`). Captures are taken 400 ms after opening so the 150 ms fade has finished.

## Requirement adherence

| Requirement | Evidence |
| --- | --- |
| About button opens an About dialog | `aboutDialog.test.ts` (default hidden, ARIA, open/Escape/Close/backdrop/inner click, dispose); browser run |
| Focus is managed | focus-in/return/trap test; browser Tab and focus checks |
| Documents which photos work best | section-heading and key-phrase test; screenshots |
| Best-photos hint when no image is loaded | hint tests; browser blocked-preview run |
| Copy never names the built-in preview image | forbidden-word tests (dialog markup and hint constant); browser visible-text scan; `placeholderUi.test.ts` still passes |

## Notes

- The earlier claim that an empty stage already showed a `Drop any image` prompt was wrong; the hint was hidden with no grid. This change supplies it (recorded in `research.md`).
- The stage hint stays hidden at phone width (existing rule); the `About` button covers phones.
