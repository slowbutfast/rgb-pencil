## Source material

### 2026-11-28 — Bug report (User)
> "One is a quality of life slash bug fix where the dropdown menu has a little gap in between the menu button and the dropdown button. So if you leave your cursor in that gap, the window disappears when it shouldn't."

### Reproduction (2026-11-28, this session)
Chromium via Playwright against the merged `master` code (`localhost` only), real mouse input. `evidence/gap-sweep.mjs` hovers the `Pixel Grid ▾` trigger (menu opens), then moves the pointer straight down through the gap in `0.25` px steps and records the `y` positions where the menu closes. Result at device pixel ratio 1 and 2:

- Geometry: trigger and menu bottom at `y = 48`, dropdown border-box top at `y = 54`, dropdown border `1px`, bridge `::before` computed `top: -6px; height: 6px`.
- The menu **closes at exactly `y = 48.00`** and nowhere else in the sweep (`47.00` to `56.00`).
- Parking the pointer mid-gap (`y = 51`) for 800 ms keeps the menu open.

### Raised but not acted on

- **Changing the visual gap** (reducing or removing the `6px` offset): a design decision the user did not ask for; the fix keeps the look.
- **CSS-only `:hover` menu**: rejected earlier (stale `aria-expanded`, hover/click conflict); not revisited.
- **Touch and keyboard paths**: not affected (they do not use hover), only regression-checked.

## Glossary

| Term | Means | Does NOT mean |
| :--- | :--- | :--- |
| Hover bridge | An invisible element that keeps the pointer "inside" the menu while it travels from the trigger to the dropdown across the visual gap | A visible connector or an arrow |
| Dead line | A strip of pixels inside the visual gap that is covered by neither the trigger, the dropdown, nor the bridge | A rendering glitch |
| Close delay | A short wait (hover intent) between the pointer leaving the menu and the menu closing, cancelled if the pointer comes back | A transition duration |

## External research

| Source | What it establishes | Licence | Accessed |
| :--- | :--- | :--- | :--- |
| CSS Positioned Layout: containing block of an absolutely positioned box | An absolutely positioned element's offsets are measured from the **padding box** of its containing block, not its border box | W3C spec | 2026-11-28 |

Failed lookups: none.

## Candidate tech

| Option | Decision | Reason | Date |
| :--- | :--- | :--- | :--- |
| Extend the existing `::before` bridge by the border width and drive both from CSS custom properties | Adopted | Smallest change; keeps one source of truth for the gap size | 2026-11-28 |
| Add a `150 ms` close delay on `mouseleave`, re-checked against `:hover` | Adopted | Standard hover-intent forgiveness; covers diagonal paths, sub-pixel and zoom rounding, and any residual gap | 2026-11-28 |
| Put the bridge on `.view-mode-menu::after` instead | Rejected | Only as wide as the trigger; the dropdown is wider, so diagonal travel toward its left side would still cross uncovered pixels | 2026-11-28 |
| Remove the gap | Rejected | Visual redesign not requested | 2026-11-28 |

## Patterns adopted

- **Single source for the gap**: `--view-menu-gap` and `--view-menu-border` custom properties used by both the dropdown offset and the bridge. Lands in `src/styles/main.css`.
- **Hover intent**: delayed close, cancelled on re-entry, re-validated with `matches(':hover')`. Lands in `src/ui/topBar.ts`.

## Verified facts

| Claim | Value | How verified | Date | Volatility |
| :--- | :--- | :--- | :--- | :--- |
| Menu closes at `y = 48.00` only | sweep `47.00` to `56.00` in `0.25` px steps, DPR 1 and 2 | `evidence/gap-sweep.mjs` run | 2026-11-28 | decays once fixed |
| Bridge covers `y = 49` to `55` | bridge `top -6px height 6px` against the dropdown's padding box (top at `y = 55`) | computed style plus geometry above | 2026-11-28 | decays once fixed |
| Close is immediate on `mouseleave` | `onViewModeMenuLeave` calls `setMenuOpen(false)` when hover-capable, no timer | read `src/ui/topBar.ts` | 2026-11-28 | decays |

## Unverified assumptions

- **Other browsers**: only Chromium was tested; Firefox and Safari position and round the bridge the same way per spec, but have not been run. Checking cost: a manual pass.
- **Browser zoom**: widens the dead line in device pixels; the fix removes it at any zoom, and the close delay covers sub-pixel rounding. Checking cost: the sweep at zoom 110% to 150%.

## Superseded claims

- **"A 6px invisible bridge guarantees no dead gap"** (`out-of-focus-preview/design.md`, 2026-11-27): wrong by `1px`, because the bridge is measured from the padding box inside a `1px` border.

## Links out

- [out-of-focus-preview](../out-of-focus-preview/design.md): where the dropdown and its bridge were specified.
