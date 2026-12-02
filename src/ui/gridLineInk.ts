import { srgbToLinear } from '../engine/colorMath';
import type { Rgb } from '../types/pipeline';

/** Dark and light line inks. Constants, not CSS tokens: the contrast floors are proven against them. */
export const INK_DARK: Rgb = [23, 23, 23];
export const INK_LIGHT: Rgb = [255, 255, 255];

/**
 * Tier alphas. The contrast floors in the `grid-line-legibility` spec (1.7:1
 * grid, 3:1 subgrid over any uniform colour) were derived against these exact
 * values; changing them means re-running the floor sweep in the tests.
 */
export const GRID_ALPHA = 0.4;
export const SUBGRID_ALPHA = 0.8;

export type GridInk = 'dark' | 'light';

/** 8-bit sRGB -> linear light, looked up once instead of `Math.pow` per call. */
const LINEAR = new Float64Array(256);
for (let value = 0; value < 256; value += 1) LINEAR[value] = srgbToLinear(value);

function channel(value: number): number {
  return LINEAR[Math.max(0, Math.min(255, Math.round(value)))]!;
}

/** WCAG 2.x relative luminance of an 8-bit sRGB colour. */
export function relativeLuminance(rgb: Rgb): number {
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

/** WCAG 2.x contrast ratio between two colours (order independent). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

const WEIGHTS = [0.2126, 0.7152, 0.0722] as const;

/** Weighted linear luminance of each channel value, laid out `channel * 256 + value`. */
const WEIGHTED_LINEAR = new Float64Array(768);
for (let c = 0; c < 3; c += 1) {
  for (let value = 0; value < 256; value += 1) WEIGHTED_LINEAR[c * 256 + value] = WEIGHTS[c]! * LINEAR[value]!;
}

interface BlendTables {
  dark: Float64Array;
  light: Float64Array;
}

const blendTables = new Map<number, BlendTables>();

/**
 * Per-alpha lookup of the weighted linear luminance a channel value takes
 * after `ink` is painted over it at `alpha` (rounded as the canvas does), so
 * the per-segment work is three lookups and two adds per ink.
 */
function tablesFor(alpha: number): BlendTables {
  let tables = blendTables.get(alpha);
  if (tables) return tables;
  const build = (ink: Rgb): Float64Array => {
    const table = new Float64Array(768);
    for (let c = 0; c < 3; c += 1) {
      for (let value = 0; value < 256; value += 1) {
        const blended = Math.round(value + (ink[c]! - value) * alpha);
        table[c * 256 + value] = WEIGHTS[c]! * LINEAR[Math.max(0, Math.min(255, blended))]!;
      }
    }
    return table;
  };
  tables = { dark: build(INK_DARK), light: build(INK_LIGHT) };
  blendTables.set(alpha, tables);
  return tables;
}

function lumaOf(table: Float64Array, rgb: Rgb): number {
  return table[rgb[0]!]! + table[256 + rgb[1]!]! + table[512 + rgb[2]!]!;
}

function ratio(a: number, b: number): number {
  return a > b ? (a + 0.05) / (b + 0.05) : (b + 0.05) / (a + 0.05);
}

/**
 * Choose the line ink for one edge segment. `b` is null on the outer edge of
 * the grid, where only the inner neighbour exists. Each ink is scored by its
 * lowest contrast across the neighbours; the higher score wins and ties go to
 * the dark ink.
 */
export function pickInk(a: Rgb, b: Rgb | null, alpha: number): GridInk {
  const tables = tablesFor(alpha);
  const la = lumaOf(WEIGHTED_LINEAR, a);
  let dark = ratio(lumaOf(tables.dark, a), la);
  let light = ratio(lumaOf(tables.light, a), la);
  if (b) {
    const lb = lumaOf(WEIGHTED_LINEAR, b);
    dark = Math.min(dark, ratio(lumaOf(tables.dark, b), lb));
    light = Math.min(light, ratio(lumaOf(tables.light, b), lb));
  }
  return light > dark ? 'light' : 'dark';
}
