// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

import { runPipeline } from '../../engine/pipeline';
import type { EngineClient } from '../../types/pipeline';
import { createGridStore, type GridStore, type GridStoreOptions } from '../gridStore';
import type { ProjectDatabase } from '../projectDb';
import { losslessCodec, MemoryStorage, openTestDb, sampleBitmap } from './support';

let dbCounter = 0;
const dbs: ProjectDatabase[] = [];
const stores: GridStore[] = [];
let clock = 5000;

async function makeDb(): Promise<ProjectDatabase> {
  dbCounter += 1;
  const db = await openTestDb(`placeholder-${dbCounter}-${Math.random().toString(16).slice(2)}`);
  dbs.push(db);
  return db;
}

function makeStore(db: ProjectDatabase | null, overrides: Partial<GridStoreOptions> = {}): GridStore {
  const client: EngineClient = { process: async (request) => runPipeline(request) };
  let id = 0;
  const store = createGridStore({
    client,
    db,
    codec: losslessCodec(),
    storage: new MemoryStorage(),
    now: () => (clock += 1),
    randomId: () => `placeholder-project-${++id}-${Math.random().toString(16).slice(2)}`,
    debounceMs: 5,
    channel: null,
    ...overrides,
  });
  stores.push(store);
  return store;
}

afterEach(() => {
  while (stores.length > 0) stores.pop()?.dispose();
  while (dbs.length > 0) dbs.pop()?.close();
  vi.restoreAllMocks();
});

describe('placeholder image', () => {
  it('creates no project, writes nothing, and offers no same-image resume', async () => {
    const db = await makeDb();
    const image = sampleBitmap(32, 48, 3);

    // A saved project made from the very same image must not trigger a resume offer.
    const first = makeStore(db);
    await first.loadImage(image, { name: 'same.png' });
    first.toggleCell(1, 1);
    await first.flushNow();
    const projectsBefore = await db.list();
    expect(projectsBefore).toHaveLength(1);

    const put = vi.spyOn(db, 'put');
    const store = makeStore(db);
    await store.loadImage(image, { placeholder: true });

    const state = store.getState();
    expect(state.placeholder).toBe(true);
    expect(state.projectId).toBeNull();
    expect(state.sameImageOffer).toBeNull();
    expect(state.grid).not.toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(await db.list()).toHaveLength(1);
  });

  it('recomputes on settings changes without creating a project or saving', async () => {
    const db = await makeDb();
    const put = vi.spyOn(db, 'put');
    const store = makeStore(db);
    await store.loadImage(sampleBitmap(32, 48, 5), { placeholder: true });

    await store.setCols(40);
    await store.setContrast(1.2);
    await store.setDither(false);
    await store.flushNow();

    expect(store.getState().grid?.cols).toBe(40);
    expect(store.getState().projectId).toBeNull();
    expect(put).not.toHaveBeenCalled();
    expect(await db.list()).toHaveLength(0);
  });

  it('blocks marking cells and the project actions', async () => {
    const db = await makeDb();
    const store = makeStore(db);
    await store.loadImage(sampleBitmap(32, 48, 6), { placeholder: true });

    store.toggleCell(1, 1);
    store.paintCell(2, 2, true);
    expect(store.getState().completedCells.size).toBe(0);

    const exported = await store.exportProject();
    expect(exported.ok).toBe(false);
    await expect(store.startNewDrawingFromImage()).resolves.toMatchObject({
      ok: false,
      reason: 'no-project',
    });
    expect(await db.list()).toHaveLength(0);
  });

  it('is replaced by a real image that behaves like any other', async () => {
    const db = await makeDb();
    const store = makeStore(db);
    await store.loadImage(sampleBitmap(32, 48, 7), { placeholder: true });
    expect(store.getState().placeholder).toBe(true);

    await store.loadImage(sampleBitmap(32, 24, 8), { name: 'mine.png' });
    expect(store.getState().placeholder).toBe(false);

    store.toggleCell(1, 1);
    await store.flushNow();
    expect(store.getState().completedCells.size).toBe(1);
    expect(store.getState().projectId).not.toBeNull();
    expect(await db.list()).toHaveLength(1);
  });

  it('is replaced when a saved project is opened', async () => {
    const db = await makeDb();
    const first = makeStore(db);
    await first.loadImage(sampleBitmap(32, 24, 9), { name: 'saved.png' });
    first.toggleCell(2, 2);
    await first.flushNow();
    const id = first.getState().projectId!;

    const store = makeStore(db);
    await store.loadImage(sampleBitmap(32, 48, 10), { placeholder: true });
    await expect(store.openProject(id)).resolves.toMatchObject({ ok: true });

    expect(store.getState().placeholder).toBe(false);
    expect(store.getState().projectId).toBe(id);
    expect(store.getState().completedCells.size).toBe(1);
  });

  it('showPlaceholder loads the image from the seam without a project', async () => {
    const db = await makeDb();
    const sample = sampleBitmap(32, 48, 11);
    const store = makeStore(db, { placeholderImage: () => sample });

    await store.showPlaceholder();

    expect(store.getState().placeholder).toBe(true);
    expect(store.getState().grid).not.toBeNull();
    expect(store.getState().projectId).toBeNull();
    expect(await db.list()).toHaveLength(0);
  });

  it('accepts an asynchronous seam', async () => {
    const db = await makeDb();
    const sample = sampleBitmap(32, 48, 12);
    const store = makeStore(db, { placeholderImage: async () => sample });
    await store.showPlaceholder();
    expect(store.getState().placeholder).toBe(true);
  });

  it('stays empty and silent when the seam returns null or rejects', async () => {
    const db = await makeDb();
    const empty = makeStore(db, { placeholderImage: async () => null });
    await expect(empty.showPlaceholder()).resolves.toBeUndefined();
    expect(empty.getState().grid).toBeNull();
    expect(empty.getState().placeholder).toBe(false);

    const failing = makeStore(db, {
      placeholderImage: async () => {
        throw new Error('network down');
      },
    });
    await expect(failing.showPlaceholder()).resolves.toBeUndefined();
    expect(failing.getState().grid).toBeNull();
    expect(failing.getState().banners).toHaveLength(0);
  });

  it('never replaces an image the user loaded while the placeholder was still downloading', async () => {
    const db = await makeDb();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const sample = sampleBitmap(32, 48, 13);
    const store = makeStore(db, {
      placeholderImage: async () => {
        await gate;
        return sample;
      },
    });

    const pending = store.showPlaceholder();
    await store.loadImage(sampleBitmap(32, 24, 14), { name: 'quick.png' });
    release();
    await pending;

    expect(store.getState().placeholder).toBe(false);
    expect(store.getState().grid?.rows).toBe(Math.round(store.getState().grid!.cols * (24 / 32)));
  });

  it('does not replace an image that is already showing', async () => {
    const db = await makeDb();
    const store = makeStore(db, { placeholderImage: () => sampleBitmap(32, 48, 15) });
    await store.loadImage(sampleBitmap(32, 24, 16), { name: 'already.png' });

    await store.showPlaceholder();

    expect(store.getState().placeholder).toBe(false);
  });

  it('shows the placeholder, unsaved, after the last project is deleted', async () => {
    const db = await makeDb();
    const sample = sampleBitmap(32, 48, 17);
    const store = makeStore(db, { placeholderImage: () => sample });
    await store.loadImage(sampleBitmap(32, 24, 18), { name: 'only.png' });
    store.toggleCell(1, 1);
    await store.flushNow();
    const id = store.getState().projectId!;

    await expect(store.deleteProject(id)).resolves.toMatchObject({ ok: true });

    const state = store.getState();
    expect(state.placeholder).toBe(true);
    expect(state.projectId).toBeNull();
    expect(state.projectName).toBeNull();
    expect(state.grid).not.toBeNull();
    expect(await db.list()).toHaveLength(0);
  });
});
