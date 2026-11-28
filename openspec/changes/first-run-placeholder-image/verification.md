# Verification — first-run-placeholder-image

## Test results

| Run | Files | Tests |
| --- | --- | --- |
| Baseline (`origin/master`, before any edit) | 23 | 333 |
| After the change | 27 | 355 |

`npm run build`: clean. `dist/assets/placeholder-DmVcXW_J.jpg` (167.10 kB) is emitted as its own hashed asset; the worker chunk is unchanged (49.92 kB).

New test files: `src/store/__tests__/placeholder.test.ts` (10), `src/ui/__tests__/placeholderImage.test.ts` (3), `src/ui/__tests__/placeholderAsset.test.ts` (3), `src/ui/__tests__/placeholderUi.test.ts` (5).

### Changed pre-existing assertions

- `projectLock.test.ts`, `projectLifecycle.test.ts`: injected option renamed `sampleImage` → `placeholderImage` (4 sites).
- `projectLifecycle.test.ts`: deleting the last project now expects `placeholder === true` and `projectName === null` (was `'Sample scene'`); two test titles reworded. No other behaviour assertion changed.

## Asset

Source `images/demo/pexels-tvoyasasha-6313915.jpg` (4160×6240, 3,271,618 bytes) → `src/assets/placeholder.jpg` (683×1024, 167,104 bytes, quality 0.85) via `evidence/makeasset.mjs`. Original is not committed.

## Real-browser check (production build, Chromium, `evidence/placeholder-check.mjs`)

| Check | Result |
| --- | --- |
| First run at 1280×800, 1280×720, 390×844 | grid `56 × 84` (`0 / 4704`), fits; screenshots in `evidence/` |
| Startup network | one request, `placeholder-DmVcXW_J.jpg`, 167,104 bytes |
| Visible text mentions of sample/demo/placeholder/christmas/tree | none (all three viewports) |
| Click centre cell | progress stays `0 / 4704`; hover hint `Preview — upload an image to start marking cells`; `Mark Done` disabled |
| Settings popover | 0 `data-ui="sample"` elements; `Export project` and `Start new drawing` disabled |
| Upload a PNG while placeholder shows | placeholder gone; click marks cell (`1 / 2352`); reload resumes it (`1 / 2352`) |
| Saved projects after two placeholder loads | 0 |
| Placeholder request blocked | `0 / 0 done`, no page errors, no banners; upload still works |

The post-upload hint read stale `Preview…` text only inside the inspector panel that is hidden while no cell is hovered; once hovered it reads `Click cell to undo` (see `after-upload.png`).

## Requirement adherence

| Requirement | Evidence |
| --- | --- |
| One bundled placeholder photograph | asset tests; build output; no `sampleScenes`/`Sunset`/`Orbs` references left in `src` or `index.html` |
| Never named or offered in the UI | `placeholderUi.test.ts`; browser text scan |
| Ephemeral and never saved | `placeholder.test.ts` (no put, empty list, no same-image offer, settings changes); browser IndexedDB count 0 |
| While showing, the app is a preview | store/UI tests; browser click and disabled-control checks |
| Any real image replaces it | store tests (load, open project); browser upload and reload |
| Lazy, non-blocking, silent on failure | `placeholderImage.test.ts`, slow-seam UI test, resume-wins and blocked-request browser checks |

## Notes

- Visual quality of the tree as stripes is a judgement call for the maintainer; screenshots are in `evidence/`.
- Pexels licence terms are recorded in `src/assets/CREDITS.md` for the maintainer to confirm.
- Orphaned guard: `showPlaceholder()` never replaces an image already showing, so a slow download cannot overwrite an upload (tested).
