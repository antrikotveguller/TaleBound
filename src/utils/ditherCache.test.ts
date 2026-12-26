// @vitest-environment jsdom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {DEFAULT_VISUAL_EFFECT} from './ditherCatalog';
import {
  clearProcessedVisualCache,
  getDitherCacheStats,
  getOrComputeProcessedVisualUrl,
  peekProcessedVisualUrl,
  terminateDitherWorker,
} from './ditherCache';

describe('ditherCache cancellation, worker lifecycle, and fallback', () => {
  const originalWorker = globalThis.Worker;
  const originalImage = globalThis.Image;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    clearProcessedVisualCache();
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => 'blob:dither-mock/1');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    clearProcessedVisualCache();
    terminateDitherWorker();
    globalThis.Worker = originalWorker;
    globalThis.Image = originalImage;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('rejects immediately with AbortError when signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      getOrComputeProcessedVisualUrl({
        sourceKey: 'img_abort',
        sourceUrl: 'data:image/png;base64,AA==',
        effect: {...DEFAULT_VISUAL_EFFECT, pixelSize: 2},
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({name: 'AbortError'});

    expect(getDitherCacheStats().entries).toBe(0);
    expect(getDitherCacheStats().inflight).toBe(0);
  });

  it('cancels inflight image decoding cleanly when AbortController aborts', async () => {
    class HangingImage {
      crossOrigin = '';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private _src = '';
      get src() {
        return this._src;
      }
      set src(val: string) {
        this._src = val;
      }
    }
    globalThis.Image = HangingImage as unknown as typeof Image;

    const controller = new AbortController();
    const pending = getOrComputeProcessedVisualUrl({
      sourceKey: 'hanging_img',
      sourceUrl: 'blob:source/hang',
      effect: {...DEFAULT_VISUAL_EFFECT, algorithm: 'floyd-steinberg'},
      signal: controller.signal,
    });

    expect(getDitherCacheStats().inflight).toBe(1);
    controller.abort();

    await expect(pending).rejects.toMatchObject({name: 'AbortError'});
    expect(getDitherCacheStats().inflight).toBe(0);
    expect(getDitherCacheStats().entries).toBe(0);
  });

  it('terminates idle worker cleanly on clearProcessedVisualCache and reports stats', () => {
    const stats = getDitherCacheStats();
    expect(stats.maxEntries).toBe(64);
    expect(stats.maxBytes).toBe(48 * 1024 * 1024);
    clearProcessedVisualCache();
    expect(getDitherCacheStats().entries).toBe(0);
    expect(getDitherCacheStats().bytes).toBe(0);
    expect(getDitherCacheStats().workerActive).toBe(false);
  });

  it('returns undefined on peekProcessedVisualUrl miss and handles pagehide cleanly', () => {
    expect(
      peekProcessedVisualUrl({
        sourceKey: 'missing_img',
        effect: {...DEFAULT_VISUAL_EFFECT, pixelSize: 2},
      }),
    ).toBeUndefined();
    window.dispatchEvent(new Event('pagehide'));
    expect(getDitherCacheStats().workerActive).toBe(false);
  });
});
