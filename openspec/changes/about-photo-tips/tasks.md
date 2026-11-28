## 1. Test Scaffolding (TDD)

- [x] 1.1 Branch from `origin/master`, run `npm test` and `npm run build`, and record the baseline in `verification.md`
- [x] 1.2 Write failing dialog tests in `src/ui/__tests__/aboutDialog.test.ts` (open/close paths, ARIA, focus move/return/wrap, sections present, dispose)
- [x] 1.3 Write failing hint and copy-guard tests (empty-stage line, unchanged hint with a grid, forbidden-word scan of the dialog, hint constant, and `index.html`)

## 2. Implementation

- [x] 2.1 Add the `About` button and the overlay/dialog markup (four sections, `Close` button, final copy from `design.md`) to `index.html`
- [x] 2.2 Implement `src/ui/aboutDialog.ts` (`mountAboutDialog(root)`: open/close, `aria-expanded`, Escape, backdrop, focus move/trap/return, dispose) and mount it in `src/main.ts`
- [x] 2.3 Add the dialog and backdrop styles to `src/styles/main.css` using existing tokens, with `z-index` above Settings, phone-width sizing, and reduced-motion handling
- [x] 2.4 Update `src/ui/topBar.ts` to show the best-photos line in the stage hint when no grid exists (exported constant), leaving the grid text unchanged

## 3. Verification & Empirical Audit

- [x] 3.1 Run full regression and the build; list any changed pre-existing assertion with the reason
- [x] 3.2 Check in real Chromium (production build): desktop and phone open/close, Settings interplay, blocked-preview hint, screenshots saved to `evidence/`
- [x] 3.3 Sync the delta spec into `openspec/specs`, run `openspec validate --specs --strict`, and populate `verification.md` with the requirement adherence matrix and execution logs

## 4. Remove and Deprecate the PDF Export

- [ ] 4.1 Add failing tests: no `export-pdf` button, no page-size/template controls, no `exportOptions` or `setExportOptions` in the store (and update the existing tests that still expect them)
- [ ] 4.2 Remove the Export PDF button, busy label, inline error line, `exportPdf`/`download` injection, `downloadPdf`, and filename helper from `src/ui/topBar.ts`
- [ ] 4.3 Remove the Page Size, `Include faint template`, and Template Cell Size rows from `src/ui/settingsPopover.ts`
- [ ] 4.4 Remove `exportOptions`, `setExportOptions`, and the export types and constants from `src/store/gridStore.ts` and `src/types/pipeline.ts`
- [ ] 4.5 Delete `src/engine/pdfExporter.ts`, `src/engine/guideBuilder.ts`, and their tests; delete the export blocks of `touchAndExport.test.ts`, `gridStore.test.ts`, and `filtersUi.test.ts`
- [ ] 4.6 Run `npm uninstall pdf-lib --package-lock-only`; confirm `npm ci --dry-run` is in sync and the build no longer bundles `pdf-lib`
- [ ] 4.7 Search `src`, `index.html`, and `package.json` for leftover `pdf`, `exportOptions`, `guideBuilder`, and `export-pdf` references and clean up any CSS used only by them
- [ ] 4.8 Sync the deltas: update `design-language` and `filter-experiments-ui`, remove the `pdf-export` and `guide-builder` main specs, run `openspec validate --specs --strict`, and update `verification.md`
- [ ] 4.9 Re-check in real Chromium that the top bar and Settings no longer show any PDF control, and refresh screenshots in `evidence/`
