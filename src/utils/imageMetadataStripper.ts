/**
 * Lossless binary image metadata sanitizer for browser uploads.
 * Strips camera EXIF, GPS location blocks, XMP XML packets, Photoshop/IPTC blocks,
 * JPEG COM comments, and PNG text/time/exif ancillary chunks WITHOUT re-encoding pixels,
 * so pixel-art sharp edges and animated GIF frames stay untouched.
 */

export type MetadataStripStatus = 'stripped' | 'clean' | 'unsupported' | 'failed';

export interface MetadataStripResult {
  bytes: Uint8Array<ArrayBuffer>;
  stripped: boolean;
  status: MetadataStripStatus;
  reason?: string;
}

export interface BlobMetadataStripResult {
  blob: Blob;
  stripped: boolean;
  status: MetadataStripStatus;
  reason?: string;
}

function stripJpegMetadata(bytes: Uint8Array): MetadataStripResult {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'JPEG başlığı (SOI) geçersiz veya kesilmiş; metaveri temizlenemedi.',
    };
  }

  const chunks: Uint8Array[] = [bytes.subarray(0, 2)];
  let pos = 2;
  let stripped = false;
  let reachedImageData = false;

  while (pos < bytes.length) {
    // Skip any 0xFF fill padding bytes before marker
    while (pos < bytes.length && bytes[pos] === 0xff) {
      if (pos + 1 < bytes.length && bytes[pos + 1] === 0xff) {
        pos += 1;
      } else {
        break;
      }
    }
    if (pos + 1 >= bytes.length || bytes[pos] !== 0xff) {
      // Unexpected framing; preserve original intact and report failure honestly
      return {
        bytes: new Uint8Array(bytes),
        stripped: false,
        status: 'failed',
        reason: 'JPEG segment yapısı bozuk veya kesilmiş; orijinal dosya değiştirilmeden korundu.',
      };
    }

    const marker = bytes[pos + 1];

    // Standalone markers without length (TEM=0x01, RST0..7=0xD0..0xD7, EOI=0xD9)
    if (marker === 0xd9) {
      chunks.push(bytes.subarray(pos));
      pos = bytes.length;
      reachedImageData = true;
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x00) {
      chunks.push(bytes.subarray(pos, pos + 2));
      pos += 2;
      continue;
    }

    // Start of Scan (0xDA): everything from SOS through EOI is entropy-coded image stream
    if (marker === 0xda) {
      chunks.push(bytes.subarray(pos));
      pos = bytes.length;
      reachedImageData = true;
      break;
    }

    if (pos + 4 > bytes.length) {
      return {
        bytes: new Uint8Array(bytes),
        stripped: false,
        status: 'failed',
        reason: 'JPEG segment uzunluk başlığı kesilmiş; metaveri temizlenemedi.',
      };
    }
    const segLen = (bytes[pos + 2] << 8) | bytes[pos + 3];
    const nextPos = pos + 2 + segLen;
    if (segLen < 2 || nextPos > bytes.length) {
      return {
        bytes: new Uint8Array(bytes),
        stripped: false,
        status: 'failed',
        reason: 'JPEG segment boyutu dosya sınırını aşıyor; orijinal dosya değiştirilmeden korundu.',
      };
    }

    // Strip:
    // - 0xE1 (APP1): EXIF, GPS IFD, XMP
    // - 0xE3..0xED (APP3..APP13): vendor/IPTC/Photoshop metadata (preserve 0xE0 JFIF, 0xE2 ICC_PROFILE, 0xEE Adobe)
    // - 0xEF (APP15)
    // - 0xFE (COM): arbitrary text comments
    const shouldStrip =
      marker === 0xe1 ||
      (marker >= 0xe3 && marker <= 0xed) ||
      marker === 0xef ||
      marker === 0xfe;

    if (shouldStrip) {
      stripped = true;
    } else {
      chunks.push(bytes.subarray(pos, nextPos));
    }

    pos = nextPos;
  }

  if (!reachedImageData) {
    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'JPEG görüntü akışı (SOS/EOI) bulunamadı; orijinal dosya değiştirilmeden korundu.',
    };
  }

  if (!stripped) {
    return {bytes: new Uint8Array(bytes), stripped: false, status: 'clean'};
  }

  const totalLen = chunks.reduce((sum, part) => sum + part.byteLength, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of chunks) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return {bytes: out, stripped: true, status: 'stripped'};
}

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_STRIP_CHUNKS = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']);

function stripPngMetadata(bytes: Uint8Array): MetadataStripResult {
  if (bytes.length < 33) {
    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'PNG dosyası eksik veya kesilmiş; metaveri temizlenemedi.',
    };
  }
  for (let i = 0; i < 8; i += 1) {
    if (bytes[i] !== PNG_SIG[i]) {
      return {
        bytes: new Uint8Array(bytes),
        stripped: false,
        status: 'failed',
        reason: 'PNG dosya imzası geçersiz; metaveri temizlenemedi.',
      };
    }
  }

  const chunks: Uint8Array[] = [bytes.subarray(0, 8)];
  let pos = 8;
  let stripped = false;
  let sawIhdr = false;
  let sawIend = false;
  let chunkIndex = 0;

  while (pos < bytes.length) {
    if (pos + 12 > bytes.length) {
      return {
        bytes: new Uint8Array(bytes),
        stripped: false,
        status: 'failed',
        reason: 'PNG parça başlığı kesilmiş; orijinal dosya değiştirilmeden korundu.',
      };
    }
    const length =
      ((bytes[pos] << 24) |
        (bytes[pos + 1] << 16) |
        (bytes[pos + 2] << 8) |
        bytes[pos + 3]) >>>
      0;
    const totalChunkBytes = 12 + length;
    if (length > 0x7fffffff || pos + totalChunkBytes > bytes.length) {
      return {
        bytes: new Uint8Array(bytes),
        stripped: false,
        status: 'failed',
        reason: 'PNG parça boyutu bozuk veya kesilmiş; orijinal dosya değiştirilmeden korundu.',
      };
    }

    const type = String.fromCharCode(
      bytes[pos + 4],
      bytes[pos + 5],
      bytes[pos + 6],
      bytes[pos + 7],
    );

    if (chunkIndex === 0) {
      if (type !== 'IHDR' || length !== 13) {
        return {
          bytes: new Uint8Array(bytes),
          stripped: false,
          status: 'failed',
          reason: 'PNG IHDR başlığı eksik veya geçersiz; orijinal dosya değiştirilmeden korundu.',
        };
      }
      sawIhdr = true;
    }

    if (PNG_STRIP_CHUNKS.has(type)) {
      stripped = true;
    } else {
      chunks.push(bytes.subarray(pos, pos + totalChunkBytes));
    }

    pos += totalChunkBytes;
    chunkIndex += 1;
    if (type === 'IEND') {
      sawIend = true;
      break;
    }
  }

  if (!sawIhdr || !sawIend) {
    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'PNG sonlandırma parçası (IEND) eksik; orijinal dosya değiştirilmeden korundu.',
    };
  }

  if (!stripped) {
    return {bytes: new Uint8Array(bytes), stripped: false, status: 'clean'};
  }

  const totalLen = chunks.reduce((sum, part) => sum + part.byteLength, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of chunks) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return {bytes: out, stripped: true, status: 'stripped'};
}

function readFourCc(bytes: Uint8Array, pos: number): string {
  return String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
}

function stripWebpMetadata(bytes: Uint8Array): MetadataStripResult {
  if (
    bytes.length < 20 ||
    readFourCc(bytes, 0) !== 'RIFF' ||
    readFourCc(bytes, 8) !== 'WEBP'
  ) {
    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'WebP (RIFF/WEBP) başlığı geçersiz veya kesilmiş; metaveri temizlenemedi.',
    };
  }

  const declaredRiffSize =
    (bytes[4] | (bytes[5] << 8) | (bytes[6] << 16) | (bytes[7] << 24)) >>> 0;
  if (declaredRiffSize < 4 || 8 + declaredRiffSize > bytes.length) {
    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'WebP RIFF boyutu kesilmiş veya geçersiz; orijinal dosya değiştirilmeden korundu.',
    };
  }

  const containerEnd = 8 + declaredRiffSize;
  const keptChunks: Array<{fourcc: string; chunkBytes: Uint8Array}> = [];
  let pos = 12;
  let stripped = false;

  while (pos < containerEnd) {
    if (pos + 8 > containerEnd) {
      return {
        bytes: new Uint8Array(bytes),
        stripped: false,
        status: 'failed',
        reason: 'WebP parça başlığı kesilmiş; orijinal dosya değiştirilmeden korundu.',
      };
    }
    const fourcc = readFourCc(bytes, pos);
    const chunkSize =
      (bytes[pos + 4] |
        (bytes[pos + 5] << 8) |
        (bytes[pos + 6] << 16) |
        (bytes[pos + 7] << 24)) >>>
      0;
    const paddedSize = chunkSize + (chunkSize & 1);
    const nextPos = pos + 8 + paddedSize;
    if (nextPos > bytes.length || pos + 8 + chunkSize > containerEnd) {
      return {
        bytes: new Uint8Array(bytes),
        stripped: false,
        status: 'failed',
        reason: 'WebP parça boyutu bozuk veya kesilmiş; orijinal dosya değiştirilmeden korundu.',
      };
    }

    if (fourcc === 'EXIF' || fourcc === 'XMP ') {
      stripped = true;
    } else {
      const copy = new Uint8Array(bytes.subarray(pos, nextPos));
      keptChunks.push({fourcc, chunkBytes: copy});
    }
    pos = nextPos;
  }

  if (!stripped) {
    return {bytes: new Uint8Array(bytes), stripped: false, status: 'clean'};
  }

  // Clear EXIF (bit 3 = 0x08) and XMP (bit 2 = 0x04) feature flags in VP8X if present
  for (const item of keptChunks) {
    if (item.fourcc === 'VP8X' && item.chunkBytes.length >= 12) {
      item.chunkBytes[8] &= ~(0x08 | 0x04);
    }
  }

  const payloadBytes = keptChunks.reduce((sum, item) => sum + item.chunkBytes.byteLength, 0);
  const riffSize = 4 + payloadBytes;
  const out = new Uint8Array(8 + riffSize);
  out.set(bytes.subarray(0, 4), 0); // 'RIFF'
  out[4] = riffSize & 0xff;
  out[5] = (riffSize >>> 8) & 0xff;
  out[6] = (riffSize >>> 16) & 0xff;
  out[7] = (riffSize >>> 24) & 0xff;
  out.set(bytes.subarray(8, 12), 8); // 'WEBP'

  let offset = 12;
  for (const item of keptChunks) {
    out.set(item.chunkBytes, offset);
    offset += item.chunkBytes.byteLength;
  }

  return {bytes: out, stripped: true, status: 'stripped'};
}

function bytesMatchAscii(bytes: Uint8Array, pos: number, expected: string): boolean {
  if (pos + expected.length > bytes.length) return false;
  for (let i = 0; i < expected.length; i += 1) {
    if (bytes[pos + i] !== expected.charCodeAt(i)) return false;
  }
  return true;
}

function skipGifSubBlocks(bytes: Uint8Array, startPos: number): number {
  let cur = startPos;
  while (cur < bytes.length) {
    const subLen = bytes[cur];
    cur += 1;
    if (subLen === 0) {
      return cur;
    }
    if (cur + subLen > bytes.length) {
      return -1;
    }
    cur += subLen;
  }
  return -1;
}

function stripGifMetadata(bytes: Uint8Array): MetadataStripResult {
  if (
    bytes.length < 14 ||
    (!bytesMatchAscii(bytes, 0, 'GIF89a') && !bytesMatchAscii(bytes, 0, 'GIF87a'))
  ) {
    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'GIF başlığı geçersiz veya kesilmiş; metaveri temizlenemedi.',
    };
  }

  const lsdPacked = bytes[10];
  const hasGct = (lsdPacked & 0x80) !== 0;
  const gctSize = hasGct ? 3 * (1 << ((lsdPacked & 0x07) + 1)) : 0;
  let pos = 13 + gctSize;
  if (pos > bytes.length) {
    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'GIF renk tablosu kesilmiş; orijinal dosya değiştirilmeden korundu.',
    };
  }

  const chunks: Uint8Array[] = [bytes.subarray(0, pos)];
  let stripped = false;
  let sawTrailer = false;

  while (pos < bytes.length) {
    const blockId = bytes[pos];

    if (blockId === 0x3b) {
      chunks.push(bytes.subarray(pos, pos + 1));
      pos += 1;
      sawTrailer = true;
      break;
    }

    if (blockId === 0x2c) {
      // Image Descriptor (10 bytes: 0x2C + 9B descriptor)
      if (pos + 10 > bytes.length) {
        return {
          bytes: new Uint8Array(bytes),
          stripped: false,
          status: 'failed',
          reason: 'GIF görüntü tanımlayıcısı kesilmiş; orijinal dosya değiştirilmeden korundu.',
        };
      }
      const imgPacked = bytes[pos + 9];
      const hasLct = (imgPacked & 0x80) !== 0;
      const lctSize = hasLct ? 3 * (1 << ((imgPacked & 0x07) + 1)) : 0;
      const lzwCodePos = pos + 10 + lctSize;
      if (lzwCodePos + 1 > bytes.length) {
        return {
          bytes: new Uint8Array(bytes),
          stripped: false,
          status: 'failed',
          reason: 'GIF kare piksel verisi kesilmiş; orijinal dosya değiştirilmeden korundu.',
        };
      }
      const nextPos = skipGifSubBlocks(bytes, lzwCodePos + 1);
      if (nextPos < 0) {
        return {
          bytes: new Uint8Array(bytes),
          stripped: false,
          status: 'failed',
          reason: 'GIF görüntü alt blokları bozuk veya kesilmiş; orijinal dosya değiştirilmeden korundu.',
        };
      }
      chunks.push(bytes.subarray(pos, nextPos));
      pos = nextPos;
      continue;
    }

    if (blockId === 0x21) {
      if (pos + 2 >= bytes.length) {
        return {
          bytes: new Uint8Array(bytes),
          stripped: false,
          status: 'failed',
          reason: 'GIF uzantı başlığı kesilmiş; orijinal dosya değiştirilmeden korundu.',
        };
      }
      const label = bytes[pos + 1];
      const nextPos = skipGifSubBlocks(bytes, pos + 2);
      if (nextPos < 0) {
        return {
          bytes: new Uint8Array(bytes),
          stripped: false,
          status: 'failed',
          reason: 'GIF uzantı blokları bozuk veya kesilmiş; orijinal dosya değiştirilmeden korundu.',
        };
      }

      const isCommentExt = label === 0xfe;
      const isXmpAppExt =
        label === 0xff &&
        bytes[pos + 2] === 11 &&
        pos + 14 <= nextPos &&
        bytesMatchAscii(bytes, pos + 3, 'XMP Data');

      if (isCommentExt || isXmpAppExt) {
        stripped = true;
      } else {
        chunks.push(bytes.subarray(pos, nextPos));
      }
      pos = nextPos;
      continue;
    }

    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'GIF blok yapısı tanınamadı; orijinal dosya değiştirilmeden korundu.',
    };
  }

  if (!sawTrailer) {
    return {
      bytes: new Uint8Array(bytes),
      stripped: false,
      status: 'failed',
      reason: 'GIF sonlandırma baytı (;) bulunamadı; orijinal dosya değiştirilmeden korundu.',
    };
  }

  if (!stripped) {
    return {bytes: new Uint8Array(bytes), stripped: false, status: 'clean'};
  }

  const totalLen = chunks.reduce((sum, part) => sum + part.byteLength, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of chunks) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return {bytes: out, stripped: true, status: 'stripped'};
}

export async function stripImageMetadataFromBlob(
  blob: Blob,
  mimeType: string,
): Promise<BlobMetadataStripResult> {
  const normalizedMime = mimeType.split(';')[0].trim().toLowerCase();

  if (normalizedMime === 'image/avif') {
    return {
      blob,
      stripped: false,
      status: 'unsupported',
      reason:
        'AVIF biçiminde kayıpsız metaveri temizleme desteklenmiyor; orijinal dosya değiştirilmeden saklandı.',
    };
  }

  if (
    normalizedMime !== 'image/jpeg' &&
    normalizedMime !== 'image/png' &&
    normalizedMime !== 'image/webp' &&
    normalizedMime !== 'image/gif'
  ) {
    return {
      blob,
      stripped: false,
      status: 'unsupported',
      reason: `Bu görsel biçimi (${normalizedMime || 'bilinmiyor'}) için kayıpsız metaveri temizleme desteklenmiyor.`,
    };
  }

  if (typeof blob.arrayBuffer !== 'function') {
    return {
      blob,
      stripped: false,
      status: 'failed',
      reason: 'Dosya baytları okunamadığı için metaveri temizlenemedi.',
    };
  }

  try {
    const raw = new Uint8Array(await blob.arrayBuffer());
    const result =
      normalizedMime === 'image/jpeg'
        ? stripJpegMetadata(raw)
        : normalizedMime === 'image/png'
          ? stripPngMetadata(raw)
          : normalizedMime === 'image/webp'
            ? stripWebpMetadata(raw)
            : stripGifMetadata(raw);

    if (!result.stripped) {
      return {
        blob,
        stripped: false,
        status: result.status,
        reason: result.reason,
      };
    }

    return {
      blob: new Blob([result.bytes], {type: normalizedMime}),
      stripped: true,
      status: 'stripped',
    };
  } catch {
    return {
      blob,
      stripped: false,
      status: 'failed',
      reason: 'Metaveri temizleme sırasında beklenmeyen bir okuma hatası oluştu.',
    };
  }
}
