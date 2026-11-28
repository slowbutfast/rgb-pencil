## Source material

### 2026-11-28 — Request (User)
> "can you make the images in this folder the two default images instead of the original ones? and I only want two demos/default images. @images/demo/"

### 2026-11-28 — Revised direction (User)
> "just leave the christmas tree as a singular demo, and feel free to remove any mentions of a demo image/tree from the UI since i want it to just be a placeholder, so that you can demo/preview it, but as soon as you upload your own image, it disappears, if that make sense"

This supersedes the two-demo plan. Reading: the Christmas tree is a **placeholder shown on an empty canvas** so the effect can be previewed immediately; it is not a project, it has no label or chip anywhere in the UI, and loading the user's own image replaces it.

The source files in `images/demo/` (untracked in the repository root):
- `pexels-tvoyasasha-6313915.jpg`: `4160×6240` portrait JPEG, `3,271,618` bytes. A night photograph of a lit Christmas tree with a blue star against a black sky. **Used.**
- `hide the pain harold.webp`: `700×428` WebP, `23,274` bytes. **Not used** (dropped by the user).

The old defaults ("the original ones") were three procedural canvas scenes (`Tree`, `Sunset`, `Orbs`, `src/engine/sampleScenes.ts`, 123 lines) offered as chips in Settings, with `Tree` loaded on first run and turned into a saved project named `Sample scene` on the first change.

### Raised but not acted on

- **Harold photograph**: dropped. This also removes the unresolved licence and likeness question raised earlier.
- **A "demo" label, banner, or chip**: explicitly not wanted. The UI must not mention a demo, sample, or the tree.
- **Letting the placeholder be drawn on (marking cells)**: that would need a saved project, which contradicts "it disappears". Marking is blocked while the placeholder shows; everything else (hover inspection, view modes, Squint, settings, filters) works so the effect can be previewed.
- **Persisting the placeholder across reloads as a project**: rejected for the same reason.

## Glossary

| Term | Means | Does NOT mean |
| :--- | :--- | :--- |
| Placeholder | The bundled Christmas tree photograph shown when there is no project and no image of the user's own; ephemeral, unlabeled, preview-only | A project, a demo mode, or a sample the user can pick |
| Preview-only | Inspection, view modes, Squint, settings, and filters work; marking cells is blocked and nothing is saved | Read-only tab |
| Sample scene (in older specs) | Older wording that, after this change, means the placeholder | The procedural Tree/Sunset/Orbs scenes, which no longer exist |

## External research

| Source | What it establishes | Licence | Accessed |
| :--- | :--- | :--- | :--- |
| Pexels license (pexels.com/license) | Photos may be used and modified free of charge, including commercially, without required attribution; redistributing them unaltered as a stock-photo resource is not allowed; attribution appreciated. Filename `pexels-tvoyasasha-6313915.jpg` identifies photographer `tvoyasasha`, photo `6313915` | Pexels license | recalled, not re-fetched; to be confirmed by the maintainer |

Failed lookups: none attempted.

## Candidate tech

| Option | Decision | Reason | Date |
| :--- | :--- | :--- | :--- |
| Placeholder as an ephemeral store state (`placeholder` flag), no project | Adopted | A project is only created lazily on the first mutation today, so an image that blocks completion and skips the database needs no new persistence | 2026-11-28 |
| Placeholder as a normal saved project named by label | Rejected | It would persist, appear in the project list, and need a name (the user wants it to vanish) | 2026-11-28 |
| Optimized `1024` px derivative bundled in `src/assets/` (`?url`) | Adopted | The pipeline only uses a `512` px working bitmap; the `3.1 MB` original would dominate first load | 2026-11-28 |
| Commit the `3.1 MB` original | Rejected | Repository and first-load weight | 2026-11-28 |
| Decode through the existing upload path (`readImageFile`) | Adopted | Identical EXIF, orientation, and colour handling as an upload | 2026-11-28 |
| Inline as a data URL in the bundle | Rejected | Inflates the JS bundle and defeats caching | 2026-11-28 |
| Show a notice if the placeholder fails to load | Rejected | A decorative placeholder should fail silently; a notice would also mention it, which the user does not want | 2026-11-28 |

## Patterns adopted

- **Ephemeral image state**: a `placeholder` flag on the store; `loadImage(image, { placeholder: true })` skips project creation, same-image detection, and autosave. Lands in `src/store/gridStore.ts`.
- **Reuse the completion gate**: placeholder blocks completion through the same store-level guards used for read-only tabs and experimental filters. Lands in `gridStore.ts`, `gridCanvas.ts`, `inspectorSidebar.ts`.
- **Injectable loader**: `loadPlaceholderImage(deps?)` with injectable `fetch` and decoder, so tests never use the network. Lands in `src/ui/placeholderImage.ts`.
- **Do not block the shell on the network**: mount first, then load the placeholder when nothing was resumed. Lands in `src/main.ts`.

## Verified facts

| Claim | Value | How verified | Date | Volatility |
| :--- | :--- | :--- | :--- | :--- |
| A project is created lazily on first mutation, not on image load | `loadImage` sets `pendingName` and `projectId: null`; `ensureProject()` runs from `afterMutation()` | read `src/store/gridStore.ts` (`loadImage` ~L751, `ensureProject` ~L523, `afterMutation` ~L611) | 2026-11-28 | decays |
| `loadImage` consults the database for a same-image project | `db.findBySourceHash` then `sameImageOffer` | same | 2026-11-28 | decays |
| First run and two fallbacks use the sample seam | `options.sampleImage?.()` at `resumeLastProject` fallback, `handleDeletedElsewhere`, and `deleteProject`, naming the project `Sample scene` | `grep` of `gridStore.ts` | 2026-11-28 | decays |
| UI text that mentions the old scenes | `index.html` `Sample Scenes` row with three chips (L56-L62); notice text `Opened the sample scene.` (`gridStore.ts` ~L773) | read files | 2026-11-28 | decays |
| An upload decoder exists | `readImageFile(file: File): Promise<SourceImage \| null>` in `src/ui/dropZone.ts` | read file | 2026-11-28 | decays |
| No test calls `renderSampleScene`; two test files inject a synchronous `sampleImage` | `grep` of `src` | 2026-11-28 | decays |
| Default grid for the tree placeholder | `56 × round(56 × 1024 / 683) = 56 × 84 = 4,704` cells, `14,112` stripe segments (for a `683×1024` derivative) | arithmetic | 2026-11-28 | stable |

## Unverified assumptions

- **Optimized size**: expected well under `300 KB` at `1024` px, quality about `0.85`; to be measured.
- **Visual quality as stripes**: the tree (dark sky, small bright lights) should look striking; to be judged on the real build.
- **Portrait placeholder makes small cells**: about `7` px cells at `56` columns on a `720`-px stage. Checking cost: view at `1280×800` and `1280×720`.
- **Pexels licence terms**: recalled, not re-checked; credit is recorded regardless.

## Superseded claims

- **"Two bundled demos with chips and project names"** (the earlier draft of this change): replaced by a single unlabeled, ephemeral placeholder.
- **"The workspace ships with 3 procedural sample scenes"** and **"the default scene is 4:3, `56 × 42`"** (main specs): replaced.

## Links out

- [fix-view-menu-hover-gap](../fix-view-menu-hover-gap/proposal.md): the small UI fix shipped separately (PR #4).
- [default-gamut-aware-matching](../default-gamut-aware-matching/proposal.md): also edits `gridStore.ts` (filters reset on image load).
