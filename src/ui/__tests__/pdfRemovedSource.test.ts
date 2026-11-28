// @vitest-environment node
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

// Every non-test source file, loaded as text at build time.
const sources = import.meta.glob(['/src/**/*.{ts,css}', '!/src/**/__tests__/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('PDF export code is gone', () => {
  const text = (path: string): string => new TextDecoder().decode(readFileSync(path));

  it('leaves no PDF export code in the source tree', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(20);
    const hits = Object.entries(sources)
      .filter(([, source]) => /pdf-lib|exportGuidePdf|guideBuilder|exportOptions|downloadPdf|export-pdf/.test(source))
      .map(([file]) => file);
    expect(hits).toEqual([]);
  });

  it('no longer depends on pdf-lib', () => {
    const manifest = JSON.parse(text('package.json')) as { dependencies?: Record<string, string> };
    expect(Object.keys(manifest.dependencies ?? {})).not.toContain('pdf-lib');
    expect(text('package-lock.json')).not.toContain('node_modules/pdf-lib');
  });
});
