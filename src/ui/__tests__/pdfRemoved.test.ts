import { afterEach, describe, expect, it } from 'vitest';

import shellHtml from '../../../index.html?raw';
import { runPipeline } from '../../engine/pipeline';
import { createGridStore, type GridStore, type StorageLike } from '../../store/gridStore';
import type { EngineClient, SourceImage } from '../../types/pipeline';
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

const client: EngineClient = { process: async (request) => runPipeline(request) };
const disposers: Array<() => void> = [];
const stores: GridStore[] = [];

function image(): SourceImage {
  const width = 64;
  const height = 48;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = (i * 7) % 256;
    data[i * 4 + 1] = (i * 13) % 256;
    data[i * 4 + 2] = (i * 29) % 256;
    data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

function mount(): GridStore {
  const start = shellHtml.indexOf('<body>');
  const end = shellHtml.indexOf('</body>');
  document.body.innerHTML = shellHtml
    .slice(start + '<body>'.length, end)
    .replace(/<script[\s\S]*?<\/script>/g, '');
  const store = createGridStore({ client, storage: new MemoryStorage() });
  stores.push(store);
  disposers.push(mountTopBar(document.body, store));
  disposers.push(mountSettingsPopover(document.body, store));
  return store;
}

afterEach(() => {
  while (disposers.length > 0) disposers.pop()?.();
  while (stores.length > 0) stores.pop()?.dispose();
  document.body.innerHTML = '';
});

const REMOVED_UI = ['export-pdf', 'page-size', 'template-toggle', 'template-mm', 'template-mm-value'];

describe('PDF export is retired', () => {
  it('has no PDF or export-option controls without an image', () => {
    mount();
    for (const name of REMOVED_UI) {
      expect(document.querySelector(`[data-ui="${name}"]`), name).toBeNull();
    }
    expect(document.body.textContent ?? '').not.toMatch(/export pdf|page size|faint template|template cell/i);
  });

  it('has no PDF or export-option controls with an image', async () => {
    const store = mount();
    await store.loadImage(image(), { name: 'mine.png' });
    for (const name of REMOVED_UI) {
      expect(document.querySelector(`[data-ui="${name}"]`), name).toBeNull();
    }
  });

  it('keeps the project backup export', () => {
    mount();
    expect(document.querySelector('[data-ui="project-export"]')).not.toBeNull();
  });

  it('removes export options from the store', () => {
    const store = mount();
    expect('exportOptions' in store.getState()).toBe(false);
    expect('setExportOptions' in store).toBe(false);
  });
});
