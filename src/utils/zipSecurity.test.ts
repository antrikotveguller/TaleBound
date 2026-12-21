// @vitest-environment jsdom
import {IDBFactory} from 'fake-indexeddb';
import JSZip from 'jszip';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {ACTIVE_PROJECT_ID, createDefaultProject} from '../data/genreTemplates';
import {
  closeDatabaseConnectionForTests,
  exportProjectZipBackup,
  getAllAssetMetas,
  importProjectBackup,
  inspectZipBackupForImport,
  isSafeZipAssetPath,
  loadProject,
  saveProject,
  upsertAssetFromFile,
} from '../db/indexedDb';
import {BACKUP_SECURITY_LIMITS} from './backupSecurityConfig';
import {
  computeCrc32,
  createCrc32Hasher,
  isSafeArchiveEntryPath,
  validateZipArchiveStructure,
  ZipSecurityError,
} from './zipSecurity';

const MINIMAL_PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41,
  0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00,
  0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xdd, 0x8d,
  0xb0, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
  0x44, 0xae, 0x42, 0x60, 0x82,
]);

function writeU16LE(view: DataView, offset: number, val: number) {
  view.setUint16(offset, val, true);
}

function writeU32LE(view: DataView, offset: number, val: number) {
  view.setUint32(offset, val >>> 0, true);
}

function concatBytes(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const total = parts.reduce((sum, p) => sum + p.byteLength, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.byteLength;
  }
  return out;
}

/**
 * Builds a minimal, spec-compliant single-file STORED ZIP archive so tests can
 * mutate individual binary header fields (CRC32, compression method, flags, sizes, ZIP64).
 */
function buildRawStoredZip(
  fileName: string,
  payload: Uint8Array,
  overrides?: {
    compressionMethod?: number;
    gpFlags?: number;
    lfhCrc32?: number;
    cdCrc32?: number;
    lfhUncompressedSize?: number;
    cdUncompressedSize?: number;
    cdEntryCount?: number;
    eocdCdOffset?: number;
    appendTrailingBytes?: Uint8Array;
    prependZip64Locator?: boolean;
    lfhFileNameOverride?: string;
    corruptLfhSignature?: boolean;
  },
): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const cdNameBytes = enc.encode(fileName);
  const lfhNameBytes = enc.encode(overrides?.lfhFileNameOverride ?? fileName);
  const realCrc = computeCrc32(payload);
  const method = overrides?.compressionMethod ?? 0;
  const gpFlags = overrides?.gpFlags ?? 0x0800;

  const lfh = new Uint8Array(30 + lfhNameBytes.byteLength);
  const lfhView = new DataView(lfh.buffer);
  writeU32LE(lfhView, 0, overrides?.corruptLfhSignature ? 0x12345678 : 0x04034b50);
  writeU16LE(lfhView, 4, 20);
  writeU16LE(lfhView, 6, gpFlags);
  writeU16LE(lfhView, 8, method);
  writeU32LE(lfhView, 14, overrides?.lfhCrc32 ?? realCrc);
  writeU32LE(lfhView, 18, payload.byteLength);
  writeU32LE(lfhView, 22, overrides?.lfhUncompressedSize ?? payload.byteLength);
  writeU16LE(lfhView, 26, lfhNameBytes.byteLength);
  writeU16LE(lfhView, 28, 0);
  lfh.set(lfhNameBytes, 30);

  const cdOffset = lfh.byteLength + payload.byteLength;
  const cdh = new Uint8Array(46 + cdNameBytes.byteLength);
  const cdView = new DataView(cdh.buffer);
  writeU32LE(cdView, 0, 0x02014b50);
  writeU16LE(cdView, 4, 20);
  writeU16LE(cdView, 6, 20);
  writeU16LE(cdView, 8, gpFlags);
  writeU16LE(cdView, 10, method);
  writeU32LE(cdView, 16, overrides?.cdCrc32 ?? realCrc);
  writeU32LE(cdView, 20, payload.byteLength);
  writeU32LE(cdView, 24, overrides?.cdUncompressedSize ?? payload.byteLength);
  writeU16LE(cdView, 28, cdNameBytes.byteLength);
  writeU16LE(cdView, 30, 0);
  writeU16LE(cdView, 32, 0);
  writeU16LE(cdView, 34, 0);
  writeU32LE(cdView, 42, 0);
  cdh.set(cdNameBytes, 46);

  const parts: Uint8Array[] = [lfh, payload, cdh];
  if (overrides?.prependZip64Locator) {
    const loc = new Uint8Array(20);
    writeU32LE(new DataView(loc.buffer), 0, 0x07064b50);
    parts.push(loc);
  }

  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  writeU32LE(eocdView, 0, 0x06054b50);
  writeU16LE(eocdView, 8, overrides?.cdEntryCount ?? 1);
  writeU16LE(eocdView, 10, overrides?.cdEntryCount ?? 1);
  writeU32LE(eocdView, 12, cdh.byteLength);
  writeU32LE(eocdView, 16, overrides?.eocdCdOffset ?? cdOffset);
  writeU16LE(eocdView, 20, 0);
  parts.push(eocd);

  if (overrides?.appendTrailingBytes) {
    parts.push(overrides.appendTrailingBytes);
  }

  return concatBytes(parts);
}

describe('ZIP binary structure, CRC32, ZIP64/ZIP32, path safety & import integrity', () => {
  beforeEach(() => {
    closeDatabaseConnectionForTests();
    globalThis.indexedDB = new IDBFactory();
  });

  afterEach(() => {
    closeDatabaseConnectionForTests();
  });

  it('computes standard IEEE 802.3 CRC32 accurately across chunk boundaries', () => {
    const payload = new TextEncoder().encode('123456789');
    expect(computeCrc32(payload)).toBe(0xcbf43926);

    const hasher = createCrc32Hasher();
    hasher.update(payload.subarray(0, 4));
    hasher.update(payload.subarray(4));
    expect(hasher.digest()).toBe(0xcbf43926);
  });

  it('rejects corrupt and truncated ZIP archives including trailing garbage and bad LFH signatures', async () => {
    const randomGarbage = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4, 5, 6]);
    await expect(validateZipArchiveStructure(randomGarbage)).rejects.toThrow(ZipSecurityError);
    await expect(inspectZipBackupForImport(randomGarbage)).rejects.toThrow(/EOCD|kesilmiş|bozuk/i);

    const validManifest = new TextEncoder().encode(
      JSON.stringify({
        format: 'talebound-project-backup-zip',
        schemaVersion: 2,
        project: createDefaultProject(),
        assets: [],
      }),
    );
    const validRaw = buildRawStoredZip('project.json', validManifest);
    const info = await validateZipArchiveStructure(validRaw);
    expect(info.entryCount).toBe(1);

    // Truncated archive missing EOCD
    const truncated = validRaw.slice(0, validRaw.byteLength - 10);
    await expect(validateZipArchiveStructure(truncated)).rejects.toThrow(/EOCD|kesilmiş/i);

    // Trailing unparsed bytes appended after EOCD
    const withTrailing = buildRawStoredZip('project.json', validManifest, {
      appendTrailingBytes: new Uint8Array([0xde, 0xad, 0xbe, 0xef]),
    });
    await expect(validateZipArchiveStructure(withTrailing)).rejects.toThrow(/EOCD|bozuk/i);

    // Corrupt LFH signature
    const badLfh = buildRawStoredZip('project.json', validManifest, {
      corruptLfhSignature: true,
    });
    await expect(validateZipArchiveStructure(badLfh)).rejects.toThrow(/LFH|yerel dosya başlığı/i);

    // LFH/CD filename differential (same length to exercise byte-for-byte check)
    const mismatchedNames = buildRawStoredZip('project.json', validManifest, {
      lfhFileNameOverride: 'evilxxx.json',
    });
    await expect(validateZipArchiveStructure(mismatchedNames)).rejects.toThrow(/uyuşmuyor/i);
  });

  it('rejects unsafe paths: traversal, backslashes, absolute, null/control chars, Windows drives, and reserved names', async () => {
    const unsafePaths = [
      '../secret.txt',
      'assets/../../etc/passwd',
      '/etc/passwd',
      'assets\\evil.png',
      'assets/foo\0bar.png',
      'assets/foo\x07bar.png',
      'C:evil.png',
      'assets/stream:hidden.png',
      'assets/CON.png',
      'assets/nul',
      'assets/LPT1.txt',
      'assets/./same.png',
    ];
    for (const p of unsafePaths) {
      expect(isSafeArchiveEntryPath(p, false)).toBe(false);
    }
    expect(isSafeZipAssetPath('assets/valid_bg-1.png')).toBe(true);
    expect(isSafeZipAssetPath('assets/CON.png')).toBe(false);
    expect(isSafeZipAssetPath('assets/../other.png')).toBe(false);

    const rawTraversalZip = buildRawStoredZip(
      'assets/../evil.txt',
      new TextEncoder().encode('boom'),
    );
    await expect(validateZipArchiveStructure(rawTraversalZip)).rejects.toThrow(/Güvensiz|geçersiz/i);

    const rawReservedZip = buildRawStoredZip(
      'assets/CON.png',
      MINIMAL_PNG_BYTES,
    );
    await expect(validateZipArchiveStructure(rawReservedZip)).rejects.toThrow(/Güvensiz|geçersiz/i);
  });

  it('rejects CRC32 mismatch even when CD and LFH agree on the forged CRC', async () => {
    const manifestBytes = new TextEncoder().encode(
      JSON.stringify({
        format: 'talebound-project-backup-zip',
        schemaVersion: 2,
        project: createDefaultProject(),
        assets: [],
      }),
    );
    const badCrc = (computeCrc32(manifestBytes) ^ 0x00ff00ff) >>> 0;
    const tamperedZip = buildRawStoredZip('project.json', manifestBytes, {
      lfhCrc32: badCrc,
      cdCrc32: badCrc,
    });

    await expect(inspectZipBackupForImport(tamperedZip)).rejects.toThrow(/CRC32/i);
  });

  it('rejects declared-vs-actual uncompressed size mismatch', async () => {
    const manifestBytes = new TextEncoder().encode(
      JSON.stringify({
        format: 'talebound-project-backup-zip',
        schemaVersion: 2,
        project: createDefaultProject(),
        assets: [],
      }),
    );
    const wrongSizeZip = buildRawStoredZip('project.json', manifestBytes, {
      lfhUncompressedSize: manifestBytes.byteLength + 100,
      cdUncompressedSize: manifestBytes.byteLength + 100,
    });

    await expect(inspectZipBackupForImport(wrongSizeZip)).rejects.toThrow(
      /boyutu|uyuşmuyor|size mismatch/i,
    );
  });

  it('rejects unsupported compression methods, encrypted entries, and ZIP64 archives', async () => {
    const payload = new TextEncoder().encode('{}');

    // Deflate64 (method 9)
    const deflate64Zip = buildRawStoredZip('project.json', payload, {compressionMethod: 9});
    await expect(validateZipArchiveStructure(deflate64Zip)).rejects.toThrow(/sıkıştırma yöntemi/i);

    // Encrypted entry (GPB flag bit 0)
    const encryptedZip = buildRawStoredZip('project.json', payload, {gpFlags: 0x0001});
    await expect(validateZipArchiveStructure(encryptedZip)).rejects.toThrow(/Şifreli/i);

    // ZIP64 EOCD locator
    const zip64Locator = buildRawStoredZip('project.json', payload, {
      prependZip64Locator: true,
    });
    await expect(validateZipArchiveStructure(zip64Locator)).rejects.toThrow(/ZIP64/i);

    // ZIP64 sentinel in EOCD
    const zip64Sentinel = buildRawStoredZip('project.json', payload, {
      cdEntryCount: 0xffff,
    });
    await expect(validateZipArchiveStructure(zip64Sentinel)).rejects.toThrow(/ZIP64/i);
  });

  it('rejects zip-bomb archives with excessive compression ratios', async () => {
    const zip = new JSZip();
    const project = createDefaultProject();
    zip.file(
      'project.json',
      JSON.stringify({
        format: 'talebound-project-backup-zip',
        schemaVersion: 2,
        project,
        assets: [],
      }),
      {compression: 'DEFLATE'},
    );
    // 2 MB of zeros compresses to ~2 KB (> 100x compression ratio)
    zip.file('assets/bomb.bin', new Uint8Array(2 * 1024 * 1024), {compression: 'DEFLATE'});
    const bombBytes = await zip.generateAsync({type: 'uint8array', compression: 'DEFLATE'});

    await expect(inspectZipBackupForImport(bombBytes)).rejects.toThrow(/sıkıştırma oranı|zip bomb/i);
  });

  it('rejects archives exceeding entry count limits', async () => {
    const zip = new JSZip();
    for (let i = 0; i < 6; i += 1) {
      zip.file(`assets/f_${i}.txt`, 'ok');
    }
    const bytes = await zip.generateAsync({type: 'uint8array'});
    await expect(
      validateZipArchiveStructure(bytes, {maxEntryCount: 5}),
    ).rejects.toThrow(/dosya sayısı sınırını/i);

    // Verify default limit matches BACKUP_SECURITY_LIMITS
    expect(BACKUP_SECURITY_LIMITS.MAX_ZIP_ENTRY_COUNT).toBe(2000);
  });

  it('cancels ZIP inspection and import via AbortSignal while keeping existing IndexedDB data intact', async () => {
    // Seed existing workspace project + asset
    const initialProject = createDefaultProject();
    initialProject.projectId = ACTIVE_PROJECT_ID;
    initialProject.mainMenu.gameTitle = 'Korunan Proje';
    const pngFile = new File([MINIMAL_PNG_BYTES], 'keep.png', {type: 'image/png'});
    const {asset: keepAsset} = await upsertAssetFromFile(pngFile, 'image');
    initialProject.mainMenu.backgroundAssetId = keepAsset.assetId;
    const saved = await saveProject(initialProject);

    // Create a valid backup for a different project
    const backupProject = createDefaultProject();
    backupProject.mainMenu.gameTitle = 'Yeni Yedek';
    const backupZip = await exportProjectZipBackup(backupProject, {includeAssetsFromDb: false});

    // Abort immediately before import
    const controller = new AbortController();
    controller.abort();
    await expect(
      importProjectBackup(backupZip.blob, {signal: controller.signal}),
    ).rejects.toThrow(/iptal/i);

    // Corrupt CRC32 import attempt must also preserve existing DB state
    const badManifest = new TextEncoder().encode(
      JSON.stringify({
        format: 'talebound-project-backup-zip',
        schemaVersion: 2,
        project: backupProject,
        assets: [],
      }),
    );
    const badZip = buildRawStoredZip('project.json', badManifest, {
      lfhCrc32: 0xdeadbeef,
      cdCrc32: 0xdeadbeef,
    });
    await expect(importProjectBackup(new Blob([badZip], {type: 'application/zip'}))).rejects.toThrow(
      /CRC32/i,
    );

    // Verify existing project & asset are 100% preserved
    const afterProject = await loadProject();
    expect(afterProject?.mainMenu.gameTitle).toBe('Korunan Proje');
    expect(afterProject?.revision).toBe(saved.revision);
    const afterAssets = await getAllAssetMetas();
    expect(afterAssets).toHaveLength(1);
    expect(afterAssets[0].assetId).toBe(keepAsset.assetId);
  });

  it('rejects Windows trailing dot/space segments, STORE size mismatches, NFC/file-dir collisions, and overlapping local entry ranges', async () => {
    // 1. Trailing dot / trailing space segments
    expect(isSafeArchiveEntryPath('project.json.', false)).toBe(false);
    expect(isSafeArchiveEntryPath('assets/hero.png ', false)).toBe(false);
    expect(isSafeArchiveEntryPath('folder./file.png', false)).toBe(false);
    expect(isSafeArchiveEntryPath('folder /file.png', false)).toBe(false);
    expect(isSafeArchiveEntryPath('assets/hero.png', false)).toBe(true);

    // 2. STORE (method=0) with compressedSize !== uncompressedSize
    const payload = new TextEncoder().encode('hello');
    const badStoreZip = buildRawStoredZip('project.json', payload, {
      compressionMethod: 0,
      lfhUncompressedSize: 500,
      cdUncompressedSize: 500,
    });
    await expect(validateZipArchiveStructure(badStoreZip)).rejects.toThrow(/STORE/i);

    // 3. Unicode NFC vs NFD duplicate entry path
    const nfcZip = new JSZip();
    const nfcName = 'assets/kafe\u00e9.png';
    const nfdName = 'assets/kafee\u0301.png';
    nfcZip.file(nfcName, MINIMAL_PNG_BYTES);
    nfcZip.file(nfdName, MINIMAL_PNG_BYTES);
    const nfcBytes = await nfcZip.generateAsync({type: 'uint8array'});
    await expect(validateZipArchiveStructure(nfcBytes)).rejects.toThrow(/yinelenen/i);

    // 4. File vs directory collision (`assets` vs `assets/`)
    const collideZip = new JSZip();
    collideZip.file('assets', MINIMAL_PNG_BYTES);
    collideZip.folder('assets');
    const collideBytes = await collideZip.generateAsync({type: 'uint8array'});
    await expect(validateZipArchiveStructure(collideBytes)).rejects.toThrow(/yinelenen/i);

    // 5. Overlapping local file entry ranges (two CD entries pointing at the same LFH)
    const enc = new TextEncoder();
    const nameA = enc.encode('a.txt');
    const nameB = enc.encode('b.txt');
    const sharedPayload = enc.encode('shared');
    const crc = computeCrc32(sharedPayload);
    const lfh = new Uint8Array(30 + nameA.byteLength);
    const lfhView = new DataView(lfh.buffer);
    writeU32LE(lfhView, 0, 0x04034b50);
    writeU16LE(lfhView, 4, 20);
    writeU16LE(lfhView, 6, 0x0800);
    writeU16LE(lfhView, 8, 0);
    writeU32LE(lfhView, 14, crc);
    writeU32LE(lfhView, 18, sharedPayload.byteLength);
    writeU32LE(lfhView, 22, sharedPayload.byteLength);
    writeU16LE(lfhView, 26, nameA.byteLength);
    lfh.set(nameA, 30);

    const makeCdh = (nameBytes: Uint8Array, lfhOffset: number) => {
      const cdh = new Uint8Array(46 + nameBytes.byteLength);
      const v = new DataView(cdh.buffer);
      writeU32LE(v, 0, 0x02014b50);
      writeU16LE(v, 4, 20);
      writeU16LE(v, 6, 20);
      writeU16LE(v, 8, 0x0800);
      writeU16LE(v, 10, 0);
      writeU32LE(v, 16, crc);
      writeU32LE(v, 20, sharedPayload.byteLength);
      writeU32LE(v, 24, sharedPayload.byteLength);
      writeU16LE(v, 28, nameBytes.byteLength);
      writeU32LE(v, 42, lfhOffset);
      cdh.set(nameBytes, 46);
      return cdh;
    };

    // Entry B reuses offset 0 (which belongs to Entry A) — craft a second LFH for B overlapping A's payload
    const lfhBOffset = lfh.byteLength; // starts right inside A's payload range!
    const lfhB = new Uint8Array(30 + nameB.byteLength);
    const lfhBView = new DataView(lfhB.buffer);
    writeU32LE(lfhBView, 0, 0x04034b50);
    writeU16LE(lfhBView, 4, 20);
    writeU16LE(lfhBView, 6, 0x0800);
    writeU16LE(lfhBView, 8, 0);
    writeU32LE(lfhBView, 14, crc);
    writeU32LE(lfhBView, 18, sharedPayload.byteLength);
    writeU32LE(lfhBView, 22, sharedPayload.byteLength);
    writeU16LE(lfhBView, 26, nameB.byteLength);
    lfhB.set(nameB, 30);

    const cdA = makeCdh(nameA, 0);
    const cdB = makeCdh(nameB, lfhBOffset);
    const cdOffset = lfh.byteLength + lfhB.byteLength + sharedPayload.byteLength;
    const cdSize = cdA.byteLength + cdB.byteLength;
    const eocd = new Uint8Array(22);
    const eocdView = new DataView(eocd.buffer);
    writeU32LE(eocdView, 0, 0x06054b50);
    writeU16LE(eocdView, 8, 2);
    writeU16LE(eocdView, 10, 2);
    writeU32LE(eocdView, 12, cdSize);
    writeU32LE(eocdView, 16, cdOffset);

    const overlappingZip = concatBytes([lfh, lfhB, sharedPayload, cdA, cdB, eocd]);
    await expect(validateZipArchiveStructure(overlappingZip)).rejects.toThrow(
      /çakışan dosya veri aralıkları/i,
    );
  });
});
