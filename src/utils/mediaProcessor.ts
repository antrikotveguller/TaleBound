import {
  type MetadataStripStatus,
  stripImageMetadataFromBlob,
} from './imageMetadataStripper';

export type MediaAdvisory =
  | {
      code: 'image-optimized';
      origW: number;
      origH: number;
      targetW: number;
      targetH: number;
    }
  | {
      code: 'large-wav';
    }
  | {
      code: 'metadata-not-stripped';
      mimeType: string;
      reason?: string;
    }
  | {
      code: 'metadata-strip-failed';
      mimeType: string;
      reason?: string;
    };

export interface ProcessedImageResult {
  blob: Blob;
  mimeType: string;
  width?: number;
  height?: number;
  hasAlpha: boolean;
  wasOptimized: boolean;
  metadataStatus: MetadataStripStatus;
  metadataReason?: string;
  advisory?: MediaAdvisory;
}

export interface InspectedAudioResult {
  blob: Blob;
  mimeType: string;
  advisory?: MediaAdvisory;
}

function createMediaAbortError(): Error {
  const err = new Error('Medya işleme iptal edildi.');
  err.name = 'AbortError';
  return err;
}

function isMediaAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

function loadImageElement(blob: Blob, signal?: AbortSignal): Promise<HTMLImageElement> {
  if (signal?.aborted) {
    return Promise.reject(createMediaAbortError());
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    let settled = false;

    const cleanup = (clearSrc: boolean) => {
      img.onload = null;
      img.onerror = null;
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
      if (clearSrc) {
        img.src = '';
      }
      URL.revokeObjectURL(url);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup(true);
      reject(createMediaAbortError());
    };

    if (signal) {
      signal.addEventListener('abort', onAbort, {once: true});
    }

    img.onload = () => {
      if (settled) return;
      settled = true;
      cleanup(false);
      resolve(img);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup(true);
      reject(new Error('Görsel boyutları okunamadı.'));
    };
    img.src = url;
  });
}

function releaseTempCanvas(canvas: HTMLCanvasElement | undefined): void {
  if (!canvas) return;
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // Ignore release errors in non-standard DOM shims
  }
}

function detectCanvasAlpha(img: HTMLImageElement): boolean {
  let canvas: HTMLCanvasElement | undefined;
  try {
    const sampleMax = 128;
    const scale = Math.min(1, sampleMax / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 255) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  } finally {
    releaseTempCanvas(canvas);
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

const IMAGE_EXT_TO_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
};

const AUDIO_EXT_TO_MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  flac: 'audio/flac',
  webm: 'audio/webm',
};

const MIME_TO_EXTENSION: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/ogg': '.ogg',
  'audio/wav': '.wav',
  'audio/wave': '.wav',
  'audio/x-wav': '.wav',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/aac': '.aac',
  'audio/flac': '.flac',
  'audio/webm': '.webm',
};

function getFileExtensionLower(fileName: string): string {
  const clean = fileName.trim();
  const dot = clean.lastIndexOf('.');
  if (dot <= 0 || dot === clean.length - 1) return '';
  return clean.slice(dot + 1).toLowerCase();
}

export function normalizeMimeType(rawMime: string | undefined | null): string {
  const cleaned = (rawMime ?? '').split(';')[0].trim().toLowerCase();
  if (cleaned === 'image/jpg') return 'image/jpeg';
  if (cleaned === 'audio/mp3') return 'audio/mpeg';
  if (cleaned === 'audio/x-wav' || cleaned === 'audio/wave') return 'audio/wav';
  if (cleaned === 'audio/x-m4a') return 'audio/mp4';
  return cleaned;
}

export function inferImageMimeFromFile(file: Pick<File, 'name' | 'type'>): string {
  const normalized = normalizeMimeType(file.type);
  if (normalized.startsWith('image/')) {
    return normalized;
  }
  const ext = getFileExtensionLower(file.name);
  return IMAGE_EXT_TO_MIME[ext] ?? 'image/png';
}

export function inferAudioMimeFromFile(file: Pick<File, 'name' | 'type'>): string {
  const normalized = normalizeMimeType(file.type);
  if (normalized.startsWith('audio/')) {
    return normalized;
  }
  const ext = getFileExtensionLower(file.name);
  return AUDIO_EXT_TO_MIME[ext] ?? 'audio/mpeg';
}

export function mimeTypeToExtension(
  mimeType: string | undefined | null,
  fallbackKind: 'image' | 'audio' = 'image',
): string {
  const normalized = normalizeMimeType(mimeType);
  if (normalized && MIME_TO_EXTENSION[normalized]) {
    return MIME_TO_EXTENSION[normalized];
  }
  return fallbackKind === 'audio' ? '.mp3' : '.png';
}

export function replaceExtensionForMime(
  fileName: string,
  mimeType: string,
  fallbackKind: 'image' | 'audio' = 'image',
): string {
  const targetExt = mimeTypeToExtension(mimeType, fallbackKind);
  const trimmed = fileName.trim() || (fallbackKind === 'audio' ? 'audio' : 'image');
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : trimmed;
  return `${base}${targetExt}`;
}

export function isSvgOrMarkupFile(file: Pick<File, 'name' | 'type'>): boolean {
  const normalized = normalizeMimeType(file.type);
  if (
    normalized === 'image/svg+xml' ||
    normalized === 'text/html' ||
    normalized === 'application/xhtml+xml' ||
    normalized === 'text/xml' ||
    normalized === 'application/xml'
  ) {
    return true;
  }
  return /\.(svg|svgz|html?|xhtml|xml)$/i.test(file.name.trim());
}

function buildMetadataAdvisory(
  mimeType: string,
  status: MetadataStripStatus,
  reason?: string,
): MediaAdvisory | undefined {
  if (status === 'unsupported') {
    return {code: 'metadata-not-stripped', mimeType, reason};
  }
  if (status === 'failed') {
    return {code: 'metadata-strip-failed', mimeType, reason};
  }
  return undefined;
}

export async function processImageBeforeStore(
  file: File,
  options: {
    safeOptimize: boolean;
    maxDimensionPx: number;
    minResolutionWidth?: number;
    minResolutionHeight?: number;
    isPixelArt: boolean;
    signal?: AbortSignal;
  },
): Promise<ProcessedImageResult> {
  if (options.signal?.aborted) {
    throw createMediaAbortError();
  }
  if (isSvgOrMarkupFile(file)) {
    throw new Error(
      'Güvenlik nedeniyle SVG veya aktif XML/HTML dosyaları yüklenemez. Lütfen PNG, JPEG, WebP, GIF veya AVIF kullanın.',
    );
  }
  const originalMime = inferImageMimeFromFile(file);
  const isGif = originalMime === 'image/gif' || /\.gif$/i.test(file.name);
  let width: number | undefined;
  let height: number | undefined;
  let hasAlpha =
    originalMime === 'image/png' || originalMime === 'image/webp' || isGif;

  try {
    const img = await loadImageElement(file, options.signal);
    if (options.signal?.aborted) {
      throw createMediaAbortError();
    }
    width = img.naturalWidth;
    height = img.naturalHeight;

    if (originalMime !== 'image/jpeg') {
      hasAlpha = detectCanvasAlpha(img);
    } else {
      hasAlpha = false;
    }

    const minW = options.minResolutionWidth ?? 0;
    const minH = options.minResolutionHeight ?? 0;
    const effectiveCapPx = Math.max(options.maxDimensionPx, minW, minH);

    // Never touch animated GIFs, or images when optimization is disabled / pixel art / already within bounds
    if (
      isGif ||
      !options.safeOptimize ||
      options.isPixelArt ||
      !width ||
      !height ||
      (width <= effectiveCapPx && height <= effectiveCapPx)
    ) {
      const effectiveMime = isGif ? 'image/gif' : originalMime;
      const sanitized = await stripImageMetadataFromBlob(file, effectiveMime);
      if (options.signal?.aborted) {
        throw createMediaAbortError();
      }
      return {
        blob: sanitized.blob,
        mimeType: effectiveMime,
        width,
        height,
        hasAlpha,
        wasOptimized: false,
        metadataStatus: sanitized.status,
        metadataReason: sanitized.reason,
        advisory: buildMetadataAdvisory(effectiveMime, sanitized.status, sanitized.reason),
      };
    }

    // Safe proportional downscale only for oversized non-pixel-art images,
    // strictly clamped so neither axis drops below the selected project resolution
    let ratio = effectiveCapPx / Math.max(width, height);
    if (minW > 0 && width >= minW) {
      ratio = Math.max(ratio, minW / width);
    }
    if (minH > 0 && height >= minH) {
      ratio = Math.max(ratio, minH / height);
    }
    if (ratio >= 0.99) {
      const sanitized = await stripImageMetadataFromBlob(file, originalMime);
      if (options.signal?.aborted) {
        throw createMediaAbortError();
      }
      return {
        blob: sanitized.blob,
        mimeType: originalMime,
        width,
        height,
        hasAlpha,
        wasOptimized: false,
        metadataStatus: sanitized.status,
        metadataReason: sanitized.reason,
        advisory: buildMetadataAdvisory(originalMime, sanitized.status, sanitized.reason),
      };
    }

    const targetW = Math.max(1, Math.round(width * ratio));
    const targetH = Math.max(1, Math.round(height * ratio));
    if (targetW > 16384 || targetH > 16384 || targetW * targetH > 100_000_000) {
      const sanitized = await stripImageMetadataFromBlob(file, originalMime);
      if (options.signal?.aborted) {
        throw createMediaAbortError();
      }
      return {
        blob: sanitized.blob,
        mimeType: originalMime,
        width,
        height,
        hasAlpha,
        wasOptimized: false,
        metadataStatus: sanitized.status,
        metadataReason: sanitized.reason,
        advisory: buildMetadataAdvisory(originalMime, sanitized.status, sanitized.reason),
      };
    }

    const canvas = document.createElement('canvas');
    try {
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const sanitized = await stripImageMetadataFromBlob(file, originalMime);
        if (options.signal?.aborted) {
          throw createMediaAbortError();
        }
        return {
          blob: sanitized.blob,
          mimeType: originalMime,
          width,
          height,
          hasAlpha,
          wasOptimized: false,
          metadataStatus: sanitized.status,
          metadataReason: sanitized.reason,
          advisory: buildMetadataAdvisory(originalMime, sanitized.status, sanitized.reason),
        };
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      // Preserve alpha channel: never convert transparent images to opaque JPEG
      const targetMime =
        hasAlpha || originalMime === 'image/png' || originalMime === 'image/webp'
          ? originalMime === 'image/png'
            ? 'image/png'
            : 'image/webp'
          : 'image/jpeg';

      const quality = targetMime === 'image/png' ? undefined : 0.92;
      const candidateBlob = await canvasToBlob(canvas, targetMime, quality);
      if (options.signal?.aborted) {
        throw createMediaAbortError();
      }

      if (!candidateBlob || candidateBlob.size >= file.size) {
        const sanitized = await stripImageMetadataFromBlob(file, originalMime);
        if (options.signal?.aborted) {
          throw createMediaAbortError();
        }
        return {
          blob: sanitized.blob,
          mimeType: originalMime,
          width,
          height,
          hasAlpha,
          wasOptimized: false,
          metadataStatus: sanitized.status,
          metadataReason: sanitized.reason,
          advisory: buildMetadataAdvisory(originalMime, sanitized.status, sanitized.reason),
        };
      }

      // Fresh canvas encode omits EXIF/GPS/XMP/IPTC source metadata blocks
      return {
        blob: candidateBlob,
        mimeType: targetMime,
        width: targetW,
        height: targetH,
        hasAlpha,
        wasOptimized: true,
        metadataStatus: 'stripped',
        advisory: {
          code: 'image-optimized',
          origW: width,
          origH: height,
          targetW,
          targetH,
        },
      };
    } finally {
      releaseTempCanvas(canvas);
    }
  } catch (err) {
    if (isMediaAbortError(err) || options.signal?.aborted) {
      throw createMediaAbortError();
    }
    const sanitized = await stripImageMetadataFromBlob(file, originalMime);
    if (options.signal?.aborted) {
      throw createMediaAbortError();
    }
    return {
      blob: sanitized.blob,
      mimeType: originalMime,
      width,
      height,
      hasAlpha,
      wasOptimized: false,
      metadataStatus: sanitized.status,
      metadataReason: sanitized.reason,
      advisory: buildMetadataAdvisory(originalMime, sanitized.status, sanitized.reason),
    };
  }
}

const LARGE_WAV_THRESHOLD_BYTES = 3 * 1024 * 1024; // 3 MB

export const MEDIA_LIMITS = {
  MAX_IMAGE_BYTES: 25 * 1024 * 1024, // 25 MB per image
  MAX_AUDIO_BYTES: 50 * 1024 * 1024, // 50 MB per audio
  MAX_ASSETS_PER_PROJECT: 1500, // Max media records per project
  LARGE_HTML_MEDIA_WARN_BYTES: 40 * 1024 * 1024, // Warn above 40 MB for single-HTML export
} as const;

export function getMaxAssetBytesForKind(kind?: 'image' | 'audio'): number {
  return kind === 'audio' ? MEDIA_LIMITS.MAX_AUDIO_BYTES : MEDIA_LIMITS.MAX_IMAGE_BYTES;
}

export function formatBytesAsMb(bytes: number): number {
  return Math.round((bytes / (1024 * 1024)) * 10) / 10;
}

export function inspectAudioBeforeStore(file: File): InspectedAudioResult {
  const mime = inferAudioMimeFromFile(file);
  const isWav = mime.includes('wav') || /\.wav$/i.test(file.name);

  if (isWav && file.size >= LARGE_WAV_THRESHOLD_BYTES) {
    return {
      blob: file,
      mimeType: mime,
      advisory: {
        code: 'large-wav',
      },
    };
  }

  return {
    blob: file,
    mimeType: mime,
  };
}

/**
 * Shared Base64 data URL encoder reused across backup export and standalone HTML packaging.
 */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Medya verisi Base64 biçimine dönüştürülemedi.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Dosya okuma hatası.'));
    reader.readAsDataURL(blob);
  });
}
