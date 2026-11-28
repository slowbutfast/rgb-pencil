import { describe, expect, it, vi } from 'vitest';

import type { SourceImage } from '../../types/pipeline';
import { loadPlaceholderImage } from '../placeholderImage';

function image(): SourceImage {
  return { width: 2, height: 3, data: new Uint8ClampedArray(2 * 3 * 4) };
}

function okResponse(): Response {
  return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'content-type': 'image/jpeg' } });
}

describe('loadPlaceholderImage', () => {
  it('fetches the bundled asset once and decodes it as a File', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    const decode = vi.fn(async (_file: File) => image());

    const result = await loadPlaceholderImage({ fetchImpl, decode, url: '/assets/placeholder.test.jpg' });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith('/assets/placeholder.test.jpg');
    expect(decode).toHaveBeenCalledTimes(1);
    const file = decode.mock.calls[0]![0];
    expect(file.name).toBe('placeholder.jpg');
    expect(file.type).toBe('image/jpeg');
    expect(result).toEqual(image());
  });

  it('resolves to null when the request fails, is not OK, or decodes to nothing', async () => {
    const decode = vi.fn(async () => image());
    await expect(
      loadPlaceholderImage({
        fetchImpl: async () => {
          throw new Error('offline');
        },
        decode,
        url: '/x.jpg',
      }),
    ).resolves.toBeNull();

    await expect(
      loadPlaceholderImage({
        fetchImpl: async () => new Response('nope', { status: 404 }),
        decode,
        url: '/x.jpg',
      }),
    ).resolves.toBeNull();
    expect(decode).not.toHaveBeenCalled();

    await expect(
      loadPlaceholderImage({ fetchImpl: async () => okResponse(), decode: async () => null, url: '/x.jpg' }),
    ).resolves.toBeNull();
  });

  it('resolves to null when decoding throws', async () => {
    await expect(
      loadPlaceholderImage({
        fetchImpl: async () => okResponse(),
        decode: async () => {
          throw new Error('bad image');
        },
        url: '/x.jpg',
      }),
    ).resolves.toBeNull();
  });
});
