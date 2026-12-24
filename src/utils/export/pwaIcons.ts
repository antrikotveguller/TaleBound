import type {
  AppIconSlotId,
  AssetRecord,
  TaleboundProject,
} from '../../types/project';
import {
  DEFAULT_APP_BACKGROUND_COLOR,
  DEFAULT_APP_THEME_COLOR,
  createDefaultAppIdentity,
  normalizeAppHexColor,
} from '../appIdentity';
import {drawCroppedIconToCanvas, type IconCropParams} from '../appIconCanvas';
import type {PwaIconAssetEntry} from './pwaBuilder';

export interface ResolvedPwaIconAsset {
  blob: Blob;
  entry: PwaIconAssetEntry;
}

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

let crcTable: Uint32Array | null = null;
function getCrcTable(): Uint32Array {
  if (crcTable) return crcTable;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  crcTable = table;
  return table;
}

function crc32(bytes: Uint8Array): number {
  const table = getCrcTable();
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  const MOD_ADLER = 65521;
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    a = (a + bytes[i]) % MOD_ADLER;
    b = (b + a) % MOD_ADLER;
  }
  return ((b << 16) | a) >>> 0;
}

function writeU32BE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = (val >>> 24) & 0xff;
  buf[offset + 1] = (val >>> 16) & 0xff;
  buf[offset + 2] = (val >>> 8) & 0xff;
  buf[offset + 3] = val & 0xff;
}

function buildPngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  writeU32BE(chunk, 0, data.length);
  for (let i = 0; i < 4; i += 1) {
    chunk[4 + i] = type.charCodeAt(i) & 0xff;
  }
  chunk.set(data, 8);
  const crcVal = crc32(chunk.subarray(4, 8 + data.length));
  writeU32BE(chunk, 8 + data.length, crcVal);
  return chunk;
}

function buildStoredZlibStream(raw: Uint8Array): Uint8Array {
  const MAX_BLOCK = 65535;
  const blockCount = Math.max(1, Math.ceil(raw.length / MAX_BLOCK));
  const totalLen = 2 + raw.length + blockCount * 5 + 4;
  const out = new Uint8Array(totalLen);
  let pos = 0;

  // zlib header (CMF=0x78, FLG=0x01 -> no preset dict, FCHECK valid)
  out[pos++] = 0x78;
  out[pos++] = 0x01;

  let offset = 0;
  if (raw.length === 0) {
    out[pos++] = 0x01;
    out[pos++] = 0x00;
    out[pos++] = 0x00;
    out[pos++] = 0xff;
    out[pos++] = 0xff;
  } else {
    while (offset < raw.length) {
      const len = Math.min(MAX_BLOCK, raw.length - offset);
      const isFinal = offset + len >= raw.length ? 1 : 0;
      const nlen = (~len) & 0xffff;
      out[pos++] = isFinal;
      out[pos++] = len & 0xff;
      out[pos++] = (len >>> 8) & 0xff;
      out[pos++] = nlen & 0xff;
      out[pos++] = (nlen >>> 8) & 0xff;
      out.set(raw.subarray(offset, offset + len), pos);
      pos += len;
      offset += len;
    }
  }

  writeU32BE(out, pos, adler32(raw));
  return out;
}

function parseHexRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  const normalized = normalizeAppHexColor(hex, '');
  if (!normalized || normalized.length !== 7) return fallback;
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return fallback;
  return [r, g, b];
}

/**
 * Pure-JS RGBA PNG generator with valid IHDR dimensions and IEEE 802.3 CRC-32.
 * Works deterministically in both Node.js/Vitest (without canvas) and browsers.
 */
export function buildProceduralFallbackPngBytes(
  size: number,
  backgroundColor: string,
  accentColor: string,
  maskableSafeZone = false,
): Uint8Array {
  const safeSize = Math.max(1, Math.min(1024, Math.round(size)));
  const [bgR, bgG, bgB] = parseHexRgb(backgroundColor, [15, 23, 42]);
  const [acR, acG, acB] = parseHexRgb(accentColor, [226, 168, 107]);

  const stride = 1 + safeSize * 4;
  const rawScanlines = new Uint8Array(stride * safeSize);

  const cx = (safeSize - 1) / 2;
  const cy = (safeSize - 1) / 2;
  const safeScale = maskableSafeZone ? 0.68 : 0.84;
  const diamondRadius = Math.max(2, (safeSize * safeScale) / 2);
  const innerRadius = diamondRadius * 0.48;

  for (let y = 0; y < safeSize; y += 1) {
    const rowOff = y * stride;
    rawScanlines[rowOff] = 0; // PNG filter type 0 (None)
    const dy = Math.abs(y - cy);
    for (let x = 0; x < safeSize; x += 1) {
      const dx = Math.abs(x - cx);
      const px = rowOff + 1 + x * 4;

      const manhattan = dx + dy;
      const inOuterFrame =
        !maskableSafeZone &&
        safeSize >= 16 &&
        (x === 0 || y === 0 || x === safeSize - 1 || y === safeSize - 1);

      let r = bgR;
      let g = bgG;
      let b = bgB;

      if (inOuterFrame) {
        r = Math.round(bgR * 0.6 + acR * 0.4);
        g = Math.round(bgG * 0.6 + acG * 0.4);
        b = Math.round(bgB * 0.6 + acB * 0.4);
      } else if (manhattan <= diamondRadius && manhattan >= innerRadius) {
        r = acR;
        g = acG;
        b = acB;
      } else if (manhattan < innerRadius * 0.72) {
        r = Math.min(255, Math.round(acR * 0.35 + 245 * 0.65));
        g = Math.min(255, Math.round(acG * 0.35 + 245 * 0.65));
        b = Math.min(255, Math.round(acB * 0.35 + 245 * 0.65));
      }

      rawScanlines[px] = r;
      rawScanlines[px + 1] = g;
      rawScanlines[px + 2] = b;
      rawScanlines[px + 3] = 255;
    }
  }

  const ihdr = new Uint8Array(13);
  writeU32BE(ihdr, 0, safeSize);
  writeU32BE(ihdr, 4, safeSize);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const ihdrChunk = buildPngChunk('IHDR', ihdr);
  const idatChunk = buildPngChunk('IDAT', buildStoredZlibStream(rawScanlines));
  const iendChunk = buildPngChunk('IEND', new Uint8Array(0));

  const out = new Uint8Array(
    PNG_SIGNATURE.length + ihdrChunk.length + idatChunk.length + iendChunk.length,
  );
  let offset = 0;
  out.set(PNG_SIGNATURE, offset);
  offset += PNG_SIGNATURE.length;
  out.set(ihdrChunk, offset);
  offset += ihdrChunk.length;
  out.set(idatChunk, offset);
  offset += idatChunk.length;
  out.set(iendChunk, offset);
  return out;
}

function uint8ToPngBlob(bytes: Uint8Array): Blob {
  const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return new Blob([copy as ArrayBuffer], {type: 'image/png'});
}

function canUseBrowserCanvas(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  );
}

async function renderBlobToPngCanvas(
  sourceBlob: Blob,
  targetWidth: number,
  targetHeight: number,
  params: IconCropParams,
): Promise<Blob | null> {
  if (!canUseBrowserCanvas()) return null;

  const objectUrl = URL.createObjectURL(sourceBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode source image'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    try {
      drawCroppedIconToCanvas(ctx, img, targetWidth, targetHeight, params);
      const out = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      return out;
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface TargetPwaIconSpec {
  slotId: AppIconSlotId;
  fileName: string;
  width: number;
  height: number;
  purpose: PwaIconAssetEntry['purpose'];
  paddingPct: number;
  opaqueBg: boolean;
}

const TARGET_PWA_ICON_SPECS: readonly TargetPwaIconSpec[] = [
  {slotId: 'favicon16', fileName: 'favicon-16x16.png', width: 16, height: 16, purpose: 'favicon', paddingPct: 0, opaqueBg: false},
  {slotId: 'favicon32', fileName: 'favicon-32x32.png', width: 32, height: 32, purpose: 'favicon', paddingPct: 0, opaqueBg: false},
  {slotId: 'favicon48', fileName: 'favicon-48x48.png', width: 48, height: 48, purpose: 'favicon', paddingPct: 0, opaqueBg: false},
  {slotId: 'appleTouchIcon', fileName: 'apple-touch-icon.png', width: 180, height: 180, purpose: 'apple-touch', paddingPct: 0, opaqueBg: true},
  {slotId: 'icon192', fileName: 'icon-192.png', width: 192, height: 192, purpose: 'any', paddingPct: 0, opaqueBg: false},
  {slotId: 'icon512', fileName: 'icon-512.png', width: 512, height: 512, purpose: 'any', paddingPct: 0, opaqueBg: false},
  {slotId: 'maskableIcon', fileName: 'icon-maskable-512.png', width: 512, height: 512, purpose: 'maskable', paddingPct: 12, opaqueBg: true},
];

export async function resolvePwaIconAssets(params: {
  project: Pick<TaleboundProject, 'appIdentity' | 'theme' | 'mainMenu'>;
  getAssetRecord: (assetId: string) => Promise<AssetRecord | undefined>;
  engineLogoBlob: Blob | null;
}): Promise<ResolvedPwaIconAsset[]> {
  const {project, getAssetRecord, engineLogoBlob} = params;
  const identity = project.appIdentity ?? createDefaultAppIdentity(project);
  const bgColor = normalizeAppHexColor(
    identity.backgroundColor || project.theme?.dialogueBgColor,
    DEFAULT_APP_BACKGROUND_COLOR,
  );
  const themeColor = normalizeAppHexColor(
    identity.themeColor || project.theme?.accentColor,
    DEFAULT_APP_THEME_COLOR,
  );

  const assetCache = new Map<string, AssetRecord | undefined>();
  const loadImageRecord = async (assetId: string | null | undefined): Promise<AssetRecord | undefined> => {
    if (!assetId) return undefined;
    if (assetCache.has(assetId)) return assetCache.get(assetId);
    const rec = await getAssetRecord(assetId);
    const valid = rec && rec.kind === 'image' ? rec : undefined;
    assetCache.set(assetId, valid);
    return valid;
  };

  const originalSourceRec = await loadImageRecord(identity.originalSourceAssetId);
  const generalFaviconRec = await loadImageRecord(identity.icons.favicon);
  const menuBgRec = await loadImageRecord(project.mainMenu?.backgroundAssetId);

  const results: ResolvedPwaIconAsset[] = [];

  for (const spec of TARGET_PWA_ICON_SPECS) {
    const path = `assets/icons/${spec.fileName}`;
    const uploadedRec = await loadImageRecord(identity.icons[spec.slotId]);

    if (uploadedRec) {
      const resized = await renderBlobToPngCanvas(uploadedRec.blob, spec.width, spec.height, {
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        paddingPct: 0,
        fit: 'cover',
        backgroundColor: spec.opaqueBg ? bgColor : 'transparent',
      });
      const canUseOriginalPng =
        !resized &&
        uploadedRec.mimeType.toLowerCase().includes('png') &&
        (!uploadedRec.width || uploadedRec.width === spec.width) &&
        (!uploadedRec.height || uploadedRec.height === spec.height);

      const blob =
        resized ??
        (canUseOriginalPng
          ? uploadedRec.blob
          : uint8ToPngBlob(
              buildProceduralFallbackPngBytes(
                spec.width,
                bgColor,
                themeColor,
                spec.purpose === 'maskable',
              ),
            ));

      results.push({
        blob,
        entry: {
          path,
          width: spec.width,
          height: spec.height,
          mimeType: 'image/png',
          purpose: spec.purpose,
          source: 'uploaded',
          hasSafeZonePadding: spec.purpose === 'maskable' ? false : undefined,
        },
      });
      continue;
    }

    const fallbackSourceRec =
      (spec.purpose === 'favicon' ? generalFaviconRec : undefined) ??
      originalSourceRec ??
      menuBgRec;
    const fallbackBlob = fallbackSourceRec?.blob ?? engineLogoBlob;
    const derivedSource: PwaIconAssetEntry['source'] = originalSourceRec
      ? 'derived-from-source'
      : fallbackSourceRec || engineLogoBlob
        ? 'derived-from-asset'
        : 'generated-default';

    let finalBlob: Blob | null = null;
    if (fallbackBlob) {
      finalBlob = await renderBlobToPngCanvas(fallbackBlob, spec.width, spec.height, {
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        paddingPct: spec.paddingPct,
        fit: spec.purpose === 'maskable' ? 'contain' : 'cover',
        backgroundColor: spec.opaqueBg ? bgColor : 'transparent',
      });
    }

    if (!finalBlob) {
      finalBlob = uint8ToPngBlob(
        buildProceduralFallbackPngBytes(
          spec.width,
          bgColor,
          themeColor,
          spec.purpose === 'maskable',
        ),
      );
    }

    results.push({
      blob: finalBlob,
      entry: {
        path,
        width: spec.width,
        height: spec.height,
        mimeType: 'image/png',
        purpose: spec.purpose,
        source: derivedSource,
        hasSafeZonePadding: spec.purpose === 'maskable' ? true : undefined,
      },
    });
  }

  // Optional Splash Screen PNG — only packaged when explicitly uploaded
  const splashRec = await loadImageRecord(identity.icons.splashImage);
  if (splashRec) {
    const splashPng = await renderBlobToPngCanvas(splashRec.blob, 1080, 1920, {
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      paddingPct: 0,
      fit: 'contain',
      backgroundColor: bgColor,
    });
    const splashBlob =
      splashPng ??
      (splashRec.mimeType.toLowerCase().includes('png')
        ? splashRec.blob
        : uint8ToPngBlob(buildProceduralFallbackPngBytes(512, bgColor, themeColor, false)));

    results.push({
      blob: splashBlob,
      entry: {
        path: 'assets/icons/splash-screen.png',
        width: splashRec.width || 1080,
        height: splashRec.height || 1920,
        mimeType: 'image/png',
        purpose: 'splash',
        source: 'uploaded',
      },
    });
  }

  return results;
}
