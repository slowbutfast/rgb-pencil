## 1. Test Scaffolding (TDD)

- [ ] 1.1 Branch from `origin/master`, run `npm test` and `npm run build` before any edit, and record the baseline file and test counts in `verification.md`
- [ ] 1.2 Write failing loader tests in `src/ui/__tests__/placeholderImage.test.ts` (injected fetch/decoder, single fetch, `File` name, failure modes resolve to `null`)
- [ ] 1.3 Write failing asset tests in `src/ui/__tests__/placeholderAsset.test.ts` (size, long edge, aspect, `CREDITS.md`)
- [ ] 1.4 Write failing store tests in `src/store/__tests__/placeholder.test.ts` (ephemeral: no project, no writes, no same-image offer; settings changes create nothing; marking and project actions blocked; real loads clear the flag and work normally; fallbacks via the async seam with silent failure; resume precedence)
- [ ] 1.5 Write failing UI tests (no sample chips or heading, no visible mention of sample/demo/placeholder/Christmas/Tree, marking blocked, hover works, hint text, disabled project actions, shell mounts before the placeholder resolves, upload replaces it)

## 2. Asset & Credits

- [ ] 2.1 Read the original from `/home/node/global-sandbox/projects/pencil-rbg-tool/images/demo/pexels-tvoyasasha-6313915.jpg` (untracked; do not commit it), downscale to a `1024` px long edge JPEG (quality about `0.85`, at most `300 KB`) into `src/assets/placeholder.jpg`; record the method, input and output sizes and dimensions
- [ ] 2.2 Write `src/assets/CREDITS.md` (Pexels, photographer `tvoyasasha`, photo `6313915`, licence per the Pexels licence, processing applied)

## 3. Loader & Store

- [ ] 3.1 Implement `src/ui/placeholderImage.ts` (`?url` import, `loadPlaceholderImage(deps?)` via fetch, `File`, and `readImageFile`)
- [ ] 3.2 In `src/store/gridStore.ts` add `placeholder` state and `LoadImageOptions.placeholder` (skip database lookup, same-image offer, project creation; `afterMutation` no-op while placeholder), clear it in real `loadImage`, `applyLoadedProject`, and `importProject`, guard `toggleCell`/`paintCell`, `exportProject`, and `startNewDrawingFromImage`
- [ ] 3.3 Rename the store option `sampleImage` to `placeholderImage`, make it async-capable, `await` it at the delete-last-project and deleted-elsewhere fallbacks, load with `{ placeholder: true }`, fail silently, and remove the `Opened the sample scene` notice text; update the two test files that inject the old name

## 4. Boot & UI

- [ ] 4.1 Update `src/main.ts`: resume first, mount the UI, then load the placeholder only when nothing was resumed; remove the synchronous `renderSampleScene` use
- [ ] 4.2 Remove the `Sample Scenes` row from `index.html` and the chip wiring from `src/ui/settingsPopover.ts`; disable `Export project` and `Start new drawing` while the placeholder shows
- [ ] 4.3 Update `src/ui/gridCanvas.ts` and `src/ui/inspectorSidebar.ts`: ignore completion paths and disable `Mark Done / Undo` while the placeholder shows, with the hint `Preview — upload an image to start marking cells`
- [ ] 4.4 Delete `src/engine/sampleScenes.ts` and any code or CSS only it used; confirm no `Sunset`, `Orbs`, `renderSampleScene`, or `Sample Scenes` references remain

## 5. Verification & Empirical Audit

- [ ] 5.1 Run full regression (`npm test`) and `npm run build`; verify clean passes, the asset is emitted separately, and list every changed pre-existing assertion with the reason
- [ ] 5.2 Capture screenshots of a fresh-profile first run, Pixel Grid, Stripes, and Squint of the placeholder at `1280×800`, `1280×720`, and `390×844`, the Settings popover (no sample row), and the post-upload state; record the startup network request size; mark the final visual judgement for maintainer review
- [ ] 5.3 Sync the delta specs into `openspec/specs`, run `openspec validate --specs --strict`, and populate `verification.md` with the Requirement Adherence Matrix, resolved assumptions, nomenclature audit, and verbatim execution logs
