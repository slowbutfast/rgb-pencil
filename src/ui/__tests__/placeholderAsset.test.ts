// @vitest-environment node
import { readFileSync } from 'node:fs';

import { decode } from 'jpeg-js';
import { describe, expect, it } from 'vitest';

const MAX_BYTES = 300 * 1024;

describe('bundled placeholder asset', () => {
  const bytes = readFileSync('src/assets/placeholder.jpg');

  it('stays within the size budget', () => {
    expect(bytes.length).toBeGreaterThan(10_000);
    expect(bytes.length).toBeLessThanOrEqual(MAX_BYTES);
  });

  it('is an optimized portrait derivative, not the original photograph', () => {
    const decoded = decode(bytes, { useTArray: true });
    expect(Math.max(decoded.width, decoded.height)).toBeLessThanOrEqual(1024);
    const aspect = decoded.width / decoded.height;
    expect(aspect).toBeGreaterThan(0.62);
    expect(aspect).toBeLessThan(0.7);
  });

  it('credits its source', () => {
    const credits = new TextDecoder().decode(readFileSync('src/assets/CREDITS.md'));
    expect(credits).toContain('tvoyasasha');
    expect(credits.toLowerCase()).toContain('pexels');
  });
});
