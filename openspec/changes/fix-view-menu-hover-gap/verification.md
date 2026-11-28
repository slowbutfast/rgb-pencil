# Verification Report: fix-view-menu-hover-gap

## Executive Summary & Environment

- **Change**: stop the view-mode dropdown from closing when the pointer rests in the gap under its trigger.
- **Branch**: `feat/fix-view-menu-hover-gap`, based on `origin/master` at `8688fc8` (PR #3 merged).
- **Host**: Linux, Node `v22.23.2`, Vitest `5.1.2`, Vite `8.4.0`, TypeScript `5.9.3`; Chromium via `playwright-core` for the real-browser checks (`localhost` only).
- **Baseline before edits**: 23 test files / 333 tests passing; `npm run build` passing with a separate `pipeline.worker` chunk (`49.92 kB`).
- **Final**: 23 test files / **341** tests passing (8 new); strict TypeScript build passing; worker chunk unchanged (`49.92 kB`); `openspec validate fix-view-menu-hover-gap --strict` valid.
- **Root cause (confirmed)**: the hover bridge (`::before`) was `top: -6px; height: 6px` against the dropdown's *padding box*, inside a `1px` border, so it began `1px` below the trigger. That left a dead pixel row at the trigger's bottom edge (`y = 48` at 100% zoom, `60` at 125%, `72` at 150%).

## Requirement Adherence Audit Matrix

Legend: **A** = automated test in the suite; **R** = real-browser check recorded below.

### `interactive-pixel-grid` / View menu tolerates pointer travel

| Scenario | Verification |
| :--- | :--- |
| No position in the gap closes the menu (DPR 1 and 2) | **R** sweep `47.00` to `56.00` in `0.25` px steps: `menu CLOSED: none`, and `elementFromPoint` hit-test: every point in the gap resolves inside `[data-ui="view-mode-menu"]` (below) |
| Pointer resting in the gap keeps the menu open | **R** `parked mid-gap for 800ms -> still open: true` (all runs) |
| Leaving the menu closes it after the delay (open at 100 ms, closed by 200 ms) | **A** `ui.test.ts` > "keeps the menu open for the 150 ms hover-intent delay, then closes it" |
| Re-entering within the delay cancels the close | **A** "cancels the pending close when the pointer re-enters within the delay" |
| Menu not closed if the pointer is over it when the delay ends | **A** "does not close when the pointer is over the menu as the delay ends" (`:hover` re-validation) |
| Delay does not affect other close paths | **A** "still closes immediately on Escape, with no pending timer left behind", "still closes immediately on an outside press"; existing tests for selection and focus-out unchanged and passing |
| No timer on devices without hover | **A** "does not arm a close timer on devices without hover" |
| No close after dispose | **A** "clears the pending close when the top bar is disposed" |
| Bridge and offset derived from shared variables | **A** "derives the hover bridge from the same gap and border variables as the dropdown offset" (guards the wiring; jsdom has no layout) |

## Resolved Assumptions & Empirical Proof

### Red run (before the fix)

`npx vitest run src/ui/__tests__/ui.test.ts -t "tolerates pointer travel|hover without click-toggle"`:

```
 × keeps the menu open for the 150 ms hover-intent delay, then closes it
 × does not close when the pointer is over the menu as the delay ends
 × clears the pending close when the top bar is disposed
 × derives the hover bridge from the same gap and border variables as the dropdown offset
 Tests  4 failed | 5 passed | 43 skipped (52)
```

The other five new tests describe behaviour the old code already satisfied (immediate close on Escape and outside press, no timer on non-hover devices, cancelling on re-entry with no timer) and passed, as expected.

### Real-browser sweep, unfixed versus fixed

`evidence/gap-sweep.mjs` (Chromium, 0.25 px steps, DPR 1 and 2, with `ZOOM` and `PORT` options). It records where the menu closes **and** a timing-independent `elementFromPoint` hit-test of every gap position, because the new `150 ms` delay alone could mask a geometry bug during a quick sweep.

| Build | Zoom | Menu closed at (px) | Gap positions NOT hitting the menu |
| :--- | :--- | :--- | :--- |
| Unfixed (`8688fc8` code) | 100% | `48` | `48` |
| Unfixed | 125% | `60`, `60.25` | `60` |
| Unfixed | 150% | `72` | `72` |
| **Fixed** | 100% | none | none |
| **Fixed** | 110% | none | (sweep only) |
| **Fixed** | 125% | none | none |
| **Fixed** | 150% | none | none |

The fixed build also keeps the menu open when the pointer rests mid-gap for 800 ms, at every zoom and both pixel ratios.

### Changed pre-existing assertion

One existing test encoded the old immediate close: `ui.test.ts` > "opens on hover without click-toggle and re-evaluates on a media change" asserted `closed` straight after `mouseleave`. It now uses fake timers and asserts the close after the hover-intent delay (`advanceTimersByTime(200)`), which is exactly the behaviour change specified. No other pre-existing assertion changed. The shared `afterEach` gained `vi.useRealTimers()`.

### Build

`npm run build`: strict `tsc --noEmit` clean; worker chunk `dist/assets/pipeline.worker-DGVebaI3.js  49.92 kB` (unchanged); CSS `15.94 kB`.

## Nomenclature & Code Symbol Audit

| Symbol | Location | Meaning |
| :--- | :--- | :--- |
| `--view-menu-gap` / `--view-menu-border` | `src/styles/main.css` on `.view-mode-menu` | Shared gap (`6px`) and dropdown border (`1px`) used by the offset and the bridge |
| `HOVER_CLOSE_DELAY_MS` (`150`) | `src/ui/topBar.ts` | Hover-intent delay |
| `hoverCloseTimer` / `clearHoverCloseTimer` | `src/ui/topBar.ts` | Pending close, cleared on enter, any other close, and dispose |

## Remaining manual review

- **Firefox and Safari**: not run here (only Chromium was available). The delay is the safety net if their rounding differs; please repeat `evidence/gap-sweep.mjs` there.
- **Feel**: the `150 ms` delay is a judgement call; adjust `HOVER_CLOSE_DELAY_MS` if it feels sticky or twitchy.
