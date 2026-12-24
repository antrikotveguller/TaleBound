// @vitest-environment jsdom
import {IDBFactory} from 'fake-indexeddb';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {closeDatabaseConnectionForTests, upsertAssetFromFile} from '../db/indexedDb';
import {inspectMediaMagicSignature, verifyMediaMagicBytes} from './backupSecurityConfig';
import {stripImageMetadataFromBlob} from './imageMetadataStripper';
import {processImageBeforeStore} from './mediaProcessor';

function makeChunkPng(chunkType: string, payloadBytes: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + payloadBytes.length);
  const len = payloadBytes.length >>> 0;
  out[0] = (len >>> 24) & 0xff;
  out[1] = (len >>> 16) & 0xff;
  out[2] = (len >>> 8) & 0xff;
  out[3] = len & 0xff;
  for (let i = 0; i < 4; i += 1) {
    out[4 + i] = chunkType.charCodeAt(i);
  }
  out.set(payloadBytes, 8);
  // Zeroed CRC (sufficient for container parser tests)
  return out;
}

describe('media magic-byte rejection & lossless EXIF/GPS/XMP stripping', () => {
  beforeEach(() => {
    closeDatabaseConnectionForTests();
    globalThis.indexedDB = new IDBFactory();
  });

  afterEach(() => {
    closeDatabaseConnectionForTests();
  });

  it('rejects SVG, XML, and HTML files both by MIME/extension and disguised binary bytes', async () => {
    const svgBytes = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    const htmlBytes = new TextEncoder().encode('<!DOCTYPE html><html><script>alert(1)</script></html>');

    expect(inspectMediaMagicSignature(svgBytes)).toBe('unsafe-markup');
    expect(inspectMediaMagicSignature(htmlBytes)).toBe('unsafe-markup');
    expect(() => verifyMediaMagicBytes(svgBytes, 'image/png', 'image', 'fake.png')).toThrow(
      /XML\/SVG\/HTML/i,
    );

    const svgFile = new File([svgBytes], 'icon.svg', {type: 'image/svg+xml'});
    await expect(
      processImageBeforeStore(svgFile, {
        safeOptimize: true,
        maxDimensionPx: 1920,
        isPixelArt: false,
      }),
    ).rejects.toThrow(/SVG/i);

    const disguisedPng = new File([svgBytes], 'avatar.png', {type: 'image/png'});
    await expect(upsertAssetFromFile(disguisedPng, 'image')).rejects.toThrow(/XML\/SVG\/HTML/i);

    const emptyFile = new File([], 'empty.png', {type: 'image/png'});
    await expect(upsertAssetFromFile(emptyFile, 'image')).rejects.toThrow(/Boş/i);
  });

  it('losslessly strips JPEG APP1 (EXIF/GPS/XMP) and COM segments while keeping valid JFIF + SOS/EOI', async () => {
    const enc = new TextEncoder();
    const app0Jfif = new Uint8Array([0xff, 0xe0, 0x00, 0x07, 0x4a, 0x46, 0x49, 0x46, 0x00]);
    const exifPayload = enc.encode('Exif\0\0GPSLat=41.0082_SecretHome');
    const app1Exif = new Uint8Array(4 + exifPayload.length);
    app1Exif.set([0xff, 0xe1, ((exifPayload.length + 2) >> 8) & 0xff, (exifPayload.length + 2) & 0xff]);
    app1Exif.set(exifPayload, 4);

    const comPayload = enc.encode('CameraOwnerSecretComment');
    const comSeg = new Uint8Array(4 + comPayload.length);
    comSeg.set([0xff, 0xfe, ((comPayload.length + 2) >> 8) & 0xff, (comPayload.length + 2) & 0xff]);
    comSeg.set(comPayload, 4);

    const sosToEoi = new Uint8Array([0xff, 0xda, 0x00, 0x08, 0x01, 0x02, 0x03, 0x04, 0xff, 0xd9]);

    const rawJpeg = new Uint8Array(2 + app0Jfif.length + app1Exif.length + comSeg.length + sosToEoi.length);
    let offset = 0;
    rawJpeg.set([0xff, 0xd8], offset);
    offset += 2;
    rawJpeg.set(app0Jfif, offset);
    offset += app0Jfif.length;
    rawJpeg.set(app1Exif, offset);
    offset += app1Exif.length;
    rawJpeg.set(comSeg, offset);
    offset += comSeg.length;
    rawJpeg.set(sosToEoi, offset);

    const result = await stripImageMetadataFromBlob(
      new Blob([rawJpeg], {type: 'image/jpeg'}),
      'image/jpeg',
    );
    expect(result.stripped).toBe(true);
    expect(result.status).toBe('stripped');

    const outBytes = new Uint8Array(await result.blob.arrayBuffer());
    const ascii = new TextDecoder('latin1').decode(outBytes);
    expect(ascii).not.toContain('GPSLat=41.0082');
    expect(ascii).not.toContain('CameraOwnerSecretComment');
    expect(ascii).toContain('JFIF');
    expect(inspectMediaMagicSignature(outBytes)).toBe('image/jpeg');

    // Clean JPEG reports status='clean' (not failed)
    const cleanResult = await stripImageMetadataFromBlob(result.blob, 'image/jpeg');
    expect(cleanResult.stripped).toBe(false);
    expect(cleanResult.status).toBe('clean');

    // Truncated JPEG without SOS/EOI reports status='failed' honestly
    const truncatedJpeg = rawJpeg.slice(0, 12);
    const failedResult = await stripImageMetadataFromBlob(
      new Blob([truncatedJpeg], {type: 'image/jpeg'}),
      'image/jpeg',
    );
    expect(failedResult.stripped).toBe(false);
    expect(failedResult.status).toBe('failed');
    expect(failedResult.reason).toBeTruthy();
  });

  it('losslessly strips PNG eXIf, tEXt, and iTXt chunks while preserving IHDR, IDAT, and IEND', async () => {
    const pngSig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdr = makeChunkPng('IHDR', new Uint8Array([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]));
    const exif = makeChunkPng('eXIf', new TextEncoder().encode('GPSPrivateCoords'));
    const textChunk = makeChunkPng('tEXt', new TextEncoder().encode('Author\0SecretRealName'));
    const idat = makeChunkPng('IDAT', new Uint8Array([0x78, 0x9c, 0x03, 0x00, 0x00, 0x00, 0x00, 0x01]));
    const iend = makeChunkPng('IEND', new Uint8Array(0));

    const rawPng = new Uint8Array(
      pngSig.length + ihdr.length + exif.length + textChunk.length + idat.length + iend.length,
    );
    let pos = 0;
    for (const part of [pngSig, ihdr, exif, textChunk, idat, iend]) {
      rawPng.set(part, pos);
      pos += part.length;
    }

    const result = await stripImageMetadataFromBlob(
      new Blob([rawPng], {type: 'image/png'}),
      'image/png',
    );
    expect(result.stripped).toBe(true);
    expect(result.status).toBe('stripped');
    const outBytes = new Uint8Array(await result.blob.arrayBuffer());
    const ascii = new TextDecoder('latin1').decode(outBytes);
    expect(ascii).not.toContain('GPSPrivateCoords');
    expect(ascii).not.toContain('SecretRealName');
    expect(ascii).toContain('IHDR');
    expect(ascii).toContain('IDAT');
    expect(ascii).toContain('IEND');
    expect(inspectMediaMagicSignature(outBytes)).toBe('image/png');

    // Clean PNG reports status='clean'
    const cleanPng = await stripImageMetadataFromBlob(result.blob, 'image/png');
    expect(cleanPng.stripped).toBe(false);
    expect(cleanPng.status).toBe('clean');

    // Truncated PNG missing IEND reports status='failed'
    const truncatedPng = rawPng.slice(0, rawPng.length - iend.length);
    const failedPng = await stripImageMetadataFromBlob(
      new Blob([truncatedPng], {type: 'image/png'}),
      'image/png',
    );
    expect(failedPng.stripped).toBe(false);
    expect(failedPng.status).toBe('failed');
    expect(failedPng.reason).toBeTruthy();
  });

  it('losslessly strips WebP EXIF and XMP chunks and clears VP8X EXIF/XMP flags', async () => {
    const enc = new TextEncoder();
    // VP8X (10 bytes payload -> padded 10) with EXIF (0x08) + XMP (0x04) + Alpha (0x10)
    const vp8xPayload = new Uint8Array([0x1c, 0, 0, 0, 1, 0, 0, 1, 0, 0]);
    const vp8xChunk = new Uint8Array(8 + vp8xPayload.length);
    vp8xChunk.set(enc.encode('VP8X'), 0);
    vp8xChunk[4] = vp8xPayload.length;
    vp8xChunk.set(vp8xPayload, 8);

    const vp8Payload = new Uint8Array([0xaa, 0xbb, 0xcc, 0xdd]);
    const vp8Chunk = new Uint8Array(8 + vp8Payload.length);
    vp8Chunk.set(enc.encode('VP8 '), 0);
    vp8Chunk[4] = vp8Payload.length;
    vp8Chunk.set(vp8Payload, 8);

    const exifPayload = enc.encode('SecretExifLocation');
    const exifChunk = new Uint8Array(8 + exifPayload.length);
    exifChunk.set(enc.encode('EXIF'), 0);
    exifChunk[4] = exifPayload.length;
    exifChunk.set(exifPayload, 8);

    const riffPayloadSize = 4 + vp8xChunk.length + vp8Chunk.length + exifChunk.length;
    const rawWebp = new Uint8Array(8 + riffPayloadSize);
    rawWebp.set(enc.encode('RIFF'), 0);
    rawWebp[4] = riffPayloadSize & 0xff;
    rawWebp[5] = (riffPayloadSize >>> 8) & 0xff;
    rawWebp[6] = (riffPayloadSize >>> 16) & 0xff;
    rawWebp[7] = (riffPayloadSize >>> 24) & 0xff;
    rawWebp.set(enc.encode('WEBP'), 8);
    let pos = 12;
    for (const part of [vp8xChunk, vp8Chunk, exifChunk]) {
      rawWebp.set(part, pos);
      pos += part.length;
    }

    const result = await stripImageMetadataFromBlob(
      new Blob([rawWebp], {type: 'image/webp'}),
      'image/webp',
    );
    expect(result.stripped).toBe(true);
    expect(result.status).toBe('stripped');
    const outBytes = new Uint8Array(await result.blob.arrayBuffer());
    const ascii = new TextDecoder('latin1').decode(outBytes);
    expect(ascii).not.toContain('SecretExifLocation');
    // VP8X alpha bit (0x10) preserved while EXIF (0x08) & XMP (0x04) bits cleared
    expect(outBytes[20]).toBe(0x10);
    expect(inspectMediaMagicSignature(outBytes)).toBe('image/webp');
  });

  it('losslessly strips GIF Comment and XMP extensions while preserving NETSCAPE2.0 animation loop', async () => {
    const enc = new TextEncoder();
    const header = enc.encode('GIF89a');
    // 1x1 logical screen descriptor, no GCT
    const lsd = new Uint8Array([0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00]);
    // NETSCAPE2.0 looping application extension (must stay intact)
    const netscapePayload = enc.encode('NETSCAPE2.0');
    const netscapeExt = new Uint8Array([
      0x21, 0xff, 0x0b, ...netscapePayload, 0x03, 0x01, 0x00, 0x00, 0x00,
    ]);
    // Comment extension (must be stripped)
    const secretComment = enc.encode('SecretGPSComment');
    const commentExt = new Uint8Array([0x21, 0xfe, secretComment.length, ...secretComment, 0x00]);
    // XMP Data application extension (must be stripped)
    const xmpHeader = enc.encode('XMP DataXMP');
    const secretXmp = enc.encode('<xmp>SecretXmp</xmp>');
    const xmpExt = new Uint8Array([
      0x21, 0xff, 0x0b, ...xmpHeader, secretXmp.length, ...secretXmp, 0x00,
    ]);
    // Image descriptor (1x1, no LCT) + minimal LZW stream
    const imageBlock = new Uint8Array([
      0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02, 0x44, 0x01, 0x00,
    ]);
    const trailer = new Uint8Array([0x3b]);

    const parts = [header, lsd, netscapeExt, commentExt, xmpExt, imageBlock, trailer];
    const totalLen = parts.reduce((sum, p) => sum + p.length, 0);
    const rawGif = new Uint8Array(totalLen);
    let pos = 0;
    for (const part of parts) {
      rawGif.set(part, pos);
      pos += part.length;
    }

    const res = await stripImageMetadataFromBlob(
      new Blob([rawGif], {type: 'image/gif'}),
      'image/gif',
    );
    expect(res.stripped).toBe(true);
    expect(res.status).toBe('stripped');

    const outBytes = new Uint8Array(await res.blob.arrayBuffer());
    const ascii = new TextDecoder('latin1').decode(outBytes);
    expect(ascii).toContain('GIF89a');
    expect(ascii).toContain('NETSCAPE2.0');
    expect(ascii).not.toContain('SecretGPSComment');
    expect(ascii).not.toContain('SecretXmp');
    expect(inspectMediaMagicSignature(outBytes)).toBe('image/gif');

    // Re-stripping clean GIF reports status='clean'
    const cleanRes = await stripImageMetadataFromBlob(res.blob, 'image/gif');
    expect(cleanRes.stripped).toBe(false);
    expect(cleanRes.status).toBe('clean');

    // Truncated GIF reports status='failed'
    const failedRes = await stripImageMetadataFromBlob(
      new Blob([rawGif.slice(0, rawGif.length - 5)], {type: 'image/gif'}),
      'image/gif',
    );
    expect(failedRes.stripped).toBe(false);
    expect(failedRes.status).toBe('failed');
  });

  it('reports AVIF honestly as unsupported (never falsely marked stripped) and surfaces advisory', async () => {
    const avifBytes = new Uint8Array([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70,
      0x61, 0x76, 0x69, 0x66, 0x00, 0x00, 0x00, 0x00,
      0x61, 0x76, 0x69, 0x66, 0x6d, 0x69, 0x66, 0x31,
    ]);
    const avifRes = await stripImageMetadataFromBlob(
      new Blob([avifBytes], {type: 'image/avif'}),
      'image/avif',
    );
    expect(avifRes.stripped).toBe(false);
    expect(avifRes.status).toBe('unsupported');
    expect(avifRes.reason).toMatch(/AVIF/i);

    const avifFile = new File([avifBytes], 'frame.avif', {type: 'image/avif'});
    const processed = await processImageBeforeStore(avifFile, {
      safeOptimize: false,
      maxDimensionPx: 1920,
      isPixelArt: false,
    });
    expect(processed.metadataStatus).toBe('unsupported');
    expect(processed.advisory).toEqual(
      expect.objectContaining({code: 'metadata-not-stripped', mimeType: 'image/avif'}),
    );
  });

  it('rejects MIME spoofing across mismatched image/audio signatures', () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(() => verifyMediaMagicBytes(pngHeader, 'image/jpeg', 'image', 'fake.jpg')).toThrow(
      /uyuşmuyor/i,
    );
    expect(() => verifyMediaMagicBytes(pngHeader, 'audio/mpeg', 'audio', 'fake.mp3')).toThrow(
      /uyuşmuyor/i,
    );
    const junkBytes = new Uint8Array([0xde, 0xad, 0xbe, 0xef, 0x01, 0x02]);
    expect(() => verifyMediaMagicBytes(junkBytes, 'image/webp', 'image', 'junk.webp')).toThrow(
      /imzası/i,
    );
  });

  it('cancels image processing via AbortSignal and revokes Object URL immediately', async () => {
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    const revokedUrls: string[] = [];
    URL.createObjectURL = () => 'blob:mock-cancel-url';
    URL.revokeObjectURL = (url: string) => {
      revokedUrls.push(url);
    };

    try {
      const controller = new AbortController();
      const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const pngFile = new File([pngBytes], 'big.png', {type: 'image/png'});
      const promise = processImageBeforeStore(pngFile, {
        safeOptimize: true,
        maxDimensionPx: 1920,
        isPixelArt: false,
        signal: controller.signal,
      });
      controller.abort();
      await expect(promise).rejects.toMatchObject({name: 'AbortError'});
      expect(revokedUrls).toContain('blob:mock-cancel-url');
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
  });
});
