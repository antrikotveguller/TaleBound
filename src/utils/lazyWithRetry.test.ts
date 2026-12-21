import {describe, expect, it, vi} from 'vitest';
import {importWithRetry, isChunkLoadError} from './lazyWithRetry';

describe('lazyWithRetry and stale-chunk recovery', () => {
  it('classifies dynamic import and stale chunk errors accurately', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /assets/Step.js'))).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    const chunkErr = new Error('Loading chunk 42 failed.');
    chunkErr.name = 'ChunkLoadError';
    expect(isChunkLoadError(chunkErr)).toBe(true);
    expect(isChunkLoadError(new Error('Unexpected null reference'))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });

  it('retries a transient dynamic import failure once and resolves cleanly', async () => {
    const loader = vi
      .fn<() => Promise<{ok: boolean}>>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch dynamically imported module'))
      .mockResolvedValueOnce({ok: true});

    const result = await importWithRetry(loader, {retries: 1, retryDelayMs: 0});
    expect(result).toEqual({ok: true});
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('propagates the error after exhausting retries without looping infinitely', async () => {
    const loader = vi.fn<() => Promise<unknown>>().mockRejectedValue(new Error('Chunk gone'));

    await expect(importWithRetry(loader, {retries: 1, retryDelayMs: 0})).rejects.toThrow('Chunk gone');
    expect(loader).toHaveBeenCalledTimes(2);
  });
});
