import placeholderUrl from '../assets/placeholder.jpg?url';
import type { SourceImage } from '../types/pipeline';
import { readImageFile } from './dropZone';

export interface PlaceholderDeps {
  /** Injectable for tests; defaults to the global `fetch`. */
  fetchImpl?: typeof fetch;
  /** Injectable for tests; defaults to the upload decoder. */
  decode?: (file: File) => Promise<SourceImage | null>;
  /** Injectable for tests; defaults to the bundled asset URL. */
  url?: string;
}

/**
 * Fetch and decode the bundled placeholder photograph through the same path as
 * an uploaded file. Never throws: any failure resolves to `null`, because a
 * decorative preview must not surface an error.
 */
export async function loadPlaceholderImage(deps: PlaceholderDeps = {}): Promise<SourceImage | null> {
  const fetchImpl = deps.fetchImpl ?? ((input: RequestInfo | URL) => fetch(input));
  const decode = deps.decode ?? readImageFile;
  const url = deps.url ?? placeholderUrl;

  try {
    const response = await fetchImpl(url);
    if (!response.ok) return null;
    const bytes = await response.arrayBuffer();
    const file = new File([bytes], 'placeholder.jpg', { type: 'image/jpeg' });
    return await decode(file);
  } catch {
    return null;
  }
}
