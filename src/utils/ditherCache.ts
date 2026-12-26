import {GenreId, VisualEffectConfig} from '../types/project';
import {
  normalizeVisualEffect,
  resolvePaletteColors,
  serializeVisualEffect,
} from './ditherCatalog';
import {
  extractDominantPaletteMainThread,
  processDitherPixelsMainThread,
  renderGenreBackdropToCanvas,
} from './ditherCore';
import {buildInlineDitherWorkerSource} from './ditherKernelScript';

const MAX_CACHE_ENTRIES = 64;
const MAX_CACHE_BYTES = 48 * 1024 * 1024; // 48 MB
const WORKER_IDLE_TERMINATE_MS = 30_000;
const MAX_DITHER_DIMENSION = 8192;
const MAX_DITHER_PIXELS = 16_777_216;
const MOBILE_SAFE_DITHER_PIXELS = 4_194_304;
const MAX_WORKER_CONSECUTIVE_FAILURES = 3;
const SAFE_DATA_IMAGE_HEADER_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif|avif)(?:;[a-zA-Z0-9=._-]+)*;base64,/i;

interface CacheEntry {
  url: string;
  bytes: number;
}

interface InflightEntry {
  promise: Promise<string | undefined>;
  controller: AbortController;
  waiters: number;
  epoch: number;
  sourceKey: string;
}

const processedUrlCache = new Map<string, CacheEntry>();
const inflightEntries = new Map<string, InflightEntry>();
let totalCacheBytes = 0;
let cacheEpoch = 0;

let workerInstance: Worker | null = null;
let workerUnavailable = false;
let workerConsecutiveFailures = 0;
let workerIdleTimer: ReturnType<typeof setTimeout> | null = null;
let pageHideListenerAttached = false;
let nextJobId = 1;

function getSafeDitherPixelLimit(): number {
  if (typeof navigator === 'undefined') return MAX_DITHER_PIXELS;
  const nav = navigator as Navigator & {deviceMemory?: number};
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 && nav.deviceMemory <= 4) {
    return MOBILE_SAFE_DITHER_PIXELS;
  }
  const ua = typeof nav.userAgent === 'string' ? nav.userAgent : '';
  if (/iPhone|iPad|iPod|Android|Mobile/i.test(ua)) {
    return MOBILE_SAFE_DITHER_PIXELS;
  }
  return MAX_DITHER_PIXELS;
}

interface PendingJob {
  width: number;
  height: number;
  resolve: (data: {width: number; height: number; buffer: ArrayBuffer}) => void;
  reject: (err: Error) => void;
}

const pendingWorkerJobs = new Map<number, PendingJob>();

function createAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('Dither processing cancelled', 'AbortError');
  }
  const err = new Error('Dither processing cancelled');
  err.name = 'AbortError';
  return err;
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

function clearWorkerIdleTimer(): void {
  if (workerIdleTimer !== null) {
    clearTimeout(workerIdleTimer);
    workerIdleTimer = null;
  }
}

export function terminateDitherWorker(): void {
  clearWorkerIdleTimer();
  const w = workerInstance;
  workerInstance = null;
  if (w) {
    try {
      w.terminate();
    } catch {
      // Ignore worker terminate errors
    }
  }
  if (pendingWorkerJobs.size > 0) {
    const jobs = Array.from(pendingWorkerJobs.values());
    pendingWorkerJobs.clear();
    for (const job of jobs) {
      job.reject(new Error('Worker terminated'));
    }
  }
}

function scheduleWorkerIdleTerminate(): void {
  clearWorkerIdleTimer();
  if (!workerInstance || pendingWorkerJobs.size > 0) return;
  workerIdleTimer = setTimeout(() => {
    workerIdleTimer = null;
    if (pendingWorkerJobs.size === 0) {
      terminateDitherWorker();
    }
  }, WORKER_IDLE_TERMINATE_MS);
}

function releaseCanvas(canvas: HTMLCanvasElement | undefined): void {
  if (!canvas) return;
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // Ignore release errors in non-standard DOM shims
  }
}

function getWorker(): Worker | null {
  if (workerUnavailable || typeof Worker === 'undefined') {
    return null;
  }
  clearWorkerIdleTimer();
  if (workerInstance) return workerInstance;

  try {
    const source = buildInlineDitherWorkerSource();
    const blob = new Blob([source], {type: 'application/javascript'});
    const url = URL.createObjectURL(blob);
    let w: Worker;
    try {
      w = new Worker(url);
    } finally {
      URL.revokeObjectURL(url);
    }

    const handleWorkerFailure = (reason: string) => {
      clearWorkerIdleTimer();
      workerConsecutiveFailures += 1;
      if (workerConsecutiveFailures >= MAX_WORKER_CONSECUTIVE_FAILURES) {
        workerUnavailable = true;
      }
      const failedWorker = workerInstance;
      workerInstance = null;
      if (failedWorker) {
        try {
          failedWorker.terminate();
        } catch {
          // Ignore terminate failure
        }
      }
      const jobs = Array.from(pendingWorkerJobs.values());
      pendingWorkerJobs.clear();
      for (const job of jobs) {
        job.reject(new Error(reason));
      }
    };

    w.onmessage = (ev) => {
      const raw = ev.data;
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        if (pendingWorkerJobs.size === 0) {
          scheduleWorkerIdleTerminate();
        }
        return;
      }
      const msg = raw as {
        id?: unknown;
        width?: unknown;
        height?: unknown;
        buffer?: unknown;
        error?: unknown;
      };
      if (typeof msg.id !== 'number' || !Number.isSafeInteger(msg.id) || msg.id < 0) {
        if (pendingWorkerJobs.size === 0) {
          scheduleWorkerIdleTerminate();
        }
        return;
      }
      const job = pendingWorkerJobs.get(msg.id);
      if (!job) {
        if (pendingWorkerJobs.size === 0) {
          scheduleWorkerIdleTerminate();
        }
        return;
      }
      pendingWorkerJobs.delete(msg.id);
      const expectedBytes = job.width * job.height * 4;
      if (typeof msg.error === 'string' && msg.error.length > 0) {
        job.reject(new Error(msg.error.slice(0, 200)));
      } else if (
        !(msg.buffer instanceof ArrayBuffer) ||
        msg.width !== job.width ||
        msg.height !== job.height ||
        msg.buffer.byteLength !== expectedBytes
      ) {
        job.reject(new Error('Invalid worker response payload'));
      } else {
        workerConsecutiveFailures = 0;
        job.resolve({width: job.width, height: job.height, buffer: msg.buffer});
      }
      if (pendingWorkerJobs.size === 0) {
        scheduleWorkerIdleTerminate();
      }
    };

    w.onerror = () => {
      handleWorkerFailure('Worker failed');
    };

    w.onmessageerror = () => {
      handleWorkerFailure('Worker message deserialization failed');
    };

    if (!pageHideListenerAttached && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      pageHideListenerAttached = true;
      window.addEventListener('pagehide', () => {
        terminateDitherWorker();
      });
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && pendingWorkerJobs.size === 0) {
            terminateDitherWorker();
          }
        });
      }
    }

    workerInstance = w;
    return w;
  } catch {
    workerUnavailable = true;
    return null;
  }
}

function runDitherComputation(
  srcRgba: Uint8ClampedArray,
  width: number,
  height: number,
  effect: VisualEffectConfig,
  paletteHexList: string[],
  signal?: AbortSignal,
): Promise<Uint8ClampedArray> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  const worker = getWorker();
  if (!worker) {
    return Promise.resolve(
      processDitherPixelsMainThread(srcRgba, width, height, effect, paletteHexList),
    );
  }

  return new Promise((resolve, reject) => {
    const id = nextJobId++;
    // Transfer a copy so srcRgba remains usable for automatic main-thread fallback if worker errors.
    const copy = new Uint8ClampedArray(srcRgba);
    let settled = false;

    const onAbort = () => {
      if (settled) return;
      settled = true;
      pendingWorkerJobs.delete(id);
      if (pendingWorkerJobs.size === 0) {
        scheduleWorkerIdleTerminate();
      }
      reject(createAbortError());
    };

    const cleanupAbort = () => {
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
    };

    if (signal) {
      signal.addEventListener('abort', onAbort, {once: true});
    }

    pendingWorkerJobs.set(id, {
      width,
      height,
      resolve: (res) => {
        if (settled) return;
        settled = true;
        cleanupAbort();
        resolve(new Uint8ClampedArray(res.buffer));
      },
      reject: () => {
        if (settled) return;
        settled = true;
        cleanupAbort();
        if (signal?.aborted) {
          reject(createAbortError());
          return;
        }
        // Automatic fallback to main thread if worker fails
        resolve(processDitherPixelsMainThread(srcRgba, width, height, effect, paletteHexList));
      },
    });

    try {
      worker.postMessage(
        {
          id,
          width,
          height,
          buffer: copy.buffer,
          effect,
          paletteHexList,
        },
        [copy.buffer],
      );
    } catch {
      if (settled) return;
      settled = true;
      cleanupAbort();
      pendingWorkerJobs.delete(id);
      if (pendingWorkerJobs.size === 0) {
        scheduleWorkerIdleTerminate();
      }
      resolve(processDitherPixelsMainThread(srcRgba, width, height, effect, paletteHexList));
    }
  });
}

function isSafeDitherImageSource(src: string): boolean {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed || trimmed !== src || /[\0\r\n<>'"]/.test(trimmed)) return false;
  if (trimmed.startsWith('blob:')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'blob:') return false;
      if (
        typeof window !== 'undefined' &&
        window.location?.origin &&
        window.location.origin !== 'null'
      ) {
        return parsed.origin === 'null' || parsed.origin === window.location.origin;
      }
      return true;
    } catch {
      return false;
    }
  }
  if (trimmed.toLowerCase().startsWith('data:')) {
    return SAFE_DATA_IMAGE_HEADER_RE.test(trimmed);
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('assets/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('\\');
  }
  try {
    const parsed = new URL(trimmed);
    if (
      typeof window !== 'undefined' &&
      window.location?.origin &&
      window.location.origin !== 'null'
    ) {
      return (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        parsed.origin === window.location.origin
      );
    }
    return false;
  } catch {
    return false;
  }
}

function loadImageElement(src: string, signal?: AbortSignal): Promise<HTMLImageElement> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }
  if (!isSafeDitherImageSource(src)) {
    return Promise.reject(new Error('Güvensiz veya desteklenmeyen görsel kaynağı.'));
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;

    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      img.src = '';
      reject(createAbortError());
    };

    if (signal) {
      signal.addEventListener('abort', onAbort, {once: true});
    }

    img.onload = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(img);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Görsel okunamadı.'));
    };
    img.src = src;
  });
}

function deleteCacheEntry(key: string): void {
  const entry = processedUrlCache.get(key);
  if (!entry) return;
  processedUrlCache.delete(key);
  totalCacheBytes = Math.max(0, totalCacheBytes - entry.bytes);
  if (entry.url.startsWith('blob:')) {
    URL.revokeObjectURL(entry.url);
  }
}

function setLruCache(key: string, url: string, bytes: number): void {
  const safeBytes = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (processedUrlCache.has(key)) {
    const prev = processedUrlCache.get(key)!;
    processedUrlCache.delete(key);
    totalCacheBytes = Math.max(0, totalCacheBytes - prev.bytes);
    if (prev.url !== url && prev.url.startsWith('blob:')) {
      URL.revokeObjectURL(prev.url);
    }
  }
  processedUrlCache.set(key, {url, bytes: safeBytes});
  totalCacheBytes += safeBytes;

  while (
    processedUrlCache.size > 1 &&
    (processedUrlCache.size > MAX_CACHE_ENTRIES || totalCacheBytes > MAX_CACHE_BYTES)
  ) {
    const oldestKey = processedUrlCache.keys().next().value;
    if (oldestKey === undefined || oldestKey === key) break;
    deleteCacheEntry(oldestKey);
  }
}

function canvasToObjectUrlWithSize(
  canvas: HTMLCanvasElement,
): Promise<{url: string; bytes: number}> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve({url: URL.createObjectURL(blob), bytes: blob.size || canvas.width * canvas.height * 4});
        } else {
          const dataUrl = canvas.toDataURL('image/png');
          resolve({url: dataUrl, bytes: dataUrl.length});
        }
      },
      'image/png',
    );
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } else {
      resolve(null);
    }
  });
}

export function buildCanonicalProcessedEffectKey(params: {
  sourceKey: string;
  effect: VisualEffectConfig;
  pixelArt?: boolean;
}): string {
  const normalized = normalizeVisualEffect(params.effect);
  return `${params.sourceKey}::${params.pixelArt ? 'px' : 'sm'}::${serializeVisualEffect(normalized)}`;
}

async function renderProcessedCanvas(params: {
  sourceUrl?: string;
  sourceBlob?: Blob;
  fallbackBackdrop?: {genreId: GenreId; accentColor: string; width: number; height: number};
  effect: VisualEffectConfig;
  pixelArt?: boolean;
  signal?: AbortSignal;
}): Promise<HTMLCanvasElement | undefined> {
  if (typeof document === 'undefined') {
    return undefined;
  }
  if (params.signal?.aborted) {
    throw createAbortError();
  }
  const normalized = normalizeVisualEffect(params.effect);
  let sourceCanvas: HTMLCanvasElement | undefined;

  const drawFromSrcUrl = async (urlToLoad: string): Promise<HTMLCanvasElement | undefined> => {
    const img = await loadImageElement(urlToLoad, params.signal);
    const srcW = img.naturalWidth || img.width || 1;
    const srcH = img.naturalHeight || img.height || 1;
    let targetW = Math.max(1, Math.round(srcW / normalized.pixelSize));
    let targetH = Math.max(1, Math.round(srcH / normalized.pixelSize));
    if (
      !Number.isFinite(targetW) ||
      !Number.isFinite(targetH) ||
      targetW > MAX_DITHER_DIMENSION ||
      targetH > MAX_DITHER_DIMENSION ||
      targetW * targetH > MAX_DITHER_PIXELS
    ) {
      throw new Error('Görsel boyutları güvenli işleme sınırını aşıyor.');
    }
    const maxPixels = getSafeDitherPixelLimit();
    if (targetW * targetH > maxPixels) {
      const pxScale = Math.sqrt(maxPixels / (targetW * targetH));
      targetW = Math.max(1, Math.floor(targetW * pxScale));
      targetH = Math.max(1, Math.floor(targetH * pxScale));
    }

    const c = document.createElement('canvas');
    c.width = targetW;
    c.height = targetH;
    const ctx = c.getContext('2d');
    if (!ctx) {
      releaseCanvas(c);
      return undefined;
    }
    ctx.imageSmoothingEnabled = !(params.pixelArt || normalized.pixelSize > 1);
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return c;
  };

  try {
    if (params.sourceBlob) {
      const tempUrl = URL.createObjectURL(params.sourceBlob);
      try {
        const c = await drawFromSrcUrl(tempUrl);
        if (!c) return undefined;
        sourceCanvas = c;
      } finally {
        URL.revokeObjectURL(tempUrl);
      }
    } else if (params.sourceUrl) {
      const c = await drawFromSrcUrl(params.sourceUrl);
      if (!c) return undefined;
      sourceCanvas = c;
    } else if (params.fallbackBackdrop) {
      const {genreId, accentColor, width, height} = params.fallbackBackdrop;
      const baseW = Math.max(320, Math.round(width / Math.max(1, normalized.pixelSize)));
      const baseH = Math.max(180, Math.round(height / Math.max(1, normalized.pixelSize)));
      sourceCanvas = renderGenreBackdropToCanvas(genreId, accentColor, baseW, baseH);
    } else {
      return undefined;
    }

    if (params.signal?.aborted) {
      throw createAbortError();
    }

    const ctx = sourceCanvas.getContext('2d');
    if (!ctx) {
      releaseCanvas(sourceCanvas);
      sourceCanvas = undefined;
      return undefined;
    }
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const imgData = ctx.getImageData(0, 0, w, h);

    const paletteColors = resolvePaletteColors(normalized);
    const outRgba = await runDitherComputation(
      imgData.data,
      w,
      h,
      normalized,
      paletteColors,
      params.signal,
    );

    if (params.signal?.aborted) {
      throw createAbortError();
    }

    // Reuse owned Uint8ClampedArray directly without allocating a second RGBA buffer copy.
    const backingView =
      outRgba.buffer instanceof ArrayBuffer
        ? (outRgba as Uint8ClampedArray<ArrayBuffer>)
        : new Uint8ClampedArray(outRgba);
    const outData = new ImageData(backingView, w, h);
    ctx.putImageData(outData, 0, 0);
    const readyCanvas = sourceCanvas;
    sourceCanvas = undefined;
    return readyCanvas;
  } finally {
    if (sourceCanvas) {
      releaseCanvas(sourceCanvas);
    }
  }
}

export async function renderProcessedVisualBlob(params: {
  sourceUrl?: string;
  sourceBlob?: Blob;
  fallbackBackdrop?: {genreId: GenreId; accentColor: string; width: number; height: number};
  effect: VisualEffectConfig;
  pixelArt?: boolean;
  signal?: AbortSignal;
}): Promise<Blob | null> {
  let canvas: HTMLCanvasElement | undefined;
  try {
    canvas = await renderProcessedCanvas(params);
    if (!canvas) return null;
    if (params.signal?.aborted) return null;
    return await canvasToPngBlob(canvas);
  } catch (err) {
    if (isAbortError(err)) return null;
    return null;
  } finally {
    releaseCanvas(canvas);
  }
}

function waitWithAbort<T>(
  entry: InflightEntry,
  signal?: AbortSignal,
  onRelease?: () => void,
): Promise<T> {
  if (!signal) {
    return entry.promise as Promise<T>;
  }
  if (signal.aborted) {
    onRelease?.();
    return Promise.reject(createAbortError());
  }
  return new Promise<T>((resolve, reject) => {
    let done = false;
    const onAbort = () => {
      if (done) return;
      done = true;
      onRelease?.();
      reject(createAbortError());
    };
    signal.addEventListener('abort', onAbort, {once: true});
    entry.promise.then(
      (value) => {
        if (done) return;
        done = true;
        signal.removeEventListener('abort', onAbort);
        resolve(value as T);
      },
      (err) => {
        if (done) return;
        done = true;
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

export function peekProcessedVisualUrl(params: {
  sourceKey: string;
  effect?: VisualEffectConfig;
  pixelArt?: boolean;
}): string | undefined {
  if (!params.sourceKey || !params.effect) return undefined;
  const cacheKey = buildCanonicalProcessedEffectKey({
    sourceKey: params.sourceKey,
    effect: params.effect,
    pixelArt: params.pixelArt,
  });
  const hit = processedUrlCache.get(cacheKey);
  if (!hit) return undefined;
  // Refresh LRU position on read
  processedUrlCache.delete(cacheKey);
  processedUrlCache.set(cacheKey, hit);
  return hit.url;
}

export async function getOrComputeProcessedVisualUrl(params: {
  sourceKey: string;
  sourceUrl?: string;
  fallbackBackdrop?: {genreId: GenreId; accentColor: string; width: number; height: number};
  effect: VisualEffectConfig;
  pixelArt?: boolean;
  signal?: AbortSignal;
}): Promise<string | undefined> {
  if (params.signal?.aborted) {
    throw createAbortError();
  }

  const normalized = normalizeVisualEffect(params.effect);
  const cacheKey = buildCanonicalProcessedEffectKey({
    sourceKey: params.sourceKey,
    effect: normalized,
    pixelArt: params.pixelArt,
  });

  const hit = processedUrlCache.get(cacheKey);
  if (hit) {
    // Refresh LRU position
    processedUrlCache.delete(cacheKey);
    processedUrlCache.set(cacheKey, hit);
    return hit.url;
  }

  const releaseInflightWaiter = (activeEntry: InflightEntry) => {
    activeEntry.waiters = Math.max(0, activeEntry.waiters - 1);
    if (activeEntry.waiters === 0) {
      activeEntry.controller.abort();
      if (inflightEntries.get(cacheKey) === activeEntry) {
        inflightEntries.delete(cacheKey);
      }
    }
  };

  let entry = inflightEntries.get(cacheKey);
  if (entry) {
    entry.waiters += 1;
    const activeEntry = entry;
    return waitWithAbort<string | undefined>(activeEntry, params.signal, () => {
      releaseInflightWaiter(activeEntry);
    });
  }

  const controller = new AbortController();
  const epochAtStart = cacheEpoch;
  entry = {
    controller,
    waiters: 1,
    epoch: epochAtStart,
    sourceKey: params.sourceKey,
    promise: Promise.resolve(undefined),
  };

  const activeEntry = entry;
  activeEntry.promise = (async () => {
    let processedCanvas: HTMLCanvasElement | undefined;
    try {
      processedCanvas = await renderProcessedCanvas({
        sourceUrl: params.sourceUrl,
        fallbackBackdrop: params.fallbackBackdrop,
        effect: normalized,
        pixelArt: params.pixelArt,
        signal: controller.signal,
      });
      if (!processedCanvas) {
        return params.sourceUrl;
      }
      if (controller.signal.aborted) {
        throw createAbortError();
      }
      const {url: outUrl, bytes} = await canvasToObjectUrlWithSize(processedCanvas);
      // If cache was cleared or this inflight entry was invalidated while encoding,
      // revoke immediately instead of re-inserting stale data.
      if (
        controller.signal.aborted ||
        cacheEpoch !== epochAtStart ||
        inflightEntries.get(cacheKey) !== activeEntry
      ) {
        if (outUrl.startsWith('blob:')) {
          URL.revokeObjectURL(outUrl);
        }
        if (controller.signal.aborted) {
          throw createAbortError();
        }
        return undefined;
      }
      setLruCache(cacheKey, outUrl, bytes);
      return outUrl;
    } finally {
      releaseCanvas(processedCanvas);
      if (inflightEntries.get(cacheKey) === activeEntry) {
        inflightEntries.delete(cacheKey);
      }
    }
  })();

  inflightEntries.set(cacheKey, activeEntry);

  return waitWithAbort<string | undefined>(activeEntry, params.signal, () => {
    releaseInflightWaiter(activeEntry);
  });
}

export async function extractPaletteFromVisual(params: {
  sourceUrl?: string;
  fallbackBackdrop?: {genreId: GenreId; accentColor: string; width: number; height: number};
  count?: number;
  signal?: AbortSignal;
}): Promise<string[]> {
  let canvas: HTMLCanvasElement | undefined;
  try {
    if (params.sourceUrl) {
      const img = await loadImageElement(params.sourceUrl, params.signal);
      const maxSample = 240;
      const w = img.naturalWidth || img.width || 1;
      const h = img.naturalHeight || img.height || 1;
      const scale = Math.min(1, maxSample / Math.max(w, h));
      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return [];
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    } else if (params.fallbackBackdrop) {
      canvas = renderGenreBackdropToCanvas(
        params.fallbackBackdrop.genreId,
        params.fallbackBackdrop.accentColor,
        240,
        135,
      );
    } else {
      return [];
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return [];
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return extractDominantPaletteMainThread(data.data, canvas.width, canvas.height, params.count ?? 8);
  } finally {
    releaseCanvas(canvas);
  }
}

export function invalidateProcessedVisualCacheForSource(sourceKey: string): void {
  if (!sourceKey) return;
  const prefix = `${sourceKey}::`;
  for (const [key] of Array.from(processedUrlCache.entries())) {
    if (key.startsWith(prefix)) {
      deleteCacheEntry(key);
    }
  }
  for (const [key, entry] of Array.from(inflightEntries.entries())) {
    if (entry.sourceKey === sourceKey || key.startsWith(prefix)) {
      inflightEntries.delete(key);
      entry.controller.abort();
    }
  }
}

export function clearProcessedVisualCache(): void {
  cacheEpoch += 1;
  for (const [, entry] of Array.from(inflightEntries.entries())) {
    entry.controller.abort();
  }
  inflightEntries.clear();
  processedUrlCache.forEach((entry) => {
    if (entry.url.startsWith('blob:')) {
      URL.revokeObjectURL(entry.url);
    }
  });
  processedUrlCache.clear();
  totalCacheBytes = 0;
  workerConsecutiveFailures = 0;
  workerUnavailable = false;
  terminateDitherWorker();
}

export function getDitherCacheStats(): {
  entries: number;
  bytes: number;
  maxEntries: number;
  maxBytes: number;
  inflight: number;
  workerActive: boolean;
} {
  return {
    entries: processedUrlCache.size,
    bytes: totalCacheBytes,
    maxEntries: MAX_CACHE_ENTRIES,
    maxBytes: MAX_CACHE_BYTES,
    inflight: inflightEntries.size,
    workerActive: workerInstance !== null,
  };
}
