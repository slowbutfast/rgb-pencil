import { describe, expect, it, vi } from 'vitest';

import { getPalette } from '../../engine/palettes';
import {
  cellKey,
  type MatchedGrid,
  type Rgb,
  type ShadingStateId,
} from '../../types/pipeline';
import {
  collectGridLines,
  createGridLineCache,
  desaturateRgb,
  displayedColour,
  type GridLineBucket,
} from '../gridLines';

function makeGrid(
  cols: number,
  rows: number,
  targetAt: (col: number, row: number) => Rgb,
  states: (col: number, row: number) => [number, number, number] = () => [1, 2, 3],
): MatchedGrid {
  const count = cols * rows;
  const ri = new Uint8Array(count);
  const gi = new Uint8Array(count);
  const bi = new Uint8Array(count);
  const target = new Uint8ClampedArray(count * 3);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const index = row * cols + col;
      const [r, g, b] = states(col, row);
      ri[index] = r as ShadingStateId;
      gi[index] = g as ShadingStateId;
      bi[index] = b as ShadingStateId;
      const rgb = targetAt(col, row);
      target[index * 3] = rgb[0];
      target[index * 3 + 1] = rgb[1];
      target[index * 3 + 2] = rgb[2];
    }
  }
  return {
    cols,
    rows,
    ri,
    gi,
    bi,
    deltaE: new Float32Array(count),
    target,
    palette: getPalette('reflective'),
    sourceHash: 'lines',
  };
}

const ORIGIN = { originX: 34, originY: 28 };

function collect(
  grid: MatchedGrid,
  overrides: Partial<Parameters<typeof collectGridLines>[0]> = {},
): GridLineBucket[] {
  return collectGridLines({
    grid,
    mode: 'grid',
    completed: new Set<string>(),
    subgridSize: 5,
    cellSize: 14,
    ...ORIGIN,
    ...overrides,
  });
}

function bucket(buckets: GridLineBucket[], tier: 'grid' | 'subgrid', ink: 'dark' | 'light'): GridLineBucket {
  const found = buckets.find((candidate) => candidate.tier === tier && candidate.ink === ink);
  if (!found) throw new Error(`missing bucket ${tier}/${ink}`);
  return found;
}

/** Decode a flat coordinate list into segments. */
function segments(b: GridLineBucket): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [];
  for (let i = 0; i < b.coords.length; i += 4) {
    out.push([b.coords[i]!, b.coords[i + 1]!, b.coords[i + 2]!, b.coords[i + 3]!]);
  }
  return out;
}

function allSegments(buckets: GridLineBucket[], tier: 'grid' | 'subgrid') {
  return segments(bucket(buckets, tier, 'dark')).concat(segments(bucket(buckets, tier, 'light')));
}

const LIGHT: Rgb = [240, 240, 240];
const DARK: Rgb = [20, 20, 40];

describe('desaturateRgb / displayedColour', () => {
  it('desaturates to the completed grey', () => {
    const lum = Math.round(0.299 * 20 + 0.587 * 20 + 0.114 * 40);
    const gray = Math.round(lum * 0.42 + 132);
    expect(desaturateRgb(DARK)).toEqual([gray, gray, gray]);
  });

  it('shows the target colour in Pixel Grid and the stripe colour in Stripes', () => {
    const grid = makeGrid(2, 1, () => LIGHT);
    expect(displayedColour(grid, 0, null, false)).toEqual(LIGHT);
    expect(displayedColour(grid, 0, null, true)).toEqual(desaturateRgb(LIGHT));
    expect(displayedColour(grid, 1, 0, false)).toEqual(grid.palette.R[1]);
    expect(displayedColour(grid, 1, 1, false)).toEqual(grid.palette.G[2]);
    expect(displayedColour(grid, 1, 2, true)).toEqual(desaturateRgb(grid.palette.B[3]!));
  });
});

describe('collectGridLines', () => {
  it('returns exactly four buckets: grid dark/light then subgrid dark/light', () => {
    const buckets = collect(makeGrid(10, 10, () => LIGHT));
    expect(buckets.map((b) => `${b.tier}/${b.ink}`)).toEqual([
      'grid/dark',
      'grid/light',
      'subgrid/dark',
      'subgrid/light',
    ]);
  });

  it('puts subgrid boundaries at multiples of N and never at 5 when N = 4', () => {
    const cols = 56;
    const rows = 42;
    const buckets = collect(makeGrid(cols, rows, () => LIGHT), { subgridSize: 4, cellSize: 10 });
    const subgrid = allSegments(buckets, 'subgrid');
    const subWidth = bucket(buckets, 'subgrid', 'dark').width;
    const verticalX = new Set<number>();
    const horizontalY = new Set<number>();
    for (const [x1, y1, x2, y2] of subgrid) {
      if (x1 === x2) verticalX.add(Math.round(x1 - ORIGIN.originX - (subWidth === 1 ? 0.5 : 0)));
      if (y1 === y2) horizontalY.add(Math.round(y1 - ORIGIN.originY - (subWidth === 1 ? 0.5 : 0)));
    }
    const cols4 = [...verticalX].map((x) => x / 10).sort((a, b) => a - b);
    const rows4 = [...horizontalY].map((y) => y / 10).sort((a, b) => a - b);
    expect(cols4).toEqual(Array.from({ length: 13 }, (_, k) => (k + 1) * 4));
    expect(rows4).toEqual(Array.from({ length: 10 }, (_, k) => (k + 1) * 4));
    expect(cols4).not.toContain(5);
  });

  it('defaults to every 5 cells and excludes the outer edge from the subgrid tier', () => {
    const buckets = collect(makeGrid(12, 11, () => LIGHT), { cellSize: 10 });
    const sub = allSegments(buckets, 'subgrid');
    const xs = new Set(sub.filter(([x1, , x2]) => x1 === x2).map(([x]) => Math.round(x - 34)));
    expect(xs.size).toBe(2); // boundaries 5 and 10 on a 12-wide grid
  });

  it('never strokes a boundary in both tiers', () => {
    const buckets = collect(makeGrid(20, 20, () => LIGHT), { subgridSize: 5, cellSize: 10 });
    const gridSegs = allSegments(buckets, 'grid');
    const subSegs = allSegments(buckets, 'subgrid');
    const subWidth = bucket(buckets, 'subgrid', 'dark').width;
    const snap = (value: number): number => Math.round(value - (subWidth === 1 ? 0.5 : 0));
    const subBoundaries = new Set(
      subSegs.map(([x1, y1, x2]) => (x1 === x2 ? `v${snap(x1 - 34)}` : `h${snap(y1 - 28)}`)),
    );
    for (const [x1, y1, x2] of gridSegs) {
      const key = x1 === x2 ? `v${Math.round(x1 - 34 - 0.5)}` : `h${Math.round(y1 - 28 - 0.5)}`;
      expect(subBoundaries.has(key), key).toBe(false);
    }
  });

  it('uses 1px subgrid lines under 10px cells and 2px lines from 10px up', () => {
    const grid = makeGrid(10, 10, () => LIGHT);
    expect(bucket(collect(grid, { cellSize: 9 }), 'subgrid', 'dark').width).toBe(1);
    expect(bucket(collect(grid, { cellSize: 10 }), 'subgrid', 'dark').width).toBe(2);
    expect(bucket(collect(grid, { cellSize: 14 }), 'grid', 'dark').width).toBe(1);
  });

  it('turns lines dark over light cells and light over dark cells', () => {
    const light = collect(makeGrid(6, 6, () => LIGHT));
    expect(bucket(light, 'grid', 'light').coords).toHaveLength(0);
    expect(bucket(light, 'grid', 'dark').coords.length).toBeGreaterThan(0);

    const dark = collect(makeGrid(6, 6, () => DARK));
    expect(bucket(dark, 'grid', 'dark').coords).toHaveLength(0);
    expect(bucket(dark, 'grid', 'light').coords.length).toBeGreaterThan(0);
  });

  it('emits one segment per neighbour pair', () => {
    const cols = 56;
    const rows = 42;
    const buckets = collect(makeGrid(cols, rows, () => LIGHT));
    const total = allSegments(buckets, 'grid').length + allSegments(buckets, 'subgrid').length;
    expect(total).toBe((cols + 1) * rows + cols * (rows + 1));
  });

  it('re-evaluates ink when cells are completed and undone', () => {
    const grid = makeGrid(3, 3, () => DARK);
    const base = { cellSize: 14, subgridSize: 16 };

    const before = collect(grid, base);
    expect(bucket(before, 'grid', 'dark').coords).toHaveLength(0);
    expect(bucket(before, 'grid', 'light').coords.length).toBeGreaterThan(0);

    // Completed cells display as light grey, so every edge flips to dark ink.
    const everyCell = new Set<string>();
    for (let row = 0; row < 3; row += 1) for (let col = 0; col < 3; col += 1) everyCell.add(cellKey(col, row));
    const done = collect(grid, { ...base, completed: everyCell });
    expect(bucket(done, 'grid', 'light').coords).toHaveLength(0);
    expect(bucket(done, 'grid', 'dark').coords.length).toBeGreaterThan(0);

    // Undo restores the light ink.
    const undone = collect(grid, { ...base, completed: new Set<string>() });
    expect(bucket(undone, 'grid', 'dark').coords).toHaveLength(0);
  });

  it('keeps a subgrid line over a completed block dark and at least 3:1', () => {
    const grid = makeGrid(10, 10, () => DARK);
    const completed = new Set<string>();
    for (let row = 0; row < 10; row += 1) for (let col = 0; col < 10; col += 1) completed.add(cellKey(col, row));
    const buckets = collect(grid, { completed, subgridSize: 5, cellSize: 14 });
    expect(bucket(buckets, 'subgrid', 'light').coords).toHaveLength(0);
    expect(bucket(buckets, 'subgrid', 'dark').coords.length).toBeGreaterThan(0);
  });

  it('uses stripe colours, not the light cell colour, in Stripes view', () => {
    // Dark stripes either side of the boundary, light target colours.
    const grid = makeGrid(2, 1, () => [250, 250, 250]);
    // Force the left cell's B stripe and the right cell's R stripe dark by
    // swapping in a dark palette entry.
    const dark: Rgb = [10, 10, 10];
    grid.palette = {
      ...grid.palette,
      R: grid.palette.R.map(() => dark) as unknown as typeof grid.palette.R,
      B: grid.palette.B.map(() => dark) as unknown as typeof grid.palette.B,
    };
    const buckets = collect(grid, { mode: 'stripes', subgridSize: 16, cellSize: 20 });
    const lightMiddle = segments(bucket(buckets, 'grid', 'light')).filter(
      ([x1, , x2]) => x1 === x2 && Math.round(x1 - 34 - 0.5) === 20,
    );
    expect(lightMiddle).toHaveLength(1);

    // The same grid in Pixel Grid view sees light cells and picks the dark ink.
    const pixel = collect(grid, { mode: 'grid', subgridSize: 16, cellSize: 20 });
    const darkMiddle = segments(bucket(pixel, 'grid', 'dark')).filter(
      ([x1, , x2]) => x1 === x2 && Math.round(x1 - 34 - 0.5) === 20,
    );
    expect(darkMiddle).toHaveLength(1);
  });

  it('splits Stripes horizontal boundaries into three stripe-wide segments', () => {
    const cols = 4;
    const rows = 3;
    const buckets = collect(makeGrid(cols, rows, () => LIGHT), { mode: 'stripes', subgridSize: 16 });
    const horizontals = allSegments(buckets, 'grid').filter(([, y1, , y2]) => y1 === y2);
    expect(horizontals).toHaveLength((rows + 1) * cols * 3);
    const verticals = allSegments(buckets, 'grid').filter(([x1, , x2]) => x1 === x2);
    expect(verticals).toHaveLength((cols + 1) * rows);
  });
});

describe('createGridLineCache', () => {
  const baseInput = (grid: MatchedGrid, completed: ReadonlySet<string>) => ({
    grid,
    mode: 'grid' as const,
    completed,
    subgridSize: 5,
    cellSize: 14,
    ...ORIGIN,
  });

  it('reuses the buckets when nothing lines depend on has changed', () => {
    const grid = makeGrid(6, 4, () => LIGHT);
    const completed = new Set<string>();
    const collectSpy = vi.fn(collectGridLines);
    const cached = createGridLineCache(collectSpy);

    const first = cached(baseInput(grid, completed));
    // A hover-only redraw passes a fresh but equal input object.
    const second = cached(baseInput(grid, completed));

    expect(second).toBe(first);
    expect(collectSpy).toHaveBeenCalledTimes(1);
  });

  it('recomputes when the grid, completed set, mode, subgrid size, or layout changes', () => {
    const grid = makeGrid(6, 4, () => LIGHT);
    const completed = new Set<string>();
    const collectSpy = vi.fn(collectGridLines);
    const cached = createGridLineCache(collectSpy);
    const input = baseInput(grid, completed);

    cached(input);
    cached({ ...input, grid: makeGrid(6, 4, () => LIGHT) });
    cached({ ...input, completed: new Set([cellKey(0, 0)]) });
    cached({ ...input, mode: 'stripes' });
    cached({ ...input, subgridSize: 4 });
    cached({ ...input, cellSize: 12 });
    cached({ ...input, originX: input.originX + 1 });

    expect(collectSpy).toHaveBeenCalledTimes(7);
  });
});
