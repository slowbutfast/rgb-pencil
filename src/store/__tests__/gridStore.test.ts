import { describe, expect, it, vi } from 'vitest';

import { getPalette } from '../../engine/palettes';
import {
  DEFAULT_SETTINGS,
  type EngineClient,
  type MatchedGrid,
  type ShadingStateId,
  type SourceImage,
} from '../../types/pipeline';
import { createGridStore, type StorageLike } from '../gridStore';
import * as gridStoreModule from '../gridStore';
import type { LockManagerLike } from '../projectLock';
import { MemoryProjectDatabase, losslessCodec } from './support';

/**
 * The Squint view state exposes one pure selector instead of duplicating the
 * `squintPeek ? 'squint' : viewMode` rule in every UI module. The namespace
 * access keeps this file loadable on the red run, where the selector does not
 * exist yet, so the failures stay inside the new tests.
 */
function effectiveMode(state: { viewMode: string; squintPeek: boolean }): string {
  const selector = (
    gridStoreModule as unknown as {
      selectEffectiveMode?: (value: { viewMode: string; squintPeek: boolean }) => string;
    }
  ).selectEffectiveMode;
  if (!selector) throw new Error('selectEffectiveMode is not exported from gridStore');
  return selector(state);
}

function image(width: number, height: number, seed = 0): SourceImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = (i + seed) % 256;
    data[i * 4 + 1] = (i * 3 + seed) % 256;
    data[i * 4 + 2] = (i * 7 + seed) % 256;
    data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

function makeGrid(
  cols: number,
  rows: number,
  hash = `h${cols}x${rows}`,
): MatchedGrid {
  const count = cols * rows;
  const ri = new Uint8Array(count);
  const gi = new Uint8Array(count);
  const bi = new Uint8Array(count);
  const target = new Uint8ClampedArray(count * 3);
  for (let i = 0; i < count; i += 1) {
    ri[i] = (i % 5) as ShadingStateId;
    gi[i] = ((i + 1) % 5) as ShadingStateId;
    bi[i] = ((i + 2) % 5) as ShadingStateId;
    target[i * 3] = 10;
    target[i * 3 + 1] = 20;
    target[i * 3 + 2] = 30;
  }
  return {
    cols,
    rows,
    ri,
    gi,
    bi,
    deltaE: new Float32Array(count).fill(1.5),
    target,
    palette: getPalette('reflective'),
    sourceHash: hash,
  };
}

function fakeClient(): EngineClient {
  return {
    async process(request) {
      const cols = request.settings.cols;
      const rows = Math.max(8, Math.round(cols * (request.image.height / request.image.width)));
      return { grid: makeGrid(cols, rows, `h${cols}x${rows}-${request.image.data.length}`) };
    },
  };
}

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>();

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  keys(): string[] {
    return [...this.map.keys()];
  }
}

const throwingStorage: StorageLike = {
  getItem() {
    throw new Error('SecurityError: storage denied');
  },
  removeItem() {
    throw new Error('SecurityError: storage denied');
  },
};

describe('createGridStore', () => {
  it('starts with the specified default settings and no grid', () => {
    const store = createGridStore({ client: fakeClient() });
    const state = store.getState();

    expect(state.settings).toEqual(DEFAULT_SETTINGS);
    expect(state.settings).toMatchObject({
      cols: 56,
      contrast: 1.45,
      palette: 'reflective',
      dither: true,
      ditherStrength: 0.85,
    });
    expect(state.grid).toBeNull();
    expect(state.viewMode).toBe('grid');
    expect(state.hoveredCell).toBeNull();
    expect(state.completedCells.size).toBe(0);
  });

  it('toggles a single cell on click and notifies subscribers', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));

    const listener = vi.fn();
    store.subscribe(listener);

    store.toggleCell(10, 5);
    expect(store.getState().completedCells.has('10,5')).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    store.toggleCell(10, 5);
    expect(store.getState().completedCells.has('10,5')).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('paints a drag gesture in one consistent direction', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));

    store.paintCell(0, 0, true);
    store.paintCell(1, 0, true);
    store.paintCell(2, 0, true);
    expect(store.getState().completedCells.size).toBe(3);

    // A second drag starting on a completed cell paints the undo direction.
    store.paintCell(2, 0, false);
    store.paintCell(1, 0, false);
    expect([...store.getState().completedCells]).toEqual(['0,0']);
  });

  it('clears every completed cell on reset', async () => {
    const storage = new MemoryStorage();
    const store = createGridStore({ client: fakeClient(), storage });
    await store.loadImage(image(320, 240));

    store.toggleCell(1, 1);
    store.toggleCell(2, 2);
    store.resetCompleted();

    expect(store.getState().completedCells.size).toBe(0);
    expect(storage.keys()).toHaveLength(0);
  });

  it('refuses a width change while cells are done and allows it after Reset', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));

    store.toggleCell(55, 41);
    store.toggleCell(10, 5);
    expect(store.getState().completedCells.size).toBe(2);

    await expect(store.setCols(16)).resolves.toMatchObject({ ok: false, reason: 'locked' });
    expect(store.getState().grid?.cols).toBe(56);
    expect(store.getState().completedCells.size).toBe(2);

    store.resetCompleted();
    await expect(store.setCols(16)).resolves.toMatchObject({ ok: true });
    const state = store.getState();
    expect(state.grid?.cols).toBe(16);
    expect(state.grid?.rows).toBe(12);
    expect(state.completedCells.size).toBe(0);
  });

  it('unsubscribes cleanly', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));

    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    unsubscribe();

    store.toggleCell(3, 3);
    expect(listener).not.toHaveBeenCalled();
  });

  it('never writes the superseded rgb-pencil:v1 localStorage keys', async () => {
    const storage = new MemoryStorage();
    const store = createGridStore({ client: fakeClient(), storage });
    await store.loadImage(image(320, 240));
    store.toggleCell(4, 4);
    store.toggleCell(5, 6);
    await store.flushNow();

    expect(storage.keys()).toHaveLength(0);
  });

  it('falls back to in-memory progress when localStorage throws', async () => {
    const store = createGridStore({ client: fakeClient(), storage: throwingStorage });
    await store.loadImage(image(320, 240));

    expect(() => store.toggleCell(1, 2)).not.toThrow();
    expect(store.getState().completedCells.has('1,2')).toBe(true);

    expect(() => store.resetCompleted()).not.toThrow();
    expect(store.getState().completedCells.size).toBe(0);
  });

  it('clears previous completions when a different image is loaded', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));
    store.toggleCell(9, 9);

    await store.loadImage(image(160, 120, 17));
    expect(store.getState().completedCells.size).toBe(0);
  });

  it('tracks view mode and the hovered cell', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));

    store.setViewMode('stripes');
    expect(store.getState().viewMode).toBe('stripes');

    store.setHovered({ col: 3, row: 4 });
    expect(store.getState().hoveredCell).toEqual({ col: 3, row: 4 });

    store.setHovered(null);
    expect(store.getState().hoveredCell).toBeNull();
  });

  it('clamps width changes into the 16-96 range', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));

    await store.setCols(4);
    expect(store.getState().settings.cols).toBe(16);

    await store.setCols(400);
    expect(store.getState().settings.cols).toBe(96);
  });

  it('tracks pending and idle pipeline status and a monotonic latestJobId', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    expect(store.getState().status).toBe('idle');
    expect(store.getState().latestJobId).toBe(0);

    const loading = store.loadImage(image(320, 240));
    expect(store.getState().status).toBe('pending');
    const firstJobId = store.getState().latestJobId;
    expect(firstJobId).toBeGreaterThan(0);

    await loading;
    expect(store.getState().status).toBe('idle');
    expect(store.getState().latestJobId).toBeGreaterThanOrEqual(firstJobId);

    await store.setCols(64);
    expect(store.getState().status).toBe('idle');
    expect(store.getState().latestJobId).toBeGreaterThan(firstJobId);
  });

  it('keeps the last good grid and surfaces an error when a run fails', async () => {
    let calls = 0;
    const flaky: EngineClient = {
      async process(request) {
        calls += 1;
        if (calls > 1) throw new Error('worker crashed');
        const cols = request.settings.cols;
        return { grid: makeGrid(cols, 42, 'good') };
      },
    };
    const store = createGridStore({ client: flaky, storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));
    const goodGrid = store.getState().grid;
    expect(goodGrid).not.toBeNull();

    await store.setCols(64);
    const state = store.getState();
    expect(state.grid).toBe(goodGrid);
    expect(state.status).toBe('error');
    expect(state.error).toContain('worker crashed');
  });

  it('prepares the working bitmap once per image, bounded to 512 px', async () => {
    const seen: Array<{ width: number; height: number }> = [];
    const recording: EngineClient = {
      async process(request) {
        seen.push({ width: request.image.width, height: request.image.height });
        return { grid: makeGrid(request.settings.cols, 12, 'bounded') };
      },
    };
    const store = createGridStore({ client: recording, storage: new MemoryStorage() });
    const photo: SourceImage = {
      width: 4032,
      height: 3024,
      data: new Uint8ClampedArray(4032 * 3024 * 4),
    };

    await store.loadImage(photo);
    expect(seen[0]).toEqual({ width: 512, height: 384 });

    await store.setCols(64);
    expect(seen[1]).toEqual({ width: 512, height: 384 });
    expect(seen).toHaveLength(2);
  });

  it('invalidates client work when a new image is loaded', async () => {
    let invalidations = 0;
    const client: EngineClient = {
      ...fakeClient(),
      invalidate() {
        invalidations += 1;
      },
    };
    const store = createGridStore({ client, storage: new MemoryStorage() });

    await store.loadImage(image(320, 240));
    expect(invalidations).toBe(1);
    await store.loadImage(image(160, 120, 17));
    expect(invalidations).toBe(2);
  });

  it('tracks the last pointer type', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    expect(store.getState().lastPointerType).toBe('mouse');
    store.setLastPointerType('touch');
    expect(store.getState().lastPointerType).toBe('touch');
    store.setLastPointerType('pen');
    expect(store.getState().lastPointerType).toBe('pen');
  });
});

describe('Squint view state', () => {
  it('starts with a 0.75-cell Focus radius and a non-peeking grid mode', () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    const state = store.getState();

    expect(state.viewMode).toBe('grid');
    expect(state.blurCells).toBe(0.75);
    expect(state.squintPeek).toBe(false);
    expect(state.painting).toBe(false);
    expect(effectiveMode(state)).toBe('grid');
  });

  it('accepts Squint, clamps blurCells into 0..1.5, and resolves effectiveMode', () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });

    store.setViewMode('squint');
    expect(store.getState().viewMode).toBe('squint');
    expect(effectiveMode(store.getState())).toBe('squint');

    store.setBlurCells(-2);
    expect(store.getState().blurCells).toBe(0);

    store.setBlurCells(99);
    expect(store.getState().blurCells).toBe(1.5);

    store.setBlurCells(0.4);
    expect(store.getState().blurCells).toBe(0.4);
  });

  it('keeps squintPeek and painting transient and independent of viewMode', () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });

    store.setViewMode('stripes');
    store.setSquintPeek(true);
    expect(store.getState().viewMode).toBe('stripes');
    expect(store.getState().squintPeek).toBe(true);
    expect(effectiveMode(store.getState())).toBe('squint');

    store.setPainting(true);
    expect(store.getState().painting).toBe(true);
    expect(effectiveMode(store.getState())).toBe('squint');

    store.setSquintPeek(false);
    expect(store.getState().squintPeek).toBe(false);
    expect(effectiveMode(store.getState())).toBe('stripes');
    expect(store.getState().painting).toBe(true);

    store.setPainting(false);
    expect(store.getState().painting).toBe(false);
    expect(store.getState().viewMode).toBe('stripes');
  });

  it('never dirties or persists the project and still works in a read-only tab', async () => {
    const denyLocks: LockManagerLike = {
      async request(_name, _options, callback) {
        await callback(null);
        return undefined;
      },
    };
    const db = new MemoryProjectDatabase();
    const store = createGridStore({
      client: fakeClient(),
      db,
      codec: losslessCodec(),
      storage: new MemoryStorage(),
      locks: denyLocks,
      channel: null,
      debounceMs: 5,
    });

    await store.loadImage(image(320, 240));
    store.toggleCell(0, 0);
    await store.flushNow();
    expect(store.getState().readOnly).toBe(true);
    expect(store.getState().projectId).not.toBeNull();

    const doneBefore = store.getState().completedCells.size;
    const recordBefore = await db.get(store.getState().projectId!);
    const put = vi.spyOn(db, 'put');
    const putWithImage = vi.spyOn(db, 'putWithImage');

    store.setViewMode('squint');
    store.setBlurCells(1.25);
    store.setSquintPeek(true);
    store.setPainting(true);
    store.setSquintPeek(false);
    store.setPainting(false);
    await store.flushNow();

    expect(put).not.toHaveBeenCalled();
    expect(putWithImage).not.toHaveBeenCalled();
    expect(store.getState().completedCells.size).toBe(doneBefore);
    expect(store.getState().blurCells).toBe(1.25);
    expect(store.getState().viewMode).toBe('squint');
    expect(store.getState().saveStatus).not.toBe('error');

    const recordAfter = await db.get(store.getState().projectId!);
    expect(recordAfter.ok && recordAfter.project.doneCount).toBe(doneBefore);
    if (recordBefore.ok && recordAfter.ok) {
      expect(recordAfter.project.updatedAt).toBe(recordBefore.project.updatedAt);
    }

    store.dispose();
  });
});

describe('experimental colour filters', () => {
  /** A fake client with a valid (8 hex digit) source hash for export/import. */
  function hashClient(): EngineClient {
    return {
      async process(request) {
        const cols = request.settings.cols;
        const rows = Math.max(8, Math.round(cols * (request.image.height / request.image.width)));
        const count = cols * rows;
        const hash = (
          (Math.imul(cols, 2654435761) ^ request.image.data.length) >>>
          0
        ).toString(16).padStart(8, '0');
        return {
          grid: {
            cols,
            rows,
            ri: new Uint8Array(count).fill(1),
            gi: new Uint8Array(count).fill(2),
            bi: new Uint8Array(count).fill(4),
            deltaE: new Float32Array(count).fill(4.2),
            target: new Uint8ClampedArray(count * 3).fill(10),
            palette: getPalette(request.settings.palette),
            sourceHash: hash,
          },
        };
      },
    };
  }

  it('defaults to identity with no active filter or banner', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));

    const state = store.getState();
    expect(state.filters).toEqual({
      blackPoint: 0,
      gains: [1, 1, 1],
      chromaScale: 1,
      errorLimit: null,
      metric: 'de76',
    });
    expect(state.filtersActive).toBe(false);
    expect(state.banners.some((banner) => banner.id === 'filters')).toBe(false);
  });

  it('applies filters, shows the banner, and re-arms it after dismissal', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));

    await expect(store.setFilters({ metric: 'de2000' })).resolves.toEqual({ ok: true });
    let state = store.getState();
    expect(state.filtersActive).toBe(true);
    expect(state.filters.metric).toBe('de2000');
    expect(state.banners.find((banner) => banner.id === 'filters')?.text).toContain(
      'preview only',
    );

    store.dismissBanner('filters');
    expect(store.getState().banners.some((banner) => banner.id === 'filters')).toBe(false);

    await store.setFilters({ chromaScale: 0.9 });
    expect(store.getState().banners.some((banner) => banner.id === 'filters')).toBe(true);

    await store.resetFilters();
    state = store.getState();
    expect(state.filtersActive).toBe(false);
    expect(state.banners.some((banner) => banner.id === 'filters')).toBe(false);
  });

  it('blocks completion while active and locks filters once a cell is done', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));
    await store.setFilters({ blackPoint: 25 });

    store.toggleCell(0, 0);
    store.paintCell(1, 1, true);
    expect(store.getState().completedCells.size).toBe(0);

    await store.resetFilters();
    store.toggleCell(0, 0);
    expect(store.getState().completedCells.size).toBe(1);

    await expect(store.setFilters({ chromaScale: 0.8 })).resolves.toMatchObject({
      ok: false,
      reason: 'locked',
    });
    await expect(store.resetFilters()).resolves.toMatchObject({ ok: false, reason: 'locked' });

    store.resetCompleted();
    await expect(store.setFilters({ chromaScale: 0.8 })).resolves.toMatchObject({ ok: true });
    expect(store.getState().filters.chromaScale).toBe(0.8);
  });

  it('starts a reloaded session at the baseline filters', async () => {
    const first = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await first.loadImage(image(320, 240));
    await first.setFilters({ metric: 'de2000', chromaScale: 1.25 });
    expect(first.getState().filtersActive).toBe(true);

    const reloaded = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await reloaded.loadImage(image(320, 240));
    expect(reloaded.getState().filtersActive).toBe(false);
    expect(reloaded.getState().filters).toEqual({
      blackPoint: 0,
      gains: [1, 1, 1],
      chromaScale: 1,
      errorLimit: null,
      metric: 'de76',
    });
  });

  it('resets filters on a new image and when starting a new drawing', async () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));
    await store.setFilters({ metric: 'de2000', chromaScale: 1.2 });
    expect(store.getState().filtersActive).toBe(true);

    await store.loadImage(image(300, 200, 3), { name: 'second.png' });
    expect(store.getState().filtersActive).toBe(false);
    expect(store.getState().filters.metric).toBe('de76');

    await store.setFilters({ errorLimit: 0.1 });
    await expect(store.startNewDrawingFromImage()).resolves.toMatchObject({ ok: true });
    expect(store.getState().filtersActive).toBe(false);
  });

  it('resets filters when switching projects and on import', async () => {
    const db = new MemoryProjectDatabase();
    const store = createGridStore({
      client: hashClient(),
      db,
      codec: losslessCodec(),
      storage: new MemoryStorage(),
      locks: null,
      channel: null,
      debounceMs: 5,
    });

    await store.loadImage(image(320, 240));
    store.toggleCell(0, 0);
    await store.flushNow();
    const firstId = store.getState().projectId!;
    store.resetCompleted();
    await store.flushNow();

    await store.loadImage(image(300, 200, 3), { name: 'second.png' });
    store.toggleCell(0, 0);
    await store.flushNow();
    expect(store.getState().projectId).not.toBe(firstId);
    store.resetCompleted();
    await store.flushNow();

    await store.setFilters({ metric: 'de2000' });
    await expect(store.openProject(firstId)).resolves.toMatchObject({ ok: true });
    expect(store.getState().filtersActive).toBe(false);

    await store.setFilters({ chromaScale: 0.85 });
    const exported = await store.exportProject();
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;
    expect(exported.text).not.toContain('"filters"');
    const imported = await store.importProject({
      size: exported.text.length,
      text: async () => exported.text,
    });
    expect(imported).toEqual({ ok: true });
    expect(store.getState().filtersActive).toBe(false);
  });

  it('never persists filters or changes updatedAt', async () => {
    const db = new MemoryProjectDatabase();
    const store = createGridStore({
      client: fakeClient(),
      db,
      codec: losslessCodec(),
      storage: new MemoryStorage(),
      locks: null,
      channel: null,
      debounceMs: 5,
    });

    await store.loadImage(image(320, 240));
    store.toggleCell(0, 0);
    await store.flushNow();
    store.resetCompleted();
    await store.flushNow();

    const id = store.getState().projectId!;
    const before = await db.get(id);
    expect(before.ok).toBe(true);
    if (!before.ok) return;

    const put = vi.spyOn(db, 'put');
    await store.setFilters({ gains: [1.15, 0.8, 0.85], blackPoint: 25 });
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(put).not.toHaveBeenCalled();

    const after = await db.get(id);
    expect(after.ok).toBe(true);
    if (!after.ok) return;
    expect(after.project.updatedAt).toBe(before.project.updatedAt);
    expect(JSON.stringify(after.project)).not.toContain('filters');
    expect(after.project.settings).toEqual(before.project.settings);
  });

  it('allows filters in a read-only tab', async () => {
    const denyLocks: LockManagerLike = {
      async request(_name, _options, callback) {
        await callback(null);
        return undefined;
      },
    };
    const db = new MemoryProjectDatabase();
    const writable = createGridStore({
      client: hashClient(),
      db,
      codec: losslessCodec(),
      storage: new MemoryStorage(),
      locks: null,
      channel: null,
      debounceMs: 5,
    });
    await writable.loadImage(image(320, 240));
    writable.toggleCell(0, 0);
    await writable.flushNow();
    const id = writable.getState().projectId!;
    writable.resetCompleted();
    await writable.flushNow();
    writable.dispose();

    const store = createGridStore({
      client: hashClient(),
      db,
      codec: losslessCodec(),
      storage: new MemoryStorage(),
      locks: denyLocks,
      channel: null,
      debounceMs: 5,
    });
    await expect(store.openProject(id)).resolves.toMatchObject({ ok: true });
    expect(store.getState().readOnly).toBe(true);
    expect(store.getState().completedCells.size).toBe(0);

    await expect(store.setFilters({ metric: 'de2000' })).resolves.toEqual({ ok: true });
    expect(store.getState().filtersActive).toBe(true);
  });
});

describe('subgrid size', () => {
  it('defaults to 5, clamps to 2..16, rounds, and ignores equal values', () => {
    const store = createGridStore({ client: fakeClient(), storage: new MemoryStorage() });
    expect(store.getState().subgridSize).toBe(5);

    store.setSubgridSize(1);
    expect(store.getState().subgridSize).toBe(2);
    store.setSubgridSize(17);
    expect(store.getState().subgridSize).toBe(16);
    store.setSubgridSize(4.6);
    expect(store.getState().subgridSize).toBe(5);
    store.setSubgridSize(Number.NaN);
    expect(store.getState().subgridSize).toBe(5);

    const listener = vi.fn();
    store.subscribe(listener);
    listener.mockClear();
    store.setSubgridSize(5);
    expect(listener).not.toHaveBeenCalled();
  });

  it('never re-runs the pipeline or changes settings and sourceHash', async () => {
    const client = fakeClient();
    const process = vi.spyOn(client, 'process');
    const store = createGridStore({ client, storage: new MemoryStorage() });
    await store.loadImage(image(320, 240));
    const settings = store.getState().settings;
    const hash = store.getState().grid!.sourceHash;
    process.mockClear();

    store.setSubgridSize(10);
    await store.flushNow();

    expect(process).not.toHaveBeenCalled();
    expect(store.getState().settings).toEqual(settings);
    expect(store.getState().grid!.sourceHash).toBe(hash);
  });

  it('does not create a project by itself, but the value is saved with the first one', async () => {
    const db = new MemoryProjectDatabase();
    const store = createGridStore({
      client: fakeClient(),
      db,
      codec: losslessCodec(),
      storage: new MemoryStorage(),
      channel: null,
      debounceMs: 5,
    });
    await store.loadImage(image(320, 240));

    store.setSubgridSize(8);
    await store.flushNow();
    expect(store.getState().projectId).toBeNull();
    expect(db.projects.size).toBe(0);

    store.toggleCell(0, 0);
    await store.flushNow();
    const saved = await db.get(store.getState().projectId!);
    expect(saved.ok && saved.project.subgridSize).toBe(8);
    store.dispose();
  });

  it('marks an existing project dirty and writes it through autosave', async () => {
    const db = new MemoryProjectDatabase();
    const store = createGridStore({
      client: fakeClient(),
      db,
      codec: losslessCodec(),
      storage: new MemoryStorage(),
      channel: null,
      debounceMs: 5,
    });
    await store.loadImage(image(320, 240));
    store.toggleCell(0, 0);
    await store.flushNow();
    const id = store.getState().projectId!;

    store.setSubgridSize(12);
    await store.flushNow();
    const saved = await db.get(id);
    expect(saved.ok && saved.project.subgridSize).toBe(12);
    store.dispose();
  });

  it('updates locally but never writes in a read-only tab', async () => {
    const denyLocks: LockManagerLike = {
      async request(_name, _options, callback) {
        await callback(null);
        return undefined;
      },
    };
    const db = new MemoryProjectDatabase();
    const store = createGridStore({
      client: fakeClient(),
      db,
      codec: losslessCodec(),
      storage: new MemoryStorage(),
      locks: denyLocks,
      channel: null,
      debounceMs: 5,
    });
    await store.loadImage(image(320, 240));
    store.toggleCell(0, 0);
    await store.flushNow();
    expect(store.getState().readOnly).toBe(true);

    const put = vi.spyOn(db, 'put');
    store.setSubgridSize(9);
    await store.flushNow();

    expect(store.getState().subgridSize).toBe(9);
    expect(put).not.toHaveBeenCalled();
    store.dispose();
  });
});
