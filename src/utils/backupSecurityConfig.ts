import type {AssetKind} from '../types/project';
import {MEDIA_LIMITS, normalizeMimeType} from './mediaProcessor';

/**
 * Centralized security & integrity limits for TaleBound backup inspection,
 * backup import (.json and .talebound.zip), and project validation.
 *
 * Keeping all limits in a single audited module avoids magic numbers scattered
 * across validation, ZIP streaming, and IndexedDB persistence layers.
 */
export const BACKUP_SECURITY_LIMITS = {
  /** Maximum compressed file size accepted for `.talebound.zip` backups (512 MB). */
  MAX_ZIP_COMPRESSED_BYTES: 512 * 1024 * 1024,
  /** Maximum raw file size accepted for legacy `.json` project backups (256 MB). */
  MAX_JSON_BACKUP_BYTES: 256 * 1024 * 1024,
  /** Maximum uncompressed `project.json` manifest size inside a ZIP archive (32 MB). */
  MAX_MANIFEST_JSON_BYTES: 32 * 1024 * 1024,
  /** Maximum total entries allowed inside a `.talebound.zip` archive (assets + folders + manifest). */
  MAX_ZIP_ENTRY_COUNT: 2000,
  /** Maximum cumulative decompressed bytes allowed when extracting a `.talebound.zip` archive (768 MB). */
  MAX_ZIP_TOTAL_DECOMPRESSED_BYTES: 768 * 1024 * 1024,
  /**
   * Minimum cumulative decompressed bytes (1 MB) before enforcing zip-bomb compression ratio
   * so legitimate tiny test fixtures or small metadata files do not false-positive.
   */
  ZIP_BOMB_RATIO_CHECK_MIN_BYTES: 1 * 1024 * 1024,
  /** Maximum allowed total decompressed / compressed ratio once above `ZIP_BOMB_RATIO_CHECK_MIN_BYTES`. */
  MAX_ZIP_COMPRESSION_RATIO: 100,
  /** Maximum byte size representable by standard ZIP32 32-bit offsets/sizes (~4 GiB). */
  MAX_ZIP32_BYTES: 0xffffffff,
  /** Allowed ZIP compression methods: 0 (STORE) and 8 (DEFLATE) only. */
  ALLOWED_ZIP_COMPRESSION_METHODS: [0, 8] as readonly number[],

  /** Single image asset byte cap (25 MB, sourced from MEDIA_LIMITS). */
  MAX_IMAGE_BYTES: MEDIA_LIMITS.MAX_IMAGE_BYTES,
  /** Single audio asset byte cap (50 MB, sourced from MEDIA_LIMITS). */
  MAX_AUDIO_BYTES: MEDIA_LIMITS.MAX_AUDIO_BYTES,
  /** Maximum media records allowed per project (1500, sourced from MEDIA_LIMITS). */
  MAX_ASSETS_PER_PROJECT: MEDIA_LIMITS.MAX_ASSETS_PER_PROJECT,

  /** Structural limits for imported and validated project payloads. */
  MAX_SCENES_PER_PROJECT: 500,
  MAX_CHARACTERS_PER_SCENE: 30,
  MAX_CHOICES_PER_SCENE: 20,
  MAX_LOCATIONS_PER_PROJECT: 200,
  MAX_ADDITIONAL_LANGUAGES: 20,

  /** Bounded string lengths to prevent pathological payloads in metadata or dialogue. */
  MAX_TITLE_LENGTH: 200,
  MAX_SPEAKER_NAME_LENGTH: 120,
  MAX_DIALOGUE_TEXT_LENGTH: 20000,
  MAX_CHOICE_LABEL_LENGTH: 300,
  MAX_CHARACTER_NAME_LENGTH: 120,
  MAX_ASSET_ID_LENGTH: 160,
  MAX_FILE_NAME_LENGTH: 255,
  MAX_ZIP_PATH_LENGTH: 512,
} as const;

export const ALLOWED_IMPORT_IMAGE_MIMES: ReadonlySet<string> = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
]);

export const ALLOWED_IMPORT_AUDIO_MIMES: ReadonlySet<string> = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/webm',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
]);

export function isMimeAllowedForKind(
  rawMime: string,
  normMime: string,
  kind?: AssetKind,
): boolean {
  const isImage =
    ALLOWED_IMPORT_IMAGE_MIMES.has(rawMime) || ALLOWED_IMPORT_IMAGE_MIMES.has(normMime);
  const isAudio =
    ALLOWED_IMPORT_AUDIO_MIMES.has(rawMime) || ALLOWED_IMPORT_AUDIO_MIMES.has(normMime);
  if (kind === 'image') return isImage;
  if (kind === 'audio') return isAudio;
  return isImage || isAudio;
}

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  if (start < 0 || start + length > bytes.length) return '';
  let out = '';
  for (let i = start; i < start + length; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function hasUnsafeTextMarkupPrefix(bytes: Uint8Array): boolean {
  // Skip UTF-8 BOM + ASCII whitespace up to first 64 bytes
  let offset = 0;
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    offset = 3;
  }
  while (
    offset < bytes.length &&
    offset < 64 &&
    (bytes[offset] === 0x20 ||
      bytes[offset] === 0x09 ||
      bytes[offset] === 0x0a ||
      bytes[offset] === 0x0d)
  ) {
    offset += 1;
  }
  const head = readAscii(bytes, offset, Math.min(32, bytes.length - offset)).toLowerCase();
  return (
    head.startsWith('<svg') ||
    head.startsWith('<?xml') ||
    head.startsWith('<!doctype') ||
    head.startsWith('<html') ||
    head.startsWith('<script')
  );
}

export type DetectedMediaSignature =
  | 'image/png'
  | 'image/jpeg'
  | 'image/gif'
  | 'image/webp'
  | 'image/avif'
  | 'audio/mpeg'
  | 'audio/ogg'
  | 'audio/wav'
  | 'audio/flac'
  | 'audio/webm'
  | 'audio/mp4'
  | 'audio/aac'
  | 'unsafe-markup'
  | null;

/**
 * Inspects binary header magic bytes to determine the real underlying media format.
 * Returns `'unsafe-markup'` if active XML/SVG/HTML markup is disguised inside bytes,
 * or `null` when the binary signature does not match any supported format.
 */
export function inspectMediaMagicSignature(bytes: Uint8Array): DetectedMediaSignature {
  if (bytes.length === 0) return null;
  if (hasUnsafeTextMarkupPrefix(bytes)) return 'unsafe-markup';

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // GIF: GIF87a / GIF89a
  if (bytes.length >= 6) {
    const gifSig = readAscii(bytes, 0, 6);
    if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
      return 'image/gif';
    }
  }

  // RIFF containers: WEBP or WAV
  if (bytes.length >= 12 && readAscii(bytes, 0, 4) === 'RIFF') {
    const subFormat = readAscii(bytes, 8, 4);
    if (subFormat === 'WEBP') return 'image/webp';
    if (subFormat === 'WAVE') return 'audio/wav';
  }

  // OGG: OggS
  if (bytes.length >= 4 && readAscii(bytes, 0, 4) === 'OggS') {
    return 'audio/ogg';
  }

  // FLAC: fLaC
  if (bytes.length >= 4 && readAscii(bytes, 0, 4) === 'fLaC') {
    return 'audio/flac';
  }

  // WebM / EBML: 1A 45 DF A3
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return 'audio/webm';
  }

  // ISO BMFF (`ftyp` box at offset 4..7): AVIF or MP4/M4A
  if (bytes.length >= 12 && readAscii(bytes, 4, 4) === 'ftyp') {
    const majorBrand = readAscii(bytes, 8, 4).toLowerCase();
    const scanLimit = Math.min(bytes.length, 64);
    let brandsSlice = majorBrand;
    for (let pos = 16; pos + 4 <= scanLimit; pos += 4) {
      brandsSlice += ` ${readAscii(bytes, pos, 4).toLowerCase()}`;
    }
    if (majorBrand === 'avif' || majorBrand === 'avis' || brandsSlice.includes('avif') || brandsSlice.includes('avis')) {
      return 'image/avif';
    }
    if (
      majorBrand === 'm4a ' ||
      majorBrand === 'm4b ' ||
      majorBrand === 'mp42' ||
      majorBrand === 'mp41' ||
      majorBrand === 'isom' ||
      majorBrand === 'iso2' ||
      majorBrand === 'f4a ' ||
      brandsSlice.includes('mp4') ||
      brandsSlice.includes('m4a') ||
      brandsSlice.includes('isom')
    ) {
      return 'audio/mp4';
    }
  }

  // MP3 with ID3v2 tag
  if (bytes.length >= 3 && readAscii(bytes, 0, 3) === 'ID3') {
    return 'audio/mpeg';
  }

  // AAC ADIF
  if (bytes.length >= 4 && readAscii(bytes, 0, 4) === 'ADIF') {
    return 'audio/aac';
  }

  // AAC ADTS frame sync: FF F1 or FF F9 (layer bits == 00)
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0) {
    return 'audio/aac';
  }

  // MP3 raw MPEG audio frame sync: 11 sync bits, version != reserved (01), layer != 00
  if (
    bytes.length >= 2 &&
    bytes[0] === 0xff &&
    (bytes[1] & 0xe0) === 0xe0 &&
    (bytes[1] & 0x18) !== 0x08 &&
    (bytes[1] & 0x06) !== 0x00
  ) {
    return 'audio/mpeg';
  }

  return null;
}

/**
 * Verifies that raw binary bytes are non-empty, carry an allowed media magic-byte
 * signature, and match the declared MIME type and expected asset kind (`image` / `audio`).
 * Throws a descriptive localized error on mismatch or corruption.
 */
export function verifyMediaMagicBytes(
  bytes: Uint8Array,
  declaredMime: string,
  expectedKind: AssetKind,
  label = '',
): string {
  const ctx = label ? ` (${label})` : '';
  if (!bytes || bytes.length === 0) {
    throw new Error(`Boş veya bozuk medya içeriği tespit edildi${ctx}.`);
  }

  const rawDeclared = declaredMime.split(';')[0].trim().toLowerCase();
  const normalizedDeclared = normalizeMimeType(rawDeclared);
  if (!isMimeAllowedForKind(rawDeclared, normalizedDeclared, expectedKind)) {
    throw new Error(`İzin verilmeyen veya türle uyumsuz MIME türü (${declaredMime})${ctx}.`);
  }

  const detected = inspectMediaMagicSignature(bytes);
  if (detected === 'unsafe-markup') {
    throw new Error(`Güvenlik ihlali: aktif XML/SVG/HTML içeriği medya olarak içe aktarılamaz${ctx}.`);
  }
  if (!detected) {
    throw new Error(
      `Geçersiz veya bozuk dosya imzası: beyan edilen MIME (${normalizedDeclared}) ile dosya içeriği doğrulanamadı${ctx}.`,
    );
  }

  const exactMatch = detected === normalizedDeclared;
  const aacInMp4Match = detected === 'audio/mp4' && normalizedDeclared === 'audio/aac';
  if (!exactMatch && !aacInMp4Match) {
    throw new Error(
      `MIME türü ve dosya içeriği uyuşmuyor: beyan edilen ${normalizedDeclared}, tespit edilen ${detected}${ctx}.`,
    );
  }

  return normalizedDeclared;
}

export async function verifyBlobMediaSignature(
  blob: Blob,
  declaredMime: string,
  expectedKind: AssetKind,
  label = '',
): Promise<string> {
  if (blob.size === 0) {
    const ctx = label ? ` (${label})` : '';
    throw new Error(`Boş veya bozuk medya içeriği tespit edildi${ctx}.`);
  }
  const head = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
  return verifyMediaMagicBytes(head, declaredMime, expectedKind, label);
}
