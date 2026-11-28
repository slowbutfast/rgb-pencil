> [!NOTE]
> This document specifies **technical system architecture only** (data flow, storage, APIs, concurrency, state synchronization, and security).
> All visual, aesthetic, and UI design decisions (colors, typography, component styling, responsive layout) must be defined in `design.md`.

## Context

Today the app draws three procedural scenes on a canvas, loads `Tree` synchronously at startup (`src/main.ts`), offers three chips in Settings, and turns the image into a saved project named `Sample scene` on the first change. A project is only created lazily: `loadImage` leaves `projectId: null` and `afterMutation()` calls `ensureProject()` on the first mutation. The store receives a synchronous `sampleImage()` dependency used for two fallbacks (deleting the open project, a project deleted in another tab). The maintainer wants a single real photograph as an unlabeled, ephemeral placeholder that vanishes when the user loads their own image.

Constraints: 100% client-side; no new dependencies; uploads and the placeholder decode identically; resuming a project still happens before first grid paint; nothing is persisted for the placeholder.

## System Architecture Diagram

```mermaid
flowchart TD
    Boot["main.ts boot"] --> Resume["store.resumeLastProject() (local, awaited before mount)"]
    Resume --> Mount["mount UI"]
    Mount -->|"nothing resumed"| Load["loadPlaceholderImage()"]
    Load --> Fetch["fetch(placeholder.jpg url) -> Blob"]
    Fetch --> File["new File([blob], 'placeholder.jpg')"]
    File --> Dec["readImageFile(file) (same path as upload)"]
    Dec --> Img["SourceImage"]
    Img -->|"store.loadImage(img, { placeholder: true })"| Store["gridStore: placeholder = true, projectId = null"]
    Fetch -. "fail: silent" .-> Empty["empty stage"]
    Store --> Gate["placeholder gate: no completion, no project, no autosave, no db"]
    Up["upload / drop / import / open project"] -->|"placeholder = false"| Store
    Fallback["delete last project / deleted elsewhere"] -->|"placeholderImage()"| Load
```

## Goals / Non-Goals

**Goals:**
- One real photograph as an unlabeled preview that is never saved and disappears on the user's first real image.
- First-load cost stays small (one optimized image, fetched only when needed); the shell never waits on the network.
- Reuse existing seams (the store's injected image seam, the upload decoder, the completion guards).

**Non-Goals:**
- More than one placeholder, a picker, a gallery, or any pipeline change.
- Persisting or naming the placeholder; letting it be drawn on.

## Technical Decisions

### 1. The placeholder is ephemeral store state, not a project
- **Decision**: Add `placeholder: boolean` to `GridStoreState` and a `LoadImageOptions.placeholder` flag. `loadImage(image, { placeholder: true })` prepares the working bitmap and recomputes the grid but skips `db.findBySourceHash`, `sameImageOffer`, `refreshProjects`, and project creation. `afterMutation()` returns immediately while `placeholder` is true, so settings changes recompute the grid but create no project and schedule no autosave. Every path that loads a real image (`loadImage` without the flag, `applyLoadedProject`, `importProject`) sets `placeholder: false`.
- **Rationale**: A project is already created lazily, so "an image with no project and no persistence" is a small variation, with no new storage. It satisfies "it disappears when you upload" because the next real `loadImage` simply replaces state.
- **Alternatives**: A saved project named by label (rejected, it would persist, be listed, and need a name); a separate overlay canvas (rejected, would duplicate rendering and inspection).

### 2. Preview-only through the existing completion guards
- **Decision**: `toggleCell`/`paintCell` return early when `state.placeholder` (alongside the read-only and filter guards); `gridCanvas.ts` ignores completion pointer paths; the inspector disables `Mark Done / Undo` and shows `Preview — upload an image to start marking cells`; `exportProject` and `startNewDrawingFromImage` return `{ ok: false, reason: 'no-project' }`, and their Settings controls are disabled. Inspection, view modes, Squint, settings, filters, and PDF export are unaffected.
- **Rationale**: The same enforcement points already exist for read-only tabs and experimental filters; enforcing in the store (not only the UI) keeps any future caller safe.
- **Alternatives**: Allowing marking by auto-creating a project (rejected, contradicts "disappears").

### 3. The store's image seam is renamed and made asynchronous
- **Decision**: `sampleImage` becomes `placeholderImage?: () => SourceImage | null | Promise<SourceImage | null>`. The two fallback sites `await` it and call `loadImage(image, { placeholder: true })`; `null` or a rejection leaves the stage empty with no message. The old notice text `Opened the sample scene.` becomes nothing (the existing notice keeps only `This project was deleted in another tab.`). The two test files that inject a synchronous fake are updated to the new name; synchronous fakes remain valid.
- **Rationale**: One seam, already injected; the name now matches the concept.
- **Alternatives**: Keeping the name `sampleImage` (rejected, it would keep the old concept alive in code).

### 4. Bundle one optimized derivative and decode it like an upload
- **Decision**: `src/assets/placeholder.jpg` (long edge `1024` px, JPEG quality about `0.85`, at most `300 KB`), imported with Vite `?url`; credits in `src/assets/CREDITS.md`; the `3.1 MB` original stays untracked in `images/demo/`. `loadPlaceholderImage(deps?)` in `src/ui/placeholderImage.ts` fetches the URL, wraps the `Blob` in a `File`, and calls `readImageFile`; `deps` injects `fetch` and the decoder for tests.
- **Rationale**: Hashed, cacheable URL, nothing inlined, and identical EXIF/orientation/colour handling as an upload.
- **Alternatives**: Shipping the original (rejected, `3.1 MB`); a data URL (rejected, bloats the bundle).

### 5. Boot order: resume, mount, then placeholder
- **Decision**: `main.ts` awaits `resumeLastProject()` before mounting (local and fast), mounts all UI modules, then starts `loadPlaceholderImage()` only when nothing was resumed.
- **Rationale**: The network wait must not delay the shell, and the local resume wait protects first paint for returning users.
- **Alternatives**: Awaiting the placeholder before mount (rejected, blank screen on slow networks).

### 6. Remove the procedural scenes and their UI
- **Decision**: Delete `src/engine/sampleScenes.ts`, the `Sample Scenes` row and chips in `index.html`, the chip wiring in `settingsPopover.ts`, and CSS only they used.
- **Rationale**: The user wants nothing named or offered; dead code is a cost.

## Risks / Trade-offs

- [A silent failure leaves an empty canvas] → The existing empty state and `Drop any image` prompt guide the user; the failure is logged to the console only.
- [A portrait placeholder gives small cells (about `7` px)] → Accepted; the grid adapts to the stage; verified at `1280×800` and `1280×720`.
- [Users may try to mark cells on the placeholder] → The inspector hint tells them to upload an image.
- [Leaking placeholder state into persistence] → Guards in `afterMutation`, `ensureProject` callers, and project actions, plus tests that assert zero database writes.
- [Merge conflicts with `default-gamut-aware-matching` in `loadImage`] → Independent edits; land either first and rebase.
- [Test churn] → Chips and `Sample scene` assertions change; hooks and synchronous fakes for the seam are preserved.

## Migration & Rollback Plan

- No stored-data migration: existing projects keep their own images. Rollback: revert the commit; the procedural scenes return.

## Open Questions

- None. (Harold was dropped; Pexels terms are recorded in `CREDITS.md` for the maintainer to confirm.)
