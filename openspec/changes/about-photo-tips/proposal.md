## Why

The tool gives dramatically different results depending on the photo (a lit subject on a dark background reads beautifully; a mid-tone photo of a cat does not), but nothing in the UI tells people which photos to choose, and with no image loaded the stage shows no prompt at all. Separately, the maintainer has decided to retire the PDF drawing guide (`Export PDF`), and the top bar is where the new `About` button lands.

## What Changes

- Add an `About` button to the top bar that opens an About dialog explaining what the tool does, which photos work best, which are harder, and a few practical tips.
- Show a one-line best-photos hint in the stage hint slot when no image is loaded (today that slot is hidden).
- The dialog and hint copy never use the words `sample`, `demo`, `placeholder`, `christmas`, or `tree`.
- **BREAKING**: Remove and deprecate the PDF export: the `Export PDF` button and its inline error, the Page Size / `Include faint template` / Template Cell Size controls in Settings, the store's export options, `src/engine/pdfExporter.ts`, the now-unused `src/engine/guideBuilder.ts`, their tests, and the `pdf-lib` dependency. `Export project` (`.rgbpencil.json` backup) is unaffected.

## Capabilities

### New Capabilities
- `about-dialog`: the About dialog (trigger, content, open/close behaviour, accessibility) and the best-photos hint when no image shows.

### Modified Capabilities
- `design-language`: the top-bar control list drops `Export PDF` and gains `About`; no PDF or export-option controls exist.
- `filter-experiments-ui`: preview-only gating no longer mentions disabling `Export PDF`.

### Removed Capabilities
- `pdf-export`: all requirements deprecated and removed (Reason and Migration recorded in the delta).
- `guide-builder`: all requirements deprecated and removed (its only consumer was the PDF export).

## Impact

- `index.html` (About button and dialog markup), `src/ui/aboutDialog.ts` (new), `src/ui/topBar.ts` (hint when no grid; export button, error line, and PDF download helper removed), `src/ui/settingsPopover.ts` (export-option rows removed), `src/main.ts` (mount), `src/styles/main.css` (dialog styling).
- `src/store/gridStore.ts` and `src/types/pipeline.ts` (export options removed), `src/engine/pdfExporter.ts` and `src/engine/guideBuilder.ts` (deleted), `package.json` and `package-lock.json` (`pdf-lib` removed).
- Tests for the removed code are deleted; remaining tests that referenced it are updated. Main specs `pdf-export` and `guide-builder` are removed; `design-language` and `filter-experiments-ui` are updated.
- Saved projects are unaffected (export options were never persisted).
