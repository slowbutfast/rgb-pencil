import {
  cellKey,
  type MatchedGrid,
  type Rgb,
  type ViewMode,
} from '../types/pipeline';
import { GRID_ALPHA, SUBGRID_ALPHA, pickInk, type GridInk } from './gridLineInk';

/** Subgrid lines are 2px once cells are big enough to carry them. */
const WIDE_SUBGRID_CELL_SIZE = 10;

export type GridLineTier = 'grid' | 'subgrid';

/** All segments of one (tier, ink) pair, ready for a single `stroke()`. */
export interface GridLineBucket {
  tier: GridLineTier;
  ink: GridInk;
  /** Stroke width in CSS pixels. */
  width: number;
  /** Flat `x1, y1, x2, y2` quadruples in canvas CSS pixels, pixel-snapped. */
  coords: number[];
}

export interface GridLineInput {
  grid: MatchedGrid;
  mode: Exclude<ViewMode, 'squint'>;
  completed: ReadonlySet<string>;
  subgridSize: number;
  cellSize: number;
  originX: number;
  originY: number;
}

/** Completed-cell grey; keep in step with how completed cells are filled. */
export function desaturateRgb(rgb: Rgb): Rgb {
  const lum = Math.round(0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]);
  const gray = Math.round(lum * 0.42 + 132);
  return [gray, gray, gray];
}

/**
 * The colour actually painted for a cell (`part` null, Pixel Grid) or one of
 * its three stripes (`part` 0-2, Stripes), including the completed grey.
 */
export function displayedColour(
  grid: MatchedGrid,
  cellIndex: number,
  part: 0 | 1 | 2 | null,
  done: boolean,
): Rgb {
  let rgb: Rgb;
  if (part === null) {
    rgb = [
      grid.target[cellIndex * 3]!,
      grid.target[cellIndex * 3 + 1]!,
      grid.target[cellIndex * 3 + 2]!,
    ];
  } else if (part === 0) {
    rgb = grid.palette.R[grid.ri[cellIndex]!]!;
  } else if (part === 1) {
    rgb = grid.palette.G[grid.gi[cellIndex]!]!;
  } else {
    rgb = grid.palette.B[grid.bi[cellIndex]!]!;
  }
  return done ? desaturateRgb(rgb) : rgb;
}

/**
 * Enumerate every grid and subgrid line as one-neighbour-pair segments and
 * pick each segment's ink from the colours painted on both sides. Always
 * returns four buckets: grid dark, grid light, subgrid dark, subgrid light.
 */
export function collectGridLines(input: GridLineInput): GridLineBucket[] {
  const { grid, mode, completed, cellSize, originX, originY } = input;
  const { cols, rows } = grid;
  const subgridSize = Math.max(1, Math.round(input.subgridSize));
  const stripes = mode === 'stripes';
  const parts = stripes ? 3 : 1;

  const subWidth = cellSize >= WIDE_SUBGRID_CELL_SIZE ? 2 : 1;
  const gridOffset = 0.5;
  const subOffset = subWidth === 1 ? 0.5 : 0;

  const buckets: GridLineBucket[] = [
    { tier: 'grid', ink: 'dark', width: 1, coords: [] },
    { tier: 'grid', ink: 'light', width: 1, coords: [] },
    { tier: 'subgrid', ink: 'dark', width: subWidth, coords: [] },
    { tier: 'subgrid', ink: 'light', width: subWidth, coords: [] },
  ];

  // One displayed colour per (cell, part), computed once for the whole pass.
  const colours: Rgb[] = new Array<Rgb>(cols * rows * parts);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const cell = row * cols + col;
      const done = completed.has(cellKey(col, row));
      if (stripes) {
        colours[cell * 3] = displayedColour(grid, cell, 0, done);
        colours[cell * 3 + 1] = displayedColour(grid, cell, 1, done);
        colours[cell * 3 + 2] = displayedColour(grid, cell, 2, done);
      } else {
        colours[cell] = displayedColour(grid, cell, null, done);
      }
    }
  }

  const push = (
    subgrid: boolean,
    a: Rgb,
    b: Rgb | null,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): void => {
    const ink = pickInk(a, b, subgrid ? SUBGRID_ALPHA : GRID_ALPHA);
    const bucket = buckets[(subgrid ? 2 : 0) + (ink === 'dark' ? 0 : 1)]!;
    bucket.coords.push(x1, y1, x2, y2);
  };

  // Vertical boundaries: between cell (x - 1) and cell x, one segment per row.
  for (let x = 0; x <= cols; x += 1) {
    const subgrid = x > 0 && x < cols && x % subgridSize === 0;
    const gx = originX + x * cellSize + (subgrid ? subOffset : gridOffset);
    for (let row = 0; row < rows; row += 1) {
      const left = x > 0 ? colours[(row * cols + x - 1) * parts + (parts - 1)]! : null;
      const right = x < cols ? colours[(row * cols + x) * parts]! : null;
      const y1 = originY + row * cellSize;
      push(subgrid, (left ?? right)!, left && right ? right : null, gx, y1, gx, y1 + cellSize);
    }
  }

  // Horizontal boundaries: between row (y - 1) and row y; Stripes splits each
  // cell's edge into three stripe-wide segments that pair equal stripes.
  const stripeWidth = cellSize / 3;
  for (let y = 0; y <= rows; y += 1) {
    const subgrid = y > 0 && y < rows && y % subgridSize === 0;
    const gy = originY + y * cellSize + (subgrid ? subOffset : gridOffset);
    for (let col = 0; col < cols; col += 1) {
      const px = originX + col * cellSize;
      for (let part = 0; part < parts; part += 1) {
        const above = y > 0 ? colours[((y - 1) * cols + col) * parts + part]! : null;
        const below = y < rows ? colours[(y * cols + col) * parts + part]! : null;
        const x1 = stripes ? px + stripeWidth * part : px;
        const x2 = stripes ? px + stripeWidth * (part + 1) : px + cellSize;
        push(subgrid, (above ?? below)!, above && below ? below : null, x1, gy, x2, gy);
      }
    }
  }

  return buckets;
}

/**
 * Single-entry memo for `collectGridLines`. Lines depend only on the grid,
 * the completed set, the view mode, the subgrid size, and the layout, so a
 * hover-only redraw (every `pointermove`) reuses the last buckets instead of
 * re-inking every segment. The store replaces `completedCells` with a new Set
 * on every change, so identity is a sufficient key.
 */
export function createGridLineCache(
  collect: (input: GridLineInput) => GridLineBucket[] = collectGridLines,
): (input: GridLineInput) => GridLineBucket[] {
  let last: GridLineInput | null = null;
  let buckets: GridLineBucket[] = [];
  return (input) => {
    if (
      last === null ||
      last.grid !== input.grid ||
      last.completed !== input.completed ||
      last.mode !== input.mode ||
      last.subgridSize !== input.subgridSize ||
      last.cellSize !== input.cellSize ||
      last.originX !== input.originX ||
      last.originY !== input.originY
    ) {
      buckets = collect(input);
      last = { ...input };
    }
    return buckets;
  };
}
