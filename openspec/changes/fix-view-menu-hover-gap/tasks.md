## 1. Test Scaffolding (TDD)

- [ ] 1.1 Branch from `origin/master`, run `npm test` and `npm run build` before any edit, and record the baseline file and test counts in `verification.md`
- [ ] 1.2 Write failing fake-timer tests in `src/ui/__tests__/ui.test.ts` for the `150 ms` close delay, re-entry cancellation, `:hover` re-validation, immediate close on Escape/selection/outside press/focus-out, non-hover devices, and dispose cleanup
- [ ] 1.3 Write the failing source-level guard that the bridge and dropdown offset use the shared `--view-menu-gap` and `--view-menu-border` variables
- [ ] 1.4 Run `evidence/gap-sweep.mjs` against the unfixed build and record that it closes at the dead line (red)

## 2. Implementation

- [ ] 2.1 In `src/styles/main.css` add `--view-menu-gap` and `--view-menu-border`, use them for the dropdown offset and border, and size the `::before` bridge to `gap + border` starting at `-(gap + border)`
- [ ] 2.2 In `src/ui/topBar.ts` replace the immediate hover close with the `150 ms` hover-intent timer (cancel on enter, re-check `:hover` on fire, clear on other close paths and on dispose)

## 3. Verification & Empirical Audit

- [ ] 3.1 Run full regression (`npm test`) and `npm run build`; verify clean passes and that all pre-existing tests are unchanged
- [ ] 3.2 Re-run `evidence/gap-sweep.mjs` (DPR 1 and 2, and zoom 110% to 150%), confirm `none` closed and the mid-gap rest test stays open, and record the output; note Firefox and Safari as manual review
- [ ] 3.3 Populate `verification.md` with the Requirement Adherence Matrix, resolved assumptions, and verbatim execution logs
