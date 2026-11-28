## Why

The tool gives dramatically different results depending on the photo (a lit subject on a dark background reads beautifully; a mid-tone photo of a cat does not), but nothing in the UI tells people which photos to choose, and with no image loaded the stage shows no prompt at all. People, including the maintainer, find this out by trial and error.

## What Changes

- Add an `About` button to the top bar that opens an About dialog explaining what the tool does, which photos work best, which are harder, and a few practical tips.
- Show a one-line best-photos hint in the stage hint slot when no image is loaded (today that slot is hidden).
- The dialog and hint copy never use the words `sample`, `demo`, `placeholder`, `christmas`, or `tree`.

## Capabilities

### New Capabilities
- `about-dialog`: the About dialog (trigger, content, open/close behaviour, accessibility) and the best-photos hint when no image shows.

### Modified Capabilities

## Impact

- `index.html` (button and dialog markup), `src/ui/aboutDialog.ts` (new), `src/ui/topBar.ts` (hint when no grid), `src/main.ts` (mount), `src/styles/main.css` (dialog styling with existing tokens).
- No store, pipeline, storage, or dependency changes.
