import { describe, expect, it } from 'vitest';

import type { Rgb } from '../../types/pipeline';
import {
  GRID_ALPHA,
  INK_DARK,
  INK_LIGHT,
  SUBGRID_ALPHA,
  contrastRatio,
  pickInk,
  relativeLuminance,
} from '../gridLineInk';

/** Alpha-composite an ink over a background exactly as the canvas rounds it. */
function composite(ink: Rgb, bg: Rgb, alpha: number): Rgb {
  return [0, 1, 2].map((i) => Math.round(bg[i]! + (ink[i]! - bg[i]!) * alpha)) as unknown as Rgb;
}

function contrastOf(ink: 'dark' | 'light', bg: Rgb, alpha: number): number {
  return contrastRatio(composite(ink === 'dark' ? INK_DARK : INK_LIGHT, bg, alpha), bg);
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('grid line ink constants', () => {
  it('exposes the contract inks and tier alphas', () => {
    expect(INK_DARK).toEqual([23, 23, 23]);
    expect(INK_LIGHT).toEqual([255, 255, 255]);
    expect(GRID_ALPHA).toBe(0.4);
    expect(SUBGRID_ALPHA).toBe(0.8);
  });
});

describe('relativeLuminance / contrastRatio', () => {
  it('matches the WCAG endpoints', () => {
    expect(relativeLuminance([0, 0, 0])).toBeCloseTo(0, 6);
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 6);
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 4);
    expect(contrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 4);
    expect(contrastRatio([120, 120, 120], [120, 120, 120])).toBeCloseTo(1, 6);
  });
});

describe('pickInk', () => {
  it('uses the dark ink over light cells', () => {
    expect(pickInk([240, 240, 240], [240, 240, 240], GRID_ALPHA)).toBe('dark');
  });

  it('uses the light ink over dark cells', () => {
    expect(pickInk([20, 20, 40], [20, 20, 40], GRID_ALPHA)).toBe('light');
  });

  it('resolves exact ties to the dark ink', () => {
    // A transparent line has identical contrast for both inks.
    expect(pickInk([128, 128, 128], [128, 128, 128], 0)).toBe('dark');
  });

  it('considers only the inner neighbour on the outer edge', () => {
    expect(pickInk([240, 240, 240], null, GRID_ALPHA)).toBe('dark');
    expect(pickInk([20, 20, 40], null, GRID_ALPHA)).toBe('light');
  });

  it('maximises the weaker side on a mixed edge', () => {
    const a: Rgb = [0, 0, 0];
    const b: Rgb = [255, 255, 255];
    for (const alpha of [GRID_ALPHA, SUBGRID_ALPHA]) {
      const chosen = pickInk(a, b, alpha);
      const score = (ink: 'dark' | 'light'): number =>
        Math.min(contrastOf(ink, a, alpha), contrastOf(ink, b, alpha));
      const other = chosen === 'dark' ? 'light' : 'dark';
      expect(score(chosen)).toBeGreaterThanOrEqual(score(other));
    }
  });

  it('lets a lone dark neighbour pull a mostly-light edge to the light ink only when that is the better worst case', () => {
    // Light grey beside near-black: the dark ink would vanish on the black side.
    expect(pickInk([235, 235, 235], [5, 5, 5], SUBGRID_ALPHA)).toBe('light');
  });
});

describe('contrast floors for uniform neighbours', () => {
  it('holds 1.7:1 for grid lines and 3:1 for subgrid lines over every grey', () => {
    for (let grey = 0; grey <= 255; grey += 1) {
      const bg: Rgb = [grey, grey, grey];
      const gridInk = pickInk(bg, bg, GRID_ALPHA);
      const subInk = pickInk(bg, bg, SUBGRID_ALPHA);
      expect(contrastOf(gridInk, bg, GRID_ALPHA), `grid @ ${grey}`).toBeGreaterThanOrEqual(1.7);
      expect(contrastOf(subInk, bg, SUBGRID_ALPHA), `subgrid @ ${grey}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('holds the same floors over 5,000 seeded random colours', () => {
    const random = mulberry32(0x5eed);
    for (let n = 0; n < 5000; n += 1) {
      const bg: Rgb = [
        Math.floor(random() * 256),
        Math.floor(random() * 256),
        Math.floor(random() * 256),
      ];
      const gridInk = pickInk(bg, bg, GRID_ALPHA);
      const subInk = pickInk(bg, bg, SUBGRID_ALPHA);
      expect(contrastOf(gridInk, bg, GRID_ALPHA), `grid @ ${bg}`).toBeGreaterThanOrEqual(1.7);
      expect(contrastOf(subInk, bg, SUBGRID_ALPHA), `subgrid @ ${bg}`).toBeGreaterThanOrEqual(3);
    }
  });
});
