import { afterEach, describe, expect, it, vi } from 'vitest';

import shellHtml from '../../../index.html?raw';
import { runPipeline } from '../../engine/pipeline';
import { createGridStore, type GridStore, type GridStoreOptions, type StorageLike } from '../../store/gridStore';
import type { EngineClient, SourceImage } from '../../types/pipeline';
import { mountGridCanvas } from '../gridCanvas';
import { mountInspectorSidebar } from '../inspectorSidebar';
import { mountSettingsPopover } from '../settingsPopover';
import { mountTopBar } from '../topBar';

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
}

function image(width: number, height: number): SourceImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = (i * 7) % 256;
    data[i * 4 + 1] = (i * 13) % 256;
    data[i * 4 + 2] = (i * 29) % 256;
    data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

const client: EngineClient = { process: async (request) => runPipeline(request) };
const disposers: Array<() => void> = [];
const stores: GridStore[] = [];

function loadShell(): void {
  const start = shellHtml.indexOf('<body>');
  const end = shellHtml.indexOf('</body>');
  const body = shellHtml.slice(start + '<body>'.length, end).replace(/<script[\s\S]*?<\/script>/g, '');
  document.body.innerHTML = body;
}

function byUi<T extends Element = HTMLElement>(name: string): T | null {
  return document.querySelector<T>(`[data-ui="${name}"]`);
}

function mountAll(store: GridStore): void {
  disposers.push(mountGridCanvas(document.body, store));
  disposers.push(mountInspectorSidebar(document.body, store));
  disposers.push(mountTopBar(document.body, store));
  disposers.push(mountSettingsPopover(document.body, store));
}

function newStore(overrides: Partial<GridStoreOptions> = {}): GridStore {
  const store = createGridStore({ client, storage: new MemoryStorage(), ...overrides });
  stores.push(store);
  return store;
}

afterEach(() => {
  while (disposers.length > 0) disposers.pop()?.();
  while (stores.length > 0) stores.pop()?.dispose();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('placeholder in the UI', () => {
  it('has no sample chips and no sample heading in the shell', () => {
    loadShell();
    expect(byUi('sample')).toBeNull();
    expect(document.body.textContent ?? '').not.toMatch(/sample scenes/i);
  });

  it('never names or offers the placeholder in visible text', async () => {
    loadShell();
    const store = newStore();
    mountAll(store);
    await store.loadImage(image(64, 96), { placeholder: true });
    store.setHovered({ col: 2, row: 3 });

    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/\b(sample|demo|placeholder|christmas|tree)\b/i);
  });

  it('tells the user to upload an image and disables marking while it shows', async () => {
    loadShell();
    const store = newStore();
    mountAll(store);
    await store.loadImage(image(64, 96), { placeholder: true });
    store.setHovered({ col: 2, row: 3 });

    expect(byUi('hint')?.textContent).toBe('Preview — upload an image to start marking cells');
    expect((byUi('mark-done') as HTMLButtonElement).disabled).toBe(true);
  });

  it('disables the project actions while it shows', async () => {
    loadShell();
    const store = newStore();
    mountAll(store);
    await store.loadImage(image(64, 96), { placeholder: true });

    expect((byUi('project-export') as HTMLButtonElement).disabled).toBe(true);
    expect((byUi('project-new') as HTMLButtonElement).disabled).toBe(true);
  });

  it('mounts the shell before a slow placeholder arrives, and uploading replaces it', async () => {
    loadShell();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const store = newStore({
      placeholderImage: async () => {
        await gate;
        return image(64, 96);
      },
    });
    mountAll(store);

    // The interface is interactive while the placeholder is still downloading.
    expect(byUi('settings-trigger')).not.toBeNull();
    expect(byUi('progress')).not.toBeNull();
    expect(store.getState().grid).toBeNull();

    const pending = store.showPlaceholder();
    release();
    await pending;
    expect(store.getState().placeholder).toBe(true);

    await store.loadImage(image(64, 48), { name: 'mine.png' });
    store.setHovered({ col: 1, row: 1 });
    expect(store.getState().placeholder).toBe(false);
    expect((byUi('mark-done') as HTMLButtonElement).disabled).toBe(false);
    expect(byUi('hint')?.textContent).not.toMatch(/preview/i);
  });
});
