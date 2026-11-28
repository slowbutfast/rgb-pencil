## Source material

### Maintainer request (2026-11-28)

> "can we document this somewhere in the UI (maybe in an about screen) so that others and I know what photos are best to use? 'The rule of thumb is that this tool does best with high contrast, saturated colors and a bold silhouette, and worst with subtle mid-tone gradients and fine detail.'"

This followed the maintainer asking why the new bundled photograph "looks so good and … recognizable as a … squintable image" compared with the cat photo and the old procedural scene. The explanation given (the source of the rule of thumb):

1. A dark background is exact for the palette (all three stripes black), so most cells have near-zero match error and nothing for the dithering to scatter.
2. Saturated warm colours and bright primaries land close to real palette entries; muted mid-tones (browns, greys, beiges) fall in the muddy middle of the 125 combinations.
3. A large bold silhouette survives a 56-column downsample; small features (eyes, whiskers) are averaged away.
4. Squint blurs in linear light and removes dithering noise, leaving luminance structure; strong bright-on-dark contrast keeps that structure.

Direction given afterwards: "open a worktree, ff the artifacts for the new feature, add that feature, then commit" (commit only; no push or PR requested). After PR #6 was opened, the maintainer extended the scope:

> "in this pr and openspec change, can you also remove and depreciate the export pdf feature/button?"

No reason for retiring the PDF export was given; none is assumed in the artifacts.

### Raised but not acted on

- A longer tutorial, onboarding tour, or per-image quality score: out of scope; this is static guidance.
- Surfacing the guidance inside the Settings popover: rejected, that popover is already tall and previously had a scrolling defect.
- Citing the bundled photograph as the example: blocked by the `placeholder-image` spec (the visible text must never mention it).
- Replacing the PDF with another print/share format: not requested; `Export project` (`.rgbpencil.json`) is the only remaining export.
- Archiving the older `worker-pipeline-and-pdf-export` change: it is a historical planning record and is left untouched.

## Glossary

| Term | Means | Does NOT mean |
| :--- | :--- | :--- |
| About dialog | A modal opened from a top-bar `About` button that explains the tool and what photos suit it | A settings screen, a changelog, or a legal/licence page |
| Best-photos hint | A single line in the bottom-left stage hint, shown when no image is loaded | A banner, notice, or error; it never carries state |
| Stage hint | The existing bottom-left `corner-hint` text (`data-ui="grid-meta"`) | The inspector's `Hover over any cell…` empty state |
| Forbidden words | `sample`, `demo`, `placeholder`, `christmas`, `tree` (case-insensitive, whole word) in visible text | Any mention in code, comments, or artifacts |
| Remove and deprecate (PDF export) | The button, Settings options, store state, exporter code, tests, `pdf-lib` dependency, and the `pdf-export` and `guide-builder` specs are removed, with `REMOVED` deltas that record a Reason and Migration | Hiding the button behind a flag, or leaving the code in place unused |

## External research

None. All guidance derives from this project's own pipeline behaviour.

## Candidate tech

| Option | Decision | Reason | Date |
| :--- | :--- | :--- | :--- |
| Native `<dialog>` element | Rejected | jsdom has no `showModal`; a plain `role="dialog"` overlay is testable and styled consistently with existing popovers | 2026-11-28 |
| Third-party modal library | Rejected | A single static dialog does not justify a dependency | 2026-11-28 |
| Plain overlay + `data-ui` hooks, bound by a `mountAboutDialog` module | Adopted | Matches how every other UI module binds to `index.html` | 2026-11-28 |
| Keep `guideBuilder.ts` as unused code | Rejected | No consumer once the exporter is gone; the code stays recoverable from git history | 2026-11-28 |
| Remove `pdf-lib` with `npm uninstall --package-lock-only` | Adopted | Updates `package.json` and the lockfile without touching the shared `node_modules` | 2026-11-28 |

## Patterns adopted

- Mount-and-dispose UI modules bound to `data-ui` attributes (`src/ui/*.ts`), with markup in `index.html` and styling in `src/styles/main.css` using existing tokens.

## Verified facts

| Claim | Value | How verified | Date | Volatility |
| :--- | :--- | :--- | :--- | :--- |
| With no image loaded the stage hint is hidden | `gridMeta.hidden = true` when `grid` is null (`src/ui/topBar.ts`) | Read source | 2026-11-28 | decays |
| The stage hint is hidden at phone width | `.corner-hint { display: none }` in the mobile media query | Read `src/styles/main.css` | 2026-11-28 | decays |
| Settings closes on outside click | document click handler in `settingsPopover.ts` | Read source | 2026-11-28 | decays |
| Placeholder spec forbids the five words in visible text | `placeholder-image` spec, "never named or offered" | Read spec; enforced by `placeholderUi.test.ts` | 2026-11-28 | stable |
| Grid width and palette lock once a cell is done | `project-persistence` / `project-storage` specs | Read specs | 2026-11-28 | decays |
| `guideBuilder.ts` is imported only by `pdfExporter.ts` and their tests | 2 importers (`pdfExporter.ts`, `pdfExporter.test.ts`) plus its own test | `grep -rn guideBuilder src` | 2026-11-28 | decays |
| `pdf-lib` is used only by the exporter | `package.json` entry; sole source reference is `src/engine/pdfExporter.ts` | `grep -rli pdf src package.json` | 2026-11-28 | decays |
| Export options (page size, template) are in-memory store state, not persisted in project records | `exportOptions` appears only in `gridStore.ts`, `pipeline.ts`, UI and tests | `grep -rn exportOptions src` | 2026-11-28 | decays |
| Specs that mention the PDF action | `design-language`, `filter-experiments-ui`, `pdf-export`, `guide-builder` | `grep -rni "Export PDF" openspec/specs` | 2026-11-28 | decays |

## Unverified assumptions

- A dark-background, saturated photo reliably beats a mid-tone one for most users (observed on two photos only). Checking would need a wider image set; the copy phrases this as guidance, not a guarantee.

## Superseded claims

- Earlier in the conversation the empty stage was described as showing a `Drop any image` prompt. It does not: with no image the stage hint is hidden. This change supplies that missing prompt.

## Links out

- `openspec/specs/placeholder-image/spec.md`, `openspec/specs/design-language/spec.md`
