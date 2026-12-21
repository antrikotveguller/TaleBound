import {BACKUP_SECURITY_LIMITS} from './backupSecurityConfig';

const SIG_LFH = 0x04034b50;
const SIG_CDH = 0x02014b50;
const SIG_EOCD = 0x06054b50;
const SIG_ZIP64_LOCATOR = 0x07064b50;
const SIG_ZIP64_EOCD = 0x06064b50;

const EOCD_FIXED_SIZE = 22;
const EOCD_MAX_COMMENT_SIZE = 65535;
const EOCD_SEARCH_WINDOW = EOCD_FIXED_SIZE + EOCD_MAX_COMMENT_SIZE;
const ZIP64_LOCATOR_SIZE = 20;
const CDH_FIXED_SIZE = 46;
const LFH_FIXED_SIZE = 30;
const ZIP64_EXTRA_HEADER_ID = 0x0001;

const GPFLAG_ENCRYPTED = 0x0001;
const GPFLAG_DATA_DESCRIPTOR = 0x0008;
const GPFLAG_PATCHED_DATA = 0x0020;
const GPFLAG_STRONG_ENCRYPT = 0x0040;
const GPFLAG_UTF8 = 0x0800;

const WINDOWS_RESERVED_BASENAMES = new Set([
  'con',
  'prn',
  'aux',
  'nul',
  'com1',
  'com2',
  'com3',
  'com4',
  'com5',
  'com6',
  'com7',
  'com8',
  'com9',
  'lpt1',
  'lpt2',
  'lpt3',
  'lpt4',
  'lpt5',
  'lpt6',
  'lpt7',
  'lpt8',
  'lpt9',
]);

const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const WINDOWS_DRIVE_PREFIX_RE = /^[a-zA-Z]:/;

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export interface Crc32Hasher {
  update(chunk: Uint8Array): void;
  digest(): number;
}

/**
 * Incremental IEEE 802.3 CRC32 hasher matching ZIP header checksum semantics.
 */
export function createCrc32Hasher(): Crc32Hasher {
  let crc = 0xffffffff;
  return {
    update(chunk: Uint8Array) {
      for (let i = 0; i < chunk.byteLength; i += 1) {
        crc = CRC32_TABLE[(crc ^ chunk[i]) & 0xff] ^ (crc >>> 8);
      }
    },
    digest(): number {
      return (crc ^ 0xffffffff) >>> 0;
    },
  };
}

export function computeCrc32(bytes: Uint8Array): number {
  const hasher = createCrc32Hasher();
  hasher.update(bytes);
  return hasher.digest();
}

export class ZipSecurityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ZipSecurityError';
  }
}

export interface ValidatedZipEntry {
  name: string;
  isDir: boolean;
  compressionMethod: number;
  gpFlags: number;
  hasDataDescriptor: boolean;
  expectedCrc32: number;
  declaredCompressedSize: number;
  declaredUncompressedSize: number;
  localHeaderOffset: number;
}

export interface ValidatedZipArchiveInfo {
  compressedBytes: number;
  eocdOffset: number;
  cdOffset: number;
  cdSize: number;
  entryCount: number;
  totalDeclaredUncompressedBytes: number;
  entriesByName: Map<string, ValidatedZipEntry>;
}

export interface ValidateZipArchiveOptions {
  maxCompressedBytes?: number;
  maxEntryCount?: number;
  maxSingleEntryBytes?: number;
  maxTotalDecompressedBytes?: number;
  ratioCheckMinBytes?: number;
  maxCompressionRatio?: number;
  allowedCompressionMethods?: readonly number[];
  signal?: AbortSignal;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const err = new Error(
      'ZIP doğrulama işlemi iptal edildi. Önceki verileriniz değişmeden korundu.',
    );
    err.name = 'AbortError';
    throw err;
  }
}

/**
 * Checks whether an archive entry path is safe against path traversal,
 * absolute paths, backslashes, null/control characters, Windows drive letters,
 * colon alternate-data-streams, and Windows reserved device names.
 */
export function isSafeArchiveEntryPath(rawPath: string, isDir: boolean): boolean {
  if (typeof rawPath !== 'string' || !rawPath) return false;
  if (
    rawPath.length > BACKUP_SECURITY_LIMITS.MAX_ZIP_PATH_LENGTH ||
    rawPath.startsWith('/') ||
    rawPath.includes('\\') ||
    CONTROL_CHAR_RE.test(rawPath) ||
    WINDOWS_DRIVE_PREFIX_RE.test(rawPath)
  ) {
    return false;
  }
  const stripped = isDir && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;
  if (!stripped || stripped.endsWith('/')) return false;
  const segments = stripped.split('/');
  return segments.every((seg) => {
    if (!seg || seg === '.' || seg === '..') return false;
    if (seg.endsWith('.') || seg.endsWith(' ')) return false;
    if (seg.includes(':')) return false;
    const dotIdx = seg.indexOf('.');
    const baseName = (dotIdx >= 0 ? seg.slice(0, dotIdx) : seg).trim().toLowerCase();
    if (!baseName || WINDOWS_RESERVED_BASENAMES.has(baseName)) return false;
    return true;
  });
}

function readU16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readU32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function getSourceLength(source: Blob | ArrayBuffer | Uint8Array): number {
  if (source instanceof ArrayBuffer) return source.byteLength;
  if (ArrayBuffer.isView(source)) return source.byteLength;
  return source.size;
}

async function readSourceSlice(
  source: Blob | ArrayBuffer | Uint8Array,
  start: number,
  end: number,
): Promise<Uint8Array> {
  if (source instanceof ArrayBuffer) {
    return new Uint8Array(source, start, end - start);
  }
  if (ArrayBuffer.isView(source)) {
    return new Uint8Array(source.buffer, source.byteOffset + start, end - start);
  }
  const buf = await source.slice(start, end).arrayBuffer();
  return new Uint8Array(buf);
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  for (let i = 0; i < a.byteLength; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function extraFieldContainsZip64(extra: Uint8Array): boolean {
  let pos = 0;
  while (pos + 4 <= extra.byteLength) {
    const headerId = readU16LE(extra, pos);
    const dataSize = readU16LE(extra, pos + 2);
    if (pos + 4 + dataSize > extra.byteLength) {
      throw new ZipSecurityError('ZIP ek alan (extra field) yapısı bozuk veya kesilmiş.');
    }
    if (headerId === ZIP64_EXTRA_HEADER_ID) {
      return true;
    }
    pos += 4 + dataSize;
  }
  return false;
}

function decodeEntryName(nameBytes: Uint8Array, gpFlags: number): string {
  try {
    if ((gpFlags & GPFLAG_UTF8) !== 0) {
      return new TextDecoder('utf-8', {fatal: true}).decode(nameBytes);
    }
    // Non-UTF8 entries should stay strict UTF-8/ASCII to avoid encoding differentials
    return new TextDecoder('utf-8', {fatal: true}).decode(nameBytes);
  } catch {
    throw new ZipSecurityError('ZIP arşivindeki dosya adı geçerli UTF-8 kodlamasına sahip değil.');
  }
}

/**
 * Validates the raw binary structure of a ZIP archive using bounded slice reads
 * (so multi-hundred-MB Blobs are NOT copied fully into RAM):
 * - EOCD presence, bounds, exact comment length, and no trailing unparsed bytes
 * - Multi-disk rejection
 * - ZIP64 / ZIP32 boundary enforcement (rejects ZIP64 extensions)
 * - Central Directory entry integrity, count limits, compression method allowlist,
 *   encryption flag rejection, path traversal/control-char/reserved-name checks,
 *   case-insensitive duplicate path checks, and declared size / ratio limits
 * - Local File Header signature, filename, compression, encryption, and payload bounds
 */
export async function validateZipArchiveStructure(
  zipSource: Blob | ArrayBuffer | Uint8Array,
  options?: ValidateZipArchiveOptions,
): Promise<ValidatedZipArchiveInfo> {
  const signal = options?.signal;
  throwIfAborted(signal);

  const maxCompressedBytes =
    options?.maxCompressedBytes ?? BACKUP_SECURITY_LIMITS.MAX_ZIP_COMPRESSED_BYTES;
  const maxEntryCount = options?.maxEntryCount ?? BACKUP_SECURITY_LIMITS.MAX_ZIP_ENTRY_COUNT;
  const maxSingleEntryBytes =
    options?.maxSingleEntryBytes ??
    Math.max(
      BACKUP_SECURITY_LIMITS.MAX_MANIFEST_JSON_BYTES,
      BACKUP_SECURITY_LIMITS.MAX_AUDIO_BYTES,
    );
  const maxTotalDecompressedBytes =
    options?.maxTotalDecompressedBytes ??
    BACKUP_SECURITY_LIMITS.MAX_ZIP_TOTAL_DECOMPRESSED_BYTES;
  const ratioCheckMinBytes =
    options?.ratioCheckMinBytes ?? BACKUP_SECURITY_LIMITS.ZIP_BOMB_RATIO_CHECK_MIN_BYTES;
  const maxCompressionRatio =
    options?.maxCompressionRatio ?? BACKUP_SECURITY_LIMITS.MAX_ZIP_COMPRESSION_RATIO;
  const allowedMethods = new Set(
    options?.allowedCompressionMethods ?? BACKUP_SECURITY_LIMITS.ALLOWED_ZIP_COMPRESSION_METHODS,
  );

  const totalSize = getSourceLength(zipSource);
  if (totalSize < EOCD_FIXED_SIZE) {
    throw new ZipSecurityError('Bozuk veya kesilmiş ZIP arşivi: dosya sonu dizini (EOCD) eksik.');
  }
  if (totalSize > BACKUP_SECURITY_LIMITS.MAX_ZIP32_BYTES || totalSize > maxCompressedBytes) {
    throw new ZipSecurityError(
      'ZIP arşiv boyutu izin verilen ZIP32 veya güvenlik üst sınırını aşıyor.',
    );
  }

  // Scan trailing window for End of Central Directory (0x06054b50)
  const tailStart = Math.max(0, totalSize - EOCD_SEARCH_WINDOW);
  const tailBytes = await readSourceSlice(zipSource, tailStart, totalSize);
  throwIfAborted(signal);

  let eocdRelOffset = -1;
  for (let i = tailBytes.byteLength - EOCD_FIXED_SIZE; i >= 0; i -= 1) {
    if (readU32LE(tailBytes, i) === SIG_EOCD) {
      const commentLen = readU16LE(tailBytes, i + 20);
      if (i + EOCD_FIXED_SIZE + commentLen === tailBytes.byteLength) {
        eocdRelOffset = i;
        break;
      }
    }
  }

  if (eocdRelOffset < 0) {
    throw new ZipSecurityError(
      'Bozuk veya kesilmiş ZIP arşivi: geçerli merkezi dizin sonu (EOCD) kaydı bulunamadı.',
    );
  }

  const eocdOffset = tailStart + eocdRelOffset;
  const diskNo = readU16LE(tailBytes, eocdRelOffset + 4);
  const cdStartDisk = readU16LE(tailBytes, eocdRelOffset + 6);
  const diskEntryCount = readU16LE(tailBytes, eocdRelOffset + 8);
  const totalEntryCount = readU16LE(tailBytes, eocdRelOffset + 10);
  const cdSize = readU32LE(tailBytes, eocdRelOffset + 12);
  const cdOffset = readU32LE(tailBytes, eocdRelOffset + 16);

  // Detect ZIP64 sentinel values or ZIP64 locator immediately before EOCD
  const hasZip64Sentinel =
    diskNo === 0xffff ||
    cdStartDisk === 0xffff ||
    diskEntryCount === 0xffff ||
    totalEntryCount === 0xffff ||
    cdSize === 0xffffffff ||
    cdOffset === 0xffffffff;

  let hasZip64Locator = false;
  if (eocdRelOffset >= ZIP64_LOCATOR_SIZE) {
    const locSig = readU32LE(tailBytes, eocdRelOffset - ZIP64_LOCATOR_SIZE);
    hasZip64Locator = locSig === SIG_ZIP64_LOCATOR || locSig === SIG_ZIP64_EOCD;
  } else if (eocdOffset >= ZIP64_LOCATOR_SIZE) {
    const locBytes = await readSourceSlice(zipSource, eocdOffset - ZIP64_LOCATOR_SIZE, eocdOffset);
    const locSig = readU32LE(locBytes, 0);
    hasZip64Locator = locSig === SIG_ZIP64_LOCATOR || locSig === SIG_ZIP64_EOCD;
  }

  if (hasZip64Sentinel || hasZip64Locator) {
    throw new ZipSecurityError(
      'ZIP64 biçimli arşivler güvenlik ve boyut sınırları nedeniyle desteklenmiyor.',
    );
  }

  if (diskNo !== 0 || cdStartDisk !== 0 || diskEntryCount !== totalEntryCount) {
    throw new ZipSecurityError('Çok parçalı (multi-disk) ZIP arşivleri desteklenmiyor.');
  }

  if (totalEntryCount > maxEntryCount) {
    throw new ZipSecurityError(
      `ZIP arşivi izin verilen dosya sayısı sınırını (${maxEntryCount}) aşıyor (${totalEntryCount} bulundu).`,
    );
  }

  if (cdOffset > eocdOffset || cdSize > eocdOffset - cdOffset) {
    throw new ZipSecurityError(
      'Bozuk veya kesilmiş ZIP arşivi: merkezi dizin sınırları dosya boyutunu aşıyor.',
    );
  }

  if (totalEntryCount > 0 && cdSize < totalEntryCount * CDH_FIXED_SIZE) {
    throw new ZipSecurityError(
      'Bozuk ZIP arşivi: merkezi dizin boyutu belirtilen girdi sayısıyla uyuşmuyor.',
    );
  }

  const entriesByName = new Map<string, ValidatedZipEntry>();
  const normalizedKeys = new Set<string>();
  const entryRanges: Array<{name: string; start: number; end: number}> = [];
  let totalDeclaredUncompressedBytes = 0;

  if (totalEntryCount > 0) {
    const cdBytes = await readSourceSlice(zipSource, cdOffset, cdOffset + cdSize);
    throwIfAborted(signal);

    let pos = 0;
    for (let idx = 0; idx < totalEntryCount; idx += 1) {
      throwIfAborted(signal);
      if (pos + CDH_FIXED_SIZE > cdBytes.byteLength) {
        throw new ZipSecurityError('Bozuk veya kesilmiş ZIP merkezi dizin kaydı.');
      }
      if (readU32LE(cdBytes, pos) !== SIG_CDH) {
        throw new ZipSecurityError('Geçersiz ZIP merkezi dizin imzası tespit edildi.');
      }

      const gpFlags = readU16LE(cdBytes, pos + 8);
      const compressionMethod = readU16LE(cdBytes, pos + 10);
      const crc32 = readU32LE(cdBytes, pos + 16);
      const compressedSize = readU32LE(cdBytes, pos + 20);
      const uncompressedSize = readU32LE(cdBytes, pos + 24);
      const fileNameLen = readU16LE(cdBytes, pos + 28);
      const extraLen = readU16LE(cdBytes, pos + 30);
      const commentLen = readU16LE(cdBytes, pos + 32);
      const diskNumberStart = readU16LE(cdBytes, pos + 34);
      const localHeaderOffset = readU32LE(cdBytes, pos + 42);

      const entryTotalLen = CDH_FIXED_SIZE + fileNameLen + extraLen + commentLen;
      if (pos + entryTotalLen > cdBytes.byteLength) {
        throw new ZipSecurityError('Bozuk veya kesilmiş ZIP merkezi dizin girdisi.');
      }

      if (diskNumberStart !== 0) {
        throw new ZipSecurityError('Çok parçalı (multi-disk) ZIP girdisi desteklenmiyor.');
      }

      if (
        (gpFlags & GPFLAG_ENCRYPTED) !== 0 ||
        (gpFlags & GPFLAG_STRONG_ENCRYPT) !== 0 ||
        (gpFlags & GPFLAG_PATCHED_DATA) !== 0
      ) {
        throw new ZipSecurityError('Şifreli veya desteklenmeyen bayraklı ZIP girdisi reddedildi.');
      }

      if (!allowedMethods.has(compressionMethod)) {
        throw new ZipSecurityError(
          `Desteklenmeyen ZIP sıkıştırma yöntemi tespit edildi (yöntem #${compressionMethod}).`,
        );
      }

      if (
        compressedSize === 0xffffffff ||
        uncompressedSize === 0xffffffff ||
        localHeaderOffset === 0xffffffff
      ) {
        throw new ZipSecurityError(
          'ZIP64 girdi sınırları güvenlik nedeniyle desteklenmiyor.',
        );
      }

      const nameBytes = cdBytes.subarray(pos + CDH_FIXED_SIZE, pos + CDH_FIXED_SIZE + fileNameLen);
      const extraStart = pos + CDH_FIXED_SIZE + fileNameLen;
      const extraBytes = cdBytes.subarray(extraStart, extraStart + extraLen);

      if (extraLen > 0 && extraFieldContainsZip64(extraBytes)) {
        throw new ZipSecurityError(
          'ZIP64 ek alanı içeren arşiv girdileri güvenlik nedeniyle desteklenmiyor.',
        );
      }

      const name = decodeEntryName(nameBytes, gpFlags);
      const isDir = name.endsWith('/');
      if (!isSafeArchiveEntryPath(name, isDir)) {
        throw new ZipSecurityError(`Güvensiz veya geçersiz ZIP arşiv yolu tespit edildi: ${name}`);
      }

      const normalizedKey = (isDir ? name.slice(0, -1) : name).normalize('NFC').toLowerCase();
      if (normalizedKeys.has(normalizedKey)) {
        throw new ZipSecurityError(`ZIP arşivinde yinelenen dosya yolu tespit edildi: ${name}`);
      }
      normalizedKeys.add(normalizedKey);

      if (compressionMethod === 0 && compressedSize !== uncompressedSize) {
        throw new ZipSecurityError(
          `Sıkıştırılmamış (STORE) ZIP girdisi boyutu sıkıştırılmış boyutla uyuşmuyor: ${name}`,
        );
      }

      if (isDir && uncompressedSize !== 0) {
        throw new ZipSecurityError(`Geçersiz ZIP dizin girdisi (sıfır olmayan boyut): ${name}`);
      }

      if (uncompressedSize > maxSingleEntryBytes) {
        throw new ZipSecurityError(
          `ZIP girdisi izin verilen tekil boyut sınırını aşıyor: ${name}`,
        );
      }

      totalDeclaredUncompressedBytes += uncompressedSize;
      if (totalDeclaredUncompressedBytes > maxTotalDecompressedBytes) {
        throw new ZipSecurityError(
          'ZIP arşivinin beyan edilen toplam açılmış boyutu izin verilen sınırı aşıyor.',
        );
      }

      if (
        totalDeclaredUncompressedBytes >= ratioCheckMinBytes &&
        totalSize > 0 &&
        totalDeclaredUncompressedBytes / totalSize > maxCompressionRatio
      ) {
        throw new ZipSecurityError(
          'Güvenlik ihlali: ZIP arşivinde aşırı sıkıştırma oranı (olası zip bomb) tespit edildi.',
        );
      }

      // Validate corresponding Local File Header bounds & consistency
      if (localHeaderOffset + LFH_FIXED_SIZE > cdOffset) {
        throw new ZipSecurityError(
          `Bozuk veya kesilmiş ZIP yerel dosya başlığı (LFH): ${name}`,
        );
      }

      const lfhHeader = await readSourceSlice(
        zipSource,
        localHeaderOffset,
        localHeaderOffset + LFH_FIXED_SIZE,
      );
      if (readU32LE(lfhHeader, 0) !== SIG_LFH) {
        throw new ZipSecurityError(
          `Geçersiz ZIP yerel dosya başlığı imzası: ${name}`,
        );
      }

      const lfhGpFlags = readU16LE(lfhHeader, 6);
      const lfhMethod = readU16LE(lfhHeader, 8);
      const lfhCrc32 = readU32LE(lfhHeader, 14);
      const lfhCompressedSize = readU32LE(lfhHeader, 18);
      const lfhUncompressedSize = readU32LE(lfhHeader, 22);
      const lfhNameLen = readU16LE(lfhHeader, 26);
      const lfhExtraLen = readU16LE(lfhHeader, 28);

      if ((lfhGpFlags & (GPFLAG_ENCRYPTED | GPFLAG_STRONG_ENCRYPT | GPFLAG_PATCHED_DATA)) !== 0) {
        throw new ZipSecurityError(`Şifreli ZIP yerel dosya başlığı reddedildi: ${name}`);
      }
      if (lfhMethod !== compressionMethod) {
        throw new ZipSecurityError(
          `ZIP merkezi dizin ve yerel başlık sıkıştırma yöntemi uyuşmuyor: ${name}`,
        );
      }

      const lfhDataStart = localHeaderOffset + LFH_FIXED_SIZE + lfhNameLen + lfhExtraLen;
      if (
        lfhNameLen !== fileNameLen ||
        lfhDataStart > cdOffset ||
        compressedSize > cdOffset - lfhDataStart
      ) {
        throw new ZipSecurityError(
          `Bozuk veya kesilmiş ZIP girdi verisi (LFH sınır ihlali): ${name}`,
        );
      }

      const lfhNameBytes = await readSourceSlice(
        zipSource,
        localHeaderOffset + LFH_FIXED_SIZE,
        localHeaderOffset + LFH_FIXED_SIZE + lfhNameLen,
      );
      if (!bytesEqual(lfhNameBytes, nameBytes)) {
        throw new ZipSecurityError(
          `ZIP merkezi dizin ve yerel başlık dosya adı uyuşmuyor: ${name}`,
        );
      }

      const hasDataDescriptor = (gpFlags & GPFLAG_DATA_DESCRIPTOR) !== 0;
      if (!hasDataDescriptor) {
        if (
          lfhCrc32 !== crc32 ||
          lfhCompressedSize !== compressedSize ||
          lfhUncompressedSize !== uncompressedSize
        ) {
          throw new ZipSecurityError(
            `ZIP merkezi dizin ve yerel başlık boyut/CRC32 bilgileri uyuşmuyor: ${name}`,
          );
        }
      }

      entryRanges.push({
        name,
        start: localHeaderOffset,
        end: lfhDataStart + compressedSize,
      });

      entriesByName.set(name, {
        name,
        isDir,
        compressionMethod,
        gpFlags,
        hasDataDescriptor,
        expectedCrc32: crc32,
        declaredCompressedSize: compressedSize,
        declaredUncompressedSize: uncompressedSize,
        localHeaderOffset,
      });

      pos += entryTotalLen;
    }

    if (pos !== cdBytes.byteLength) {
      throw new ZipSecurityError(
        'Bozuk ZIP arşivi: merkezi dizin sonunda beklenmeyen veri tespit edildi.',
      );
    }

    // Reject overlapping local entry ranges (prevents shared-payload compression amplification).
    entryRanges.sort((a, b) => a.start - b.start);
    for (let r = 1; r < entryRanges.length; r += 1) {
      const prev = entryRanges[r - 1];
      const curr = entryRanges[r];
      if (prev.end > curr.start) {
        throw new ZipSecurityError(
          `Bozuk veya güvensiz ZIP arşivi: çakışan dosya veri aralıkları tespit edildi (${prev.name} ↔ ${curr.name}).`,
        );
      }
    }
  }

  return {
    compressedBytes: totalSize,
    eocdOffset,
    cdOffset,
    cdSize,
    entryCount: totalEntryCount,
    totalDeclaredUncompressedBytes,
    entriesByName,
  };
}
