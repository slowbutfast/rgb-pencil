import { afterEach, describe, expect, it } from 'vitest';

import shellHtml from '../../../index.html?raw';
import { runPipeline } from '../../engine/pipeline';
import { createGridStore, type GridStore, type StorageLike } from '../../store/gridStore';
import type { EngineClient, SourceImage } from '../../types/pipeline';
import { mountAboutDialog } from '../aboutDialog';
import { BEST_PHOTOS_HINT, mountTopBar } from '../topBar';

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

const FORBIDDEN = /\b(sample|demo|placeholder|christmas|tree)\b/i;
const client: EngineClient = { process: async (request) => runPipeline(request) };
const disposers: Array<() => void> = [];
const stores: GridStore[] = [];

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

function loadShell(): void {
  const start = shellHtml.indexOf('<body>');
  const end = shellHtml.indexOf('</body>');
  const body = shellHtml.slice(start + '<body>'.length, end).replace(/<script[\s\S]*?<\/script>/g, '');
  document.body.innerHTML = body;
}

function byUi<T extends HTMLElement = HTMLElement>(name: string): T {
  const found = document.querySelector<T>(`[data-ui="${name}"]`);
  if (!found) throw new Error(`missing [data-ui="${name}"]`);
  return found;
}

function mountDialog(): void {
  loadShell();
  disposers.push(mountAboutDialog(document.body));
}

function key(type: 'keydown', init: KeyboardEventInit): KeyboardEvent {
  return new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init });
}

afterEach(() => {
  while (disposers.length > 0) disposers.pop()?.();
  while (stores.length > 0) stores.pop()?.dispose();
  document.body.innerHTML = '';
});

describe('About dialog', () => {
  it('is hidden by default and exposes modal semantics', () => {
    mountDialog();
    const overlay = byUi('about-overlay');
    const dialog = byUi('about-dialog');
    expect(overlay.hidden).toBe(true);
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const labelId = dialog.getAttribute('aria-labelledby') ?? '';
    expect(document.getElementById(labelId)?.textContent).toMatch(/about/i);
    expect(byUi('about-trigger').getAttribute('aria-expanded')).toBe('false');
  });

  it('opens from the About button and closes with Escape', () => {
    mountDialog();
    byUi('about-trigger').click();
    expect(byUi('about-overlay').hidden).toBe(false);
    expect(byUi('about-trigger').getAttribute('aria-expanded')).toBe('true');

    document.dispatchEvent(key('keydown', { key: 'Escape' }));
    expect(byUi('about-overlay').hidden).toBe(true);
    expect(byUi('about-trigger').getAttribute('aria-expanded')).toBe('false');
  });

  it('closes from the Close button', () => {
    mountDialog();
    byUi('about-trigger').click();
    byUi('about-close').click();
    expect(byUi('about-overlay').hidden).toBe(true);
  });

  it('closes on a backdrop click but not on a click inside the dialog', () => {
    mountDialog();
    byUi('about-trigger').click();

    byUi('about-dialog').click();
    expect(byUi('about-overlay').hidden).toBe(false);

    byUi('about-overlay').click();
    expect(byUi('about-overlay').hidden).toBe(true);
  });

  it('moves focus in, returns it to About, and traps Tab', () => {
    mountDialog();
    const trigger = byUi<HTMLButtonElement>('about-trigger');
    trigger.focus();
    trigger.click();
    const close = byUi<HTMLButtonElement>('about-close');
    expect(document.activeElement).toBe(close);

    // The dialog has a single focusable control, so Tab and Shift+Tab both wrap to it.
    const tab = key('keydown', { key: 'Tab' });
    document.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(close);
    const back = key('keydown', { key: 'Tab', shiftKey: true });
    document.dispatchEvent(back);
    expect(back.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(close);

    close.click();
    expect(document.activeElement).toBe(trigger);
  });

  it('documents what the tool does, what works best, what is harder, and tips', () => {
    mountDialog();
    const dialog = byUi('about-dialog');
    const headings = Array.from(dialog.querySelectorAll('h3')).map((h) => h.textContent?.trim());
    expect(headings).toEqual([
      'What this does',
      'Photos that work best',
      'Photos that are harder',
      'Tips',
    ]);
    const text = dialog.textContent ?? '';
    for (const phrase of ['High contrast', 'Saturated colour', 'silhouette', 'mid-tone', 'Squint', 'Contrast Boost']) {
      expect(text).toContain(phrase);
    }
  });

  it('ignores Escape and the trigger after dispose', () => {
    loadShell();
    const dispose = mountAboutDialog(document.body);
    dispose();
    byUi('about-trigger').click();
    expect(byUi('about-overlay').hidden).toBe(true);
    document.dispatchEvent(key('keydown', { key: 'Escape' }));
    expect(byUi('about-overlay').hidden).toBe(true);
  });

  it('never uses the words that would name the built-in preview image', () => {
    loadShell();
    expect(document.body.textContent ?? '').not.toMatch(FORBIDDEN);
    expect(BEST_PHOTOS_HINT).not.toMatch(FORBIDDEN);
  });
});

describe('best-photos hint', () => {
  function mountHint(): GridStore {
    loadShell();
    const store = createGridStore({ client, storage: new MemoryStorage() });
    stores.push(store);
    disposers.push(mountTopBar(document.body, store));
    return store;
  }

  it('shows on an empty stage', () => {
    mountHint();
    const hint = byUi('grid-meta');
    expect(hint.hidden).toBe(false);
    expect(hint.textContent).toBe(BEST_PHOTOS_HINT);
    expect(BEST_PHOTOS_HINT).toContain('Drop any image');
    expect(BEST_PHOTOS_HINT).toMatch(/high contrast/i);
  });

  it('is replaced by the existing grid text once an image shows', async () => {
    const store = mountHint();
    await store.loadImage(image(64, 48), { name: 'mine.png' });
    const hint = byUi('grid-meta');
    expect(hint.hidden).toBe(false);
    expect(hint.textContent).toMatch(/^\d+ × \d+ grid \([\d,]+ stripes\) · Click \(or drag\) cells to mark done \/ undo · Drop any image$/);
    expect(hint.textContent).not.toBe(BEST_PHOTOS_HINT);
  });
});
