# Patch Ledger: grid-line-legibility

## Patch Ledger
| Patch ID | Date | Trigger / Feedback Source | Target Files | Status |
| :--- | :--- | :--- | :--- | :--- |
| `PATCH-01` | 2026-12-02 | Code Review (`openspec-pr-review` of PR #7) | `src/ui/gridLines.ts`, `src/ui/gridCanvas.ts`, `src/ui/gridLineInk.ts`, `src/ui/topBar.ts`, `src/types/pipeline.ts`, `src/store/gridStore.ts`, `src/ui/__tests__/{gridLines,ui}.test.ts`, change artifacts | DONE |

---

### [PATCH-01] Rebase past the PDF removal, memoise grid lines, fix stale docs
- **Date**: 2026-12-02
- **Feedback Source**: Code Review (`openspec-pr-review` of https://github.com/slowbutfast/rgb-pencil/pull/7)
- **Reported Issue**:
  ```
  Critical 1: PR is CONFLICTING. master removed the PDF export (da655ad); the branch modifies
              src/engine/pdfExporter.ts and its tests, which no longer exist.
  Critical 2: proposal.md "Deprecation note" says the PDF export is deprecated with removal date
              "not specified"; it was already removed in da655ad with REMOVED deltas.
  Critical 3: Five stale planning commits (default-gamut-aware-matching, fix-view-menu-hover-gap,
              first-run-placeholder-image) ride along and cause add/add conflicts.
  Important 4: gridCanvas.ts:342 re-runs collectGridLines on every redraw, including every
              hover pointermove (~5.4 ms at 96x72 Stripes) though lines cannot change on hover.
  Important 5: gridLines.test.ts:272 asserts median < 8 ms wall clock; 1.5x headroom will flake on CI.
  Nit 6: gridLineInk.ts:4 comment refers to --canvas-grid-ink-* tokens that were deliberately dropped.
  ```
- **Root Cause**: The branch was cut from a local `master` 12 commits behind `origin/master`, so neither the PDF removal nor the merged planning artifacts were visible. The draw path had no notion of which state lines depend on, so any store commit re-inked everything.
- **Target Files**: as in the ledger.
- **Resolution**:
  1. `git rebase --onto origin/master ab81937`: only the three `grid-line-legibility` commits are replayed. Conflicts resolved by keeping `master`'s PDF removal (deleted `pdfExporter.ts` and its test stay deleted; `ExportOptions` and the export UI stay gone) and keeping both sides' appended `ui.test.ts` blocks. `specs/pdf-export/` removed from the change.
  2. `createGridLineCache()` in `gridLines.ts`: single-entry memo keyed on `grid`, `completed` (identity; the store always replaces the Set), `mode`, `subgridSize`, `cellSize`, `originX/Y`. `gridCanvas.ts` uses it.
  3. Timing test replaced by two deterministic tests (cache hit on equal input, cache miss on each key).
  4. Comment fixed; proposal, architecture, tasks, tests, research and verification updated to describe the removal as fact (commit `da655ad`), not a pending deprecation.
- **Verification Command**: `npx tsc --noEmit && npx vitest run && npm run build && openspec validate grid-line-legibility`
- **Status**: DONE: `388 passed (388)` (`master` alone: `340`), `tsc` clean.
