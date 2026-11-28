## Automated Tests

- `npm test` (Vitest unit and UI suite). **Baseline**: branch from `origin/master`; before any edit run the suite and record file and test counts. After this change every pre-existing test must pass unchanged.
  - **Close delay (`src/ui/__tests__/ui.test.ts`, fake timers and fake `matchMedia` hover-capable)**:
    - `mouseleave` from the menu leaves it open at `100 ms` and closed by `200 ms`.
    - `mouseenter` on the menu or dropdown at `100 ms` cancels the pending close; nothing closes at `150 ms`.
    - If the timer fires while `matches(':hover')` is true, the menu stays open.
    - Escape, option selection, outside press, and focus-out still close immediately with no pending timer left behind.
    - On a non-hover device `mouseleave` neither arms a timer nor closes the menu; touch tap toggling is unchanged.
    - Disposing the top bar clears any pending timer (no close after dispose).
  - **Geometry guard (`src/ui/__tests__/ui.test.ts`)**:
    - A source-level check that the bridge offset and height are derived from `--view-menu-gap` and `--view-menu-border` and that the dropdown offset uses the same gap variable (jsdom has no layout, so this guards the wiring, not the pixels).
- `npm run build`: strict TypeScript build passes.

## Manual Verification

- **No dead line (real browser)**:
  - **WHEN** running `evidence/gap-sweep.mjs` (Chromium, `localhost` only) against the fixed build
  - **THEN** it prints `pointer y positions (px) where the menu CLOSED: none` at device pixel ratios `1` and `2`, and the mid-gap rest test stays open.
- **Zoom**:
  - **WHEN** repeating the sweep with the page zoomed to `110%`, `125%`, and `150%`
  - **THEN** the menu never closes inside the gap.
- **Feel**:
  - **WHEN** moving the pointer quickly off the menu and away, and slowly back onto the trigger within a moment
  - **THEN** the menu closes promptly when the pointer leaves for good (about `150 ms`) and does not flicker on brief exits.
- **Other close paths and devices**:
  - **WHEN** pressing Escape, choosing an option, clicking elsewhere, tabbing away, and tapping on a touch emulation
  - **THEN** each behaves as before, the same as in `out-of-focus-preview`.
- **Other browsers**:
  - **WHEN** repeating the sweep manually in Firefox and Safari
  - **THEN** results match; any difference is recorded as a finding.
