// @vitest-environment jsdom
import {
  IDBCursor as FakeIDBCursor,
  IDBDatabase as FakeIDBDatabase,
  IDBFactory,
  IDBObjectStore as FakeIDBObjectStore,
} from 'fake-indexeddb';
import JSZip from 'jszip';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createDefaultCharacter, createDefaultProject} from '../data/genreTemplates';
import {BACKUP_SECURITY_LIMITS} from '../utils/backupSecurityConfig';
import {MEDIA_LIMITS} from '../utils/mediaProcessor';
import {
  classifyIndexedDbError,
  closeDatabaseConnectionForTests,
  dataUrlToBlob,
  getAllAssets,
  IDB_SCHEMA_VERSION,
  importProjectBackup,
  IndexedDbStorageError,
  inspectBackupFileForImport,
  inspectProjectBackupForImport,
  inspectZipBackupForImport,
  isQuotaExceededError,
  isRevisionConflictError,
  isSafeZipAssetPath,
  loadProject,
  loadProjectWithAssetMetas,
  MAX_IMPORT_ASSET_BYTES,
  MAX_IMPORT_ASSETS_COUNT,
  resetWorkspaceStorage,
  RevisionConflictError,
  saveProject,
} from './indexedDb';
import type {
  ProjectBackupBundle,
  ProjectZipBackupManifest,
  SerializedAsset,
} from '../types/project';

// 1x1 transparent PNG bytes encoded as base64
const VALID_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const VALID_PNG_DATA_URL = `data:image/png;base64,${VALID_PNG_BASE64}`;
// Valid ID3v2 header bytes for MP3
const VALID_AUDIO_BASE64 = 'SUQzAwAAAAAA';
const VALID_AUDIO_DATA_URL = `data:audio/mpeg;base64,${VALID_AUDIO_BASE64}`;
// Valid JPEG SOI + APP0 prefix bytes
const VALID_JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const VALID_JPEG_DATA_URL = `data:image/jpeg;base64,${btoa(String.fromCharCode(...VALID_JPEG_BYTES))}`;

function makeAsset(overrides: Partial<SerializedAsset> = {}): SerializedAsset {
  return {
    assetId: 'asset_1',
    contentHash: 'hash_1',
    kind: 'image',
    fileName: 'bg.png',
    mimeType: 'image/png',
    size: 68,
    createdAt: 1700000000000,
    dataUrl: VALID_PNG_DATA_URL,
    ...overrides,
  };
}

function pngBytes(): Uint8Array<ArrayBuffer> {
  const bin = atob(VALID_PNG_BASE64);
  const bytes = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function audioBytes(): Uint8Array<ArrayBuffer> {
  const bin = atob(VALID_AUDIO_BASE64);
  const bytes = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

describe('indexedDb data integrity, multi-tab revisions, and backup security', () => {
  const originalLocksDescriptor = Object.getOwnPropertyDescriptor(navigator, 'locks');

  beforeEach(() => {
    closeDatabaseConnectionForTests();
    globalThis.indexedDB = new IDBFactory();
    window.localStorage.clear();
  });

  afterEach(() => {
    closeDatabaseConnectionForTests();
    vi.restoreAllMocks();
    window.localStorage.clear();
    if (originalLocksDescriptor) {
      Object.defineProperty(navigator, 'locks', originalLocksDescriptor);
    } else {
      Object.defineProperty(navigator, 'locks', {
        value: undefined,
        configurable: true,
      });
    }
  });

  describe('dataUrlToBlob & magic-bytes verification', () => {
    it('converts valid PNG and MP3 base64 data URLs to Blobs with accurate MIME and size', async () => {
      const pngBlob = await dataUrlToBlob(VALID_PNG_DATA_URL, 'image/png', 'image');
      expect(pngBlob.type).toBe('image/png');
      expect(pngBlob.size).toBe(pngBytes().length);

      const audioBlob = await dataUrlToBlob(VALID_AUDIO_DATA_URL, 'audio/mpeg', 'audio');
      expect(audioBlob.type).toBe('audio/mpeg');
      expect(audioBlob.size).toBe(9);
    });

    it('rejects https://, http://, javascript:, and non-data URLs without calling fetch', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
        throw new Error('fetch should never be invoked');
      });

      const badUrls = [
        'https://example.com/evil.png',
        'http://127.0.0.1:8080/secret.png',
        'javascript:alert(1)',
        'blob:https://example.com/1234',
        'data:image/png,raw-not-base64',
        'not-a-url',
      ];

      for (const bad of badUrls) {
        await expect(dataUrlToBlob(bad, '', 'image')).rejects.toThrow();
      }
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('rejects image/svg+xml and HTML/SVG markup disguised inside image/png', async () => {
      const svgBase64 = btoa('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
      const svgDataUrl = `data:image/svg+xml;base64,${svgBase64}`;
      const disguisedPngDataUrl = `data:image/png;base64,${svgBase64}`;

      await expect(dataUrlToBlob(svgDataUrl, 'image/svg+xml', 'image')).rejects.toThrow();
      await expect(dataUrlToBlob(svgDataUrl)).rejects.toThrow();
      await expect(dataUrlToBlob(disguisedPngDataUrl, 'image/png', 'image')).rejects.toThrow();
    });

    it('rejects MIME mismatches against expected kind or actual binary content', async () => {
      await expect(dataUrlToBlob(VALID_PNG_DATA_URL, 'image/png', 'audio')).rejects.toThrow();
      await expect(dataUrlToBlob(VALID_AUDIO_DATA_URL, 'audio/mpeg', 'image')).rejects.toThrow();

      // JPEG bytes disguised as image/png
      const spoofedPng = `data:image/png;base64,${btoa(String.fromCharCode(...VALID_JPEG_BYTES))}`;
      await expect(dataUrlToBlob(spoofedPng, 'image/png', 'image')).rejects.toThrow();
    });

    it('rejects payloads exceeding MAX_IMPORT_ASSET_BYTES', async () => {
      const overLimitBase64Len = Math.ceil(((MAX_IMPORT_ASSET_BYTES + 16) * 4) / 3);
      const paddedLen = overLimitBase64Len + ((4 - (overLimitBase64Len % 4)) % 4);
      const oversizedDataUrl = `data:image/png;base64,${'A'.repeat(paddedLen)}`;

      await expect(dataUrlToBlob(oversizedDataUrl, 'image/png', 'image')).rejects.toThrow();
    });
  });

  describe('Multi-tab revision control & write locking (fake-indexeddb)', () => {
    it('enforces monotonic revisions and rejects stale-revision writes without overwriting newer edits', async () => {
      const initial = createDefaultProject('tr');
      initial.mainMenu.gameTitle = 'İlk Başlık';
      const savedRev1 = await saveProject(initial);
      expect(savedRev1.revision).toBe(1);

      // Tab 1 and Tab 2 both read revision 1
      const tab1Copy = await loadProject();
      const tab2Copy = await loadProject();
      expect(tab1Copy?.revision).toBe(1);
      expect(tab2Copy?.revision).toBe(1);

      // Tab 1 saves first -> revision advances to 2
      tab1Copy!.mainMenu.gameTitle = 'Sekme 1 Güncel';
      const savedRev2 = await saveProject(tab1Copy!, {expectedRevision: tab1Copy!.revision});
      expect(savedRev2.revision).toBe(2);

      // Tab 2 attempts stale write expecting revision 1 -> must fail with RevisionConflictError
      tab2Copy!.mainMenu.gameTitle = 'Sekme 2 Eski';
      let caughtError: unknown = null;
      try {
        await saveProject(tab2Copy!, {expectedRevision: tab2Copy!.revision});
      } catch (err) {
        caughtError = err;
      }

      expect(isRevisionConflictError(caughtError)).toBe(true);
      expect(caughtError).toBeInstanceOf(RevisionConflictError);

      // Stored DB project must still reflect Tab 1's newer title & revision 2
      const currentDb = await loadProject();
      expect(currentDb?.mainMenu.gameTitle).toBe('Sekme 1 Güncel');
      expect(currentDb?.revision).toBe(2);
    });

    it('serializes concurrent saves from two tabs even without Web Locks API and prevents silent overwrite', async () => {
      Object.defineProperty(navigator, 'locks', {
        value: undefined,
        configurable: true,
      });

      const base = await saveProject(createDefaultProject('en'));
      expect(base.revision).toBe(1);

      const p1 = {...base, mainMenu: {...base.mainMenu, gameTitle: 'Tab A Write'}};
      const p2 = {...base, mainMenu: {...base.mainMenu, gameTitle: 'Tab B Stale Write'}};

      const results = await Promise.allSettled([
        saveProject(p1, {expectedRevision: 1}),
        saveProject(p2, {expectedRevision: 1}),
      ]);

      expect(results[0].status).toBe('fulfilled');
      expect(results[1].status).toBe('rejected');
      if (results[1].status === 'rejected') {
        expect(isRevisionConflictError(results[1].reason)).toBe(true);
      }

      const persisted = await loadProject();
      expect(persisted?.revision).toBe(2);
      expect(persisted?.mainMenu.gameTitle).toBe('Tab A Write');
    });

    it('prevents stale autosave from overwriting after simultaneous import or project reset', async () => {
      const initial = await saveProject(createDefaultProject('tr'));
      expect(initial.revision).toBe(1);

      // Prepare backup to import
      const importedSource = createDefaultProject('tr');
      importedSource.mainMenu.gameTitle = 'İçe Aktarılan Proje';
      const bundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: Date.now(),
        project: importedSource,
        assets: [],
      };

      const {project: imported} = await importProjectBackup(bundle);
      expect(imported.revision).toBe(2);

      // Stale autosave holding revision 1 tries to save -> rejected
      await expect(
        saveProject({...initial, mainMenu: {...initial.mainMenu, gameTitle: 'Bayat Otomatik Kayıt'}}, {
          expectedRevision: 1,
        }),
      ).rejects.toBeInstanceOf(RevisionConflictError);

      expect((await loadProject())?.mainMenu.gameTitle).toBe('İçe Aktarılan Proje');

      // Reset workspace bumps revision to 3
      const fresh = await resetWorkspaceStorage(createDefaultProject('tr'));
      expect(fresh.revision).toBe(3);

      // Stale autosave holding revision 2 after reset -> rejected
      await expect(
        saveProject({...imported, mainMenu: {...imported.mainMenu, gameTitle: 'Reset Sonrası Bayat'}}, {
          expectedRevision: 2,
        }),
      ).rejects.toBeInstanceOf(RevisionConflictError);
    });
  });

  describe('JSON backup inspection & import security', () => {
    it('parses and atomically imports a valid JSON backup bundle', async () => {
      const project = createDefaultProject('tr');
      project.mainMenu.gameTitle = 'Test Hikaye';
      project.mainMenu.backgroundAssetId = 'asset_bg';
      project.scenes[0].musicMode = 'custom';
      project.scenes[0].musicAssetId = 'asset_bgm';

      const bundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project,
        assets: [
          makeAsset({assetId: 'asset_bg', kind: 'image', mimeType: 'image/png', dataUrl: VALID_PNG_DATA_URL}),
          makeAsset({
            assetId: 'asset_bgm',
            kind: 'audio',
            fileName: 'theme.mp3',
            mimeType: 'audio/mpeg',
            dataUrl: VALID_AUDIO_DATA_URL,
          }),
        ],
      };

      const report = inspectProjectBackupForImport(bundle);
      expect(report.gameTitle).toBe('Test Hikaye');
      expect(report.sceneCount).toBe(project.scenes.length);
      expect(report.assetCount).toBe(2);
      expect(report.referencedAssetCount).toBe(2);
      expect(report.missingAssetIds).toEqual([]);
      expect(report.invalidAssetEntriesCount).toBe(0);

      const {project: stored, assetMetas} = await importProjectBackup(report);
      expect(stored.mainMenu.gameTitle).toBe('Test Hikaye');
      expect(stored.revision).toBe(1);
      expect(assetMetas).toHaveLength(2);
      expect(await getAllAssets()).toHaveLength(2);
    });

    it('rejects malformed JSON and oversized JSON backup files', async () => {
      const badJsonFile = new File(['{broken json:'], 'broken.talebound.json', {
        type: 'application/json',
      });
      await expect(inspectBackupFileForImport(badJsonFile)).rejects.toThrow();

      // Oversized JSON file check (simulated size without allocating 256MB string)
      const hugeFile = new File(['{}'], 'huge.talebound.json', {type: 'application/json'});
      Object.defineProperty(hugeFile, 'size', {
        value: BACKUP_SECURITY_LIMITS.MAX_JSON_BACKUP_BYTES + 1,
      });
      await expect(inspectBackupFileForImport(hugeFile)).rejects.toThrow();
    });

    it('rejects duplicate assetId, invalid MIME, MIME/content mismatch, missing media record, and invalid project references', () => {
      const baseProject = createDefaultProject('en');
      baseProject.scenes[0].characters = [
        {...createDefaultCharacter(1, 'en'), assetId: 'asset_valid'},
      ];

      // Duplicate assetId
      const duplicateIdBundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: baseProject,
        assets: [
          makeAsset({assetId: 'asset_valid'}),
          makeAsset({assetId: 'asset_valid', dataUrl: VALID_JPEG_DATA_URL, mimeType: 'image/jpeg'}),
        ],
      };
      expect(() => inspectProjectBackupForImport(duplicateIdBundle)).toThrow(/yinelenen/i);

      // Invalid MIME (SVG)
      const svgBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: baseProject,
        assets: [
          makeAsset({assetId: 'asset_valid'}),
          makeAsset({
            assetId: 'asset_svg',
            dataUrl: `data:image/svg+xml;base64,${btoa('<svg/>')}`,
            mimeType: 'image/svg+xml',
          }),
        ],
      };
      expect(() => inspectProjectBackupForImport(svgBundle)).toThrow();

      // MIME vs actual content mismatch (PNG bytes declared as image/jpeg)
      const mismatchBundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: baseProject,
        assets: [
          makeAsset({assetId: 'asset_valid'}),
          makeAsset({
            assetId: 'asset_spoof',
            mimeType: 'image/jpeg',
            dataUrl: `data:image/jpeg;base64,${VALID_PNG_BASE64}`,
          }),
        ],
      };
      expect(() => inspectProjectBackupForImport(mismatchBundle)).toThrow();

      // Missing media record referenced by project
      const missingMediaProject = createDefaultProject('en');
      missingMediaProject.mainMenu.backgroundAssetId = 'asset_missing_bg';
      const missingMediaBundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: missingMediaProject,
        assets: [],
      };
      expect(() => inspectProjectBackupForImport(missingMediaBundle)).toThrow(/eksik/i);

      // Invalid project reference (dead nextSceneId)
      const badRefProject = createDefaultProject('en');
      badRefProject.scenes[0].nextSceneId = 'nonexistent_scene';
      const badRefBundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: badRefProject,
        assets: [],
      };
      expect(() => inspectProjectBackupForImport(badRefBundle)).toThrow();
    });

    it('rejects backups exceeding MAX_IMPORT_ASSETS_COUNT', () => {
      const project = createDefaultProject('en');
      const tooManyAssets: SerializedAsset[] = Array.from(
        {length: MAX_IMPORT_ASSETS_COUNT + 1},
        (_, idx) => makeAsset({assetId: `asset_${idx}`}),
      );

      const bundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project,
        assets: tooManyAssets,
      };

      expect(() => inspectProjectBackupForImport(bundle)).toThrow();
    });
  });

  describe('MEDIA_LIMITS & .talebound.zip backup security', () => {
    it('exports expected centralized MEDIA_LIMITS values', () => {
      expect(MEDIA_LIMITS.MAX_IMAGE_BYTES).toBe(25 * 1024 * 1024);
      expect(MEDIA_LIMITS.MAX_AUDIO_BYTES).toBe(50 * 1024 * 1024);
      expect(MEDIA_LIMITS.MAX_ASSETS_PER_PROJECT).toBe(1500);
      expect(MEDIA_LIMITS.LARGE_HTML_MEDIA_WARN_BYTES).toBe(40 * 1024 * 1024);
    });

    it('validates safe vs unsafe zip asset paths', () => {
      expect(isSafeZipAssetPath('assets/bg_1.png')).toBe(true);
      expect(isSafeZipAssetPath('assets/sub/char.webp')).toBe(true);
      expect(isSafeZipAssetPath('../secret.png')).toBe(false);
      expect(isSafeZipAssetPath('assets/../secret.png')).toBe(false);
      expect(isSafeZipAssetPath('/assets/bg.png')).toBe(false);
      expect(isSafeZipAssetPath('assets\\bg.png')).toBe(false);
      expect(isSafeZipAssetPath('other/bg.png')).toBe(false);
    });

    it('inspects and atomically imports a valid .talebound.zip archive and auto-detects JSON vs ZIP', async () => {
      const project = createDefaultProject('tr');
      project.mainMenu.gameTitle = 'Zip Hikaye';
      project.mainMenu.backgroundAssetId = 'asset_bg';
      project.scenes[0].musicMode = 'custom';
      project.scenes[0].musicAssetId = 'asset_bgm';

      const zip = new JSZip();
      zip.file('assets/asset_bg.png', pngBytes(), {compression: 'STORE'});
      zip.file('assets/asset_bgm.mp3', audioBytes(), {compression: 'STORE'});

      const manifest: ProjectZipBackupManifest = {
        format: 'talebound-project-backup-zip',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project,
        assets: [
          {
            assetId: 'asset_bg',
            contentHash: 'h_bg',
            kind: 'image',
            fileName: 'bg.png',
            mimeType: 'image/png',
            size: pngBytes().byteLength,
            createdAt: 1700000000000,
            zipPath: 'assets/asset_bg.png',
          },
          {
            assetId: 'asset_bgm',
            contentHash: 'h_bgm',
            kind: 'audio',
            fileName: 'bgm.mp3',
            mimeType: 'audio/mpeg',
            size: audioBytes().byteLength,
            createdAt: 1700000000000,
            zipPath: 'assets/asset_bgm.mp3',
          },
        ],
      };
      const manifestJson = JSON.stringify(manifest);
      expect(manifestJson).not.toContain('data:image/png;base64');
      zip.file('project.json', manifestJson, {compression: 'DEFLATE'});

      const zipBytes = await zip.generateAsync({type: 'uint8array'});
      const report = await inspectZipBackupForImport(zipBytes);
      expect(report.sourceType).toBe('zip');
      expect(report.gameTitle).toBe('Zip Hikaye');
      expect(report.assetCount).toBe(2);

      // Commit ZIP to IndexedDB
      const {project: stored, assetMetas} = await importProjectBackup(report);
      expect(stored.mainMenu.gameTitle).toBe('Zip Hikaye');
      expect(assetMetas).toHaveLength(2);
      expect(await getAllAssets()).toHaveLength(2);

      // Auto-detection via File for .talebound.zip
      const zipBlob = await zip.generateAsync({type: 'blob'});
      const zipFile = new File([zipBlob], 'zip-hikaye.talebound.zip', {type: 'application/zip'});
      const fileReport = await inspectBackupFileForImport(zipFile);
      expect(fileReport.sourceType).toBe('zip');
      expect(fileReport.assetCount).toBe(2);

      // Auto-detection via File for legacy .json
      const legacyBundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: {
          ...project,
          scenes: project.scenes.map((s) => ({...s, musicMode: 'continue', musicAssetId: null})),
        },
        assets: [makeAsset({assetId: 'asset_bg'})],
      };
      const jsonFile = new File([JSON.stringify(legacyBundle)], 'legacy.talebound.json', {
        type: 'application/json',
      });
      const jsonReport = await inspectBackupFileForImport(jsonFile);
      expect(jsonReport.sourceType).toBe('json');
      expect(jsonReport.assetCount).toBe(1);
    });

    it('rejects path traversal, duplicate zipPath, corrupt ZIP, missing manifest, and corrupt media bytes', async () => {
      const project = createDefaultProject('en');

      // 1) Traversal path inside ZIP
      const traversalZip = new JSZip();
      traversalZip.file('evil.png', pngBytes());
      const badManifest: ProjectZipBackupManifest = {
        format: 'talebound-project-backup-zip',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project,
        assets: [
          {
            assetId: 'asset_evil',
            contentHash: 'h_evil',
            kind: 'image',
            fileName: 'evil.png',
            mimeType: 'image/png',
            size: pngBytes().byteLength,
            createdAt: 1700000000000,
            zipPath: '../evil.png',
          },
        ],
      };
      traversalZip.file('project.json', JSON.stringify(badManifest));
      await expect(
        inspectZipBackupForImport(await traversalZip.generateAsync({type: 'uint8array'})),
      ).rejects.toThrow();

      // 2) Duplicate zipPath in manifest
      const dupPathZip = new JSZip();
      dupPathZip.file('assets/shared.png', pngBytes());
      dupPathZip.file(
        'project.json',
        JSON.stringify({
          format: 'talebound-project-backup-zip',
          schemaVersion: 2,
          exportedAt: 1700000000000,
          project,
          assets: [
            {
              assetId: 'asset_a',
              contentHash: 'ha',
              kind: 'image',
              fileName: 'shared.png',
              mimeType: 'image/png',
              size: pngBytes().byteLength,
              createdAt: 1700000000000,
              zipPath: 'assets/shared.png',
            },
            {
              assetId: 'asset_b',
              contentHash: 'hb',
              kind: 'image',
              fileName: 'shared2.png',
              mimeType: 'image/png',
              size: pngBytes().byteLength,
              createdAt: 1700000000000,
              zipPath: 'assets/shared.png',
            },
          ],
        } satisfies ProjectZipBackupManifest),
      );
      await expect(
        inspectZipBackupForImport(await dupPathZip.generateAsync({type: 'uint8array'})),
      ).rejects.toThrow(/zipPath/i);

      // 3) Corrupt ZIP bytes
      await expect(
        inspectZipBackupForImport(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0xff, 0xff, 0x00])),
      ).rejects.toThrow();
      await expect(
        inspectZipBackupForImport(new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04])),
      ).rejects.toThrow();

      // 4) Missing project.json manifest
      const noManifestZip = new JSZip();
      noManifestZip.file('assets/ok.png', pngBytes());
      await expect(
        inspectZipBackupForImport(await noManifestZip.generateAsync({type: 'uint8array'})),
      ).rejects.toThrow(/project\.json/i);

      // 5) Corrupt / mismatched media content inside ZIP (non-PNG bytes labeled image/png)
      const corruptMediaZip = new JSZip();
      corruptMediaZip.file('assets/corrupt.png', new Uint8Array([0xde, 0xad, 0xbe, 0xef]));
      corruptMediaZip.file(
        'project.json',
        JSON.stringify({
          format: 'talebound-project-backup-zip',
          schemaVersion: 2,
          exportedAt: 1700000000000,
          project,
          assets: [
            {
              assetId: 'asset_corrupt',
              contentHash: 'hc',
              kind: 'image',
              fileName: 'corrupt.png',
              mimeType: 'image/png',
              size: 4,
              createdAt: 1700000000000,
              zipPath: 'assets/corrupt.png',
            },
          ],
        } satisfies ProjectZipBackupManifest),
      );
      await expect(
        inspectZipBackupForImport(await corruptMediaZip.generateAsync({type: 'uint8array'})),
      ).rejects.toThrow();
    });

    it('rejects excessive ZIP entry counts, excessive total decompressed size, and zip-bomb compression ratios', async () => {
      const project = createDefaultProject('en');

      // 1) Excessive ZIP entry count (> MAX_ZIP_ENTRY_COUNT)
      const crowdedZip = new JSZip();
      crowdedZip.file(
        'project.json',
        JSON.stringify({
          format: 'talebound-project-backup-zip',
          schemaVersion: 2,
          exportedAt: 1700000000000,
          project,
          assets: [],
        }),
      );
      for (let i = 0; i <= BACKUP_SECURITY_LIMITS.MAX_ZIP_ENTRY_COUNT; i += 1) {
        crowdedZip.file(`assets/f_${i}.png`, pngBytes(), {compression: 'STORE'});
      }
      await expect(
        inspectZipBackupForImport(await crowdedZip.generateAsync({type: 'uint8array'})),
      ).rejects.toThrow();

      // 2) Zip-bomb-like high compression ratio (> 100:1 above 1 MB decompressed)
      const bombZip = new JSZip();
      const twoMbZeros = new Uint8Array(2 * 1024 * 1024);
      bombZip.file(
        'project.json',
        JSON.stringify({
          format: 'talebound-project-backup-zip',
          schemaVersion: 2,
          exportedAt: 1700000000000,
          project,
          assets: [],
        }),
        {compression: 'DEFLATE', compressionOptions: {level: 9}},
      );
      bombZip.file('assets/bomb.bin', twoMbZeros, {
        compression: 'DEFLATE',
        compressionOptions: {level: 9},
      });
      const bombArchiveBytes = await bombZip.generateAsync({type: 'uint8array'});
      expect(bombArchiveBytes.byteLength).toBeLessThan(15 * 1024);
      await expect(inspectZipBackupForImport(bombArchiveBytes)).rejects.toThrow(/zip bomb/i);

      // 3) Excessive cumulative decompressed size across multiple valid assets
      const totalSizeZip = new JSZip();
      const validPngHead = pngBytes();
      const paddedPng = new Uint8Array(1500);
      paddedPng.set(validPngHead, 0);
      totalSizeZip.file('assets/a1.png', paddedPng, {compression: 'STORE'});
      totalSizeZip.file('assets/a2.png', paddedPng, {compression: 'STORE'});
      totalSizeZip.file(
        'project.json',
        JSON.stringify({
          format: 'talebound-project-backup-zip',
          schemaVersion: 2,
          exportedAt: 1700000000000,
          project,
          assets: [
            {
              assetId: 'a1',
              contentHash: 'h1',
              kind: 'image',
              fileName: 'a1.png',
              mimeType: 'image/png',
              size: paddedPng.byteLength,
              createdAt: 1700000000000,
              zipPath: 'assets/a1.png',
            },
            {
              assetId: 'a2',
              contentHash: 'h2',
              kind: 'image',
              fileName: 'a2.png',
              mimeType: 'image/png',
              size: paddedPng.byteLength,
              createdAt: 1700000000000,
              zipPath: 'assets/a2.png',
            },
          ],
        } satisfies ProjectZipBackupManifest),
      );
      const totalSizeBytes = await totalSizeZip.generateAsync({type: 'uint8array'});

      const origTotalLimit = BACKUP_SECURITY_LIMITS.MAX_ZIP_TOTAL_DECOMPRESSED_BYTES;
      Object.defineProperty(BACKUP_SECURITY_LIMITS, 'MAX_ZIP_TOTAL_DECOMPRESSED_BYTES', {
        value: 2000,
        configurable: true,
      });
      try {
        await expect(inspectZipBackupForImport(totalSizeBytes)).rejects.toThrow();
      } finally {
        Object.defineProperty(BACKUP_SECURITY_LIMITS, 'MAX_ZIP_TOTAL_DECOMPRESSED_BYTES', {
          value: origTotalLimit,
          configurable: true,
        });
      }
    });
  });

  describe('IndexedDB atomicity, abort/quota preservation, and schema upgrade', () => {
    async function seedExistingProjectAndAsset() {
      const existing = createDefaultProject('tr');
      existing.mainMenu.gameTitle = 'Korunan Mevcut Oyun';
      existing.mainMenu.backgroundAssetId = 'asset_keep';
      const seedBundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: existing,
        assets: [makeAsset({assetId: 'asset_keep', fileName: 'keep.png'})],
      };
      await importProjectBackup(seedBundle);
    }

    it('preserves existing project and media intact when import transaction aborts', async () => {
      await seedExistingProjectAndAsset();

      const incoming = createDefaultProject('en');
      incoming.mainMenu.gameTitle = 'Abort Olacak Oyun';
      incoming.mainMenu.backgroundAssetId = 'asset_new';
      const incomingBundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000001000,
        project: incoming,
        assets: [makeAsset({assetId: 'asset_new', fileName: 'new.png'})],
      };

      const origPut = FakeIDBObjectStore.prototype.put;
      let abortedOnce = false;
      vi.spyOn(FakeIDBObjectStore.prototype, 'put').mockImplementation(function (
        this: InstanceType<typeof FakeIDBObjectStore>,
        ...args: [unknown, IDBValidKey?]
      ) {
        if (!abortedOnce && this.name === 'projects') {
          abortedOnce = true;
          this.transaction.abort();
          throw new DOMException('Simulated transaction abort', 'AbortError');
        }
        return origPut.apply(this, args as [unknown, IDBValidKey]);
      });

      await expect(importProjectBackup(incomingBundle)).rejects.toThrow();

      // Existing data must be completely preserved (neither cleared nor partially overwritten)
      const persisted = await loadProject();
      const assets = await getAllAssets();
      expect(persisted?.mainMenu.gameTitle).toBe('Korunan Mevcut Oyun');
      expect(assets.map((a) => a.assetId)).toEqual(['asset_keep']);
    });

    it('preserves existing project and media intact and classifies QuotaExceededError', async () => {
      await seedExistingProjectAndAsset();

      const incoming = createDefaultProject('en');
      incoming.mainMenu.gameTitle = 'Kota Aşan Oyun';
      incoming.mainMenu.backgroundAssetId = 'asset_quota';
      const incomingBundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000002000,
        project: incoming,
        assets: [makeAsset({assetId: 'asset_quota', fileName: 'quota.png'})],
      };

      const origPut = FakeIDBObjectStore.prototype.put;
      vi.spyOn(FakeIDBObjectStore.prototype, 'put').mockImplementation(function (
        this: InstanceType<typeof FakeIDBObjectStore>,
        ...args: [unknown, IDBValidKey?]
      ) {
        if (this.name === 'assets') {
          try {
            this.transaction.abort();
          } catch {
            // ignore
          }
          throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
        }
        return origPut.apply(this, args as [unknown, IDBValidKey]);
      });

      let caught: unknown = null;
      try {
        await importProjectBackup(incomingBundle);
      } catch (err) {
        caught = err;
      }

      expect(isQuotaExceededError(caught)).toBe(true);
      expect(classifyIndexedDbError(caught).code).toBe('QUOTA_EXCEEDED');

      const persisted = await loadProject();
      const assets = await getAllAssets();
      expect(persisted?.mainMenu.gameTitle).toBe('Korunan Mevcut Oyun');
      expect(assets.map((a) => a.assetId)).toEqual(['asset_keep']);
    });

    it('preserves existing project and assets across failed validation import', async () => {
      await seedExistingProjectAndAsset();

      const brokenIncoming = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000003000,
        project: createDefaultProject('en'),
        assets: [
          makeAsset({
            assetId: 'asset_spoof',
            mimeType: 'image/jpeg',
            dataUrl: `data:image/jpeg;base64,${VALID_PNG_BASE64}`,
          }),
        ],
      };

      await expect(importProjectBackup(brokenIncoming)).rejects.toThrow();

      const persisted = await loadProject();
      const assets = await getAllAssets();
      expect(persisted?.mainMenu.gameTitle).toBe('Korunan Mevcut Oyun');
      expect(assets.map((a) => a.assetId)).toEqual(['asset_keep']);
    });

    it('upgrades legacy v1 database schema to current schema while preserving old project and assets', async () => {
      const legacyProject = createDefaultProject('tr');
      legacyProject.schemaVersion = 1;
      legacyProject.mainMenu.gameTitle = 'Eski V1 Hikayesi';
      delete legacyProject.revision;

      // Seed a raw v1 IndexedDB before indexedDb.ts opens v3
      await new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('talebound_engine_db', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          db.createObjectStore('projects', {keyPath: 'projectId'});
          const assetStore = db.createObjectStore('assets', {keyPath: 'assetId'});
          assetStore.createIndex('by_content_hash', 'contentHash', {unique: false});
        };
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(['projects', 'assets'], 'readwrite');
          tx.objectStore('projects').put(legacyProject);
          tx.objectStore('assets').put({
            assetId: 'asset_v1',
            contentHash: 'hash_v1',
            kind: 'image',
            fileName: 'legacy.png',
            mimeType: 'image/png',
            size: pngBytes().byteLength,
            blob: new Blob([pngBytes()], {type: 'image/png'}),
            createdAt: 1700000000000,
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      });

      expect(IDB_SCHEMA_VERSION).toBe(3);
      closeDatabaseConnectionForTests();

      const upgradedProject = await loadProject();
      const upgradedAssets = await getAllAssets();
      expect(upgradedProject?.mainMenu.gameTitle).toBe('Eski V1 Hikayesi');
      expect(upgradedProject?.schemaVersion).toBe(2);
      expect(upgradedProject?.revision).toBe(1);
      expect(upgradedAssets.map((a) => a.assetId)).toEqual(['asset_v1']);
    });

    it('classifies IndexedDB storage errors explicitly without swallowing types', () => {
      expect(classifyIndexedDbError(new RevisionConflictError(2, 5)).code).toBe('REVISION_CONFLICT');
      expect(classifyIndexedDbError(new DOMException('Constraint', 'ConstraintError')).code).toBe('CONSTRAINT');
      expect(classifyIndexedDbError(new DOMException('Version mismatch', 'VersionError')).code).toBe('VERSION');
      expect(classifyIndexedDbError(new DOMException('Closing', 'InvalidStateError')).code).toBe('INVALID_STATE');
      expect(classifyIndexedDbError(new DOMException('Aborted', 'AbortError')).code).toBe('ABORTED');
      expect(classifyIndexedDbError(new DOMException('Disk full', 'QuotaExceededError')).code).toBe('QUOTA_EXCEEDED');
      expect(classifyIndexedDbError(new IndexedDbStorageError('BLOCKED', 'Diğer sekme açık')).code).toBe('BLOCKED');
    });

    it('rejects concurrent initial seed write when expectedRevision is 0 and preserves first winner', async () => {
      const p1 = createDefaultProject('tr');
      p1.mainMenu.gameTitle = 'İlk Açılan Sekme';
      const p2 = createDefaultProject('tr');
      p2.mainMenu.gameTitle = 'İkinci Açılan Sekme';

      const results = await Promise.allSettled([
        saveProject(p1, {expectedRevision: 0}),
        saveProject(p2, {expectedRevision: 0}),
      ]);

      expect(results[0].status).toBe('fulfilled');
      expect(results[1].status).toBe('rejected');
      if (results[1].status === 'rejected') {
        expect(isRevisionConflictError(results[1].reason)).toBe(true);
      }

      const stored = await loadProject();
      expect(stored?.revision).toBe(1);
      expect(stored?.mainMenu.gameTitle).toBe('İlk Açılan Sekme');
    });

    it('closes leaked DB connection immediately when late onsuccess fires after onblocked', async () => {
      const origOpen = indexedDB.open.bind(indexedDB);
      const fakeLateClose = vi.fn();

      vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
        const fakeReq = {
          result: {close: fakeLateClose, onversionchange: null, onclose: null},
          error: null,
          transaction: null,
          readyState: 'pending',
          onupgradeneeded: null as ((ev: IDBVersionChangeEvent) => void) | null,
          onsuccess: null as ((ev: Event) => void) | null,
          onblocked: null as ((ev: Event) => void) | null,
          onerror: null as ((ev: Event) => void) | null,
        };

        queueMicrotask(() => {
          fakeReq.onblocked?.(new Event('blocked'));
          // Browser later fires onsuccess after the other tab closes -> must NOT leak connection
          fakeReq.readyState = 'done';
          fakeReq.onsuccess?.(new Event('success'));
        });

        return fakeReq as unknown as IDBOpenDBRequest;
      });

      let caught: unknown = null;
      try {
        await loadProject();
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(IndexedDbStorageError);
      expect(classifyIndexedDbError(caught).code).toBe('BLOCKED');
      expect(fakeLateClose).toHaveBeenCalledTimes(1);

      // Next open recovers cleanly with the real factory
      indexedDB.open = origOpen;
      const saved = await saveProject(createDefaultProject('tr'));
      expect(saved.revision).toBe(1);
    });

    it('closes stale connection on versionchange and keeps subsequent operations healthy', async () => {
      const initial = await saveProject(createDefaultProject('tr'));
      expect(initial.revision).toBe(1);

      // Open a separate handle to verify concurrent version upgrade triggers onversionchange cleanly
      const upgradedClosedSpy = vi.fn();
      const origOpen = indexedDB.open.bind(indexedDB);
      let capturedFirstDb: IDBDatabase | null = null;
      closeDatabaseConnectionForTests();

      vi.spyOn(indexedDB, 'open').mockImplementationOnce((name, version) => {
        const req = origOpen(name, version);
        req.addEventListener('success', () => {
          capturedFirstDb = req.result;
          const origClose = capturedFirstDb.close.bind(capturedFirstDb);
          capturedFirstDb.close = () => {
            upgradedClosedSpy();
            origClose();
          };
        });
        return req;
      });

      expect((await loadProject())?.revision).toBe(1);
      // Simulate another tab requesting a higher DB version -> triggers onversionchange
      expect(capturedFirstDb).not.toBeNull();
      capturedFirstDb!.onversionchange?.({} as IDBVersionChangeEvent);
      expect(upgradedClosedSpy).toHaveBeenCalledTimes(1);

      // Subsequent read opens a fresh connection cleanly
      const reloaded = await loadProject();
      expect(reloaded?.revision).toBe(1);
    });

    it('cancels a multi-asset import via AbortSignal without leaving partial data in IndexedDB', async () => {
      await seedExistingProjectAndAsset();

      const incoming = createDefaultProject('en');
      incoming.mainMenu.gameTitle = 'İptal Edilecek Büyük Import';
      incoming.scenes[0].characters = [
        {...createDefaultCharacter(1, 'en'), assetId: 'asset_big_1'},
        {...createDefaultCharacter(2, 'en'), assetId: 'asset_big_2'},
      ];

      const incomingBundle: ProjectBackupBundle = {
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000005000,
        project: incoming,
        assets: [
          makeAsset({assetId: 'asset_big_1', fileName: 'big1.png', contentHash: ''}),
          makeAsset({assetId: 'asset_big_2', fileName: 'big2.png', contentHash: ''}),
        ],
      };

      const controller = new AbortController();
      // Abort during asset decoding/hashing before DB commit
      const origDigest = crypto.subtle?.digest?.bind(crypto.subtle);
      if (origDigest) {
        vi.spyOn(crypto.subtle, 'digest').mockImplementationOnce(async (algo, data) => {
          controller.abort();
          return origDigest(algo, data);
        });
      } else {
        controller.abort();
      }

      let caught: unknown = null;
      try {
        await importProjectBackup(incomingBundle, {signal: controller.signal});
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(IndexedDbStorageError);
      expect(classifyIndexedDbError(caught).code).toBe('ABORTED');

      const persisted = await loadProject();
      const assets = await getAllAssets();
      expect(persisted?.mainMenu.gameTitle).toBe('Korunan Mevcut Oyun');
      expect(assets.map((a) => a.assetId)).toEqual(['asset_keep']);
    });

    it('preserves previous revision and title when saveProject transaction aborts mid-write', async () => {
      const base = await saveProject({
        ...createDefaultProject('tr'),
        mainMenu: {...createDefaultProject('tr').mainMenu, gameTitle: 'Kararlı Revizyon 1'},
      });
      expect(base.revision).toBe(1);

      const origPut = FakeIDBObjectStore.prototype.put;
      let abortedOnce = false;
      vi.spyOn(FakeIDBObjectStore.prototype, 'put').mockImplementation(function (
        this: InstanceType<typeof FakeIDBObjectStore>,
        ...args: [unknown, IDBValidKey?]
      ) {
        if (!abortedOnce && this.name === 'projects') {
          abortedOnce = true;
          this.transaction.abort();
          throw new DOMException('Mid-write abort', 'AbortError');
        }
        return origPut.apply(this, args as [unknown, IDBValidKey]);
      });

      await expect(
        saveProject(
          {...base, mainMenu: {...base.mainMenu, gameTitle: 'Yarım Kalan Kayıt'}},
          {expectedRevision: 1},
        ),
      ).rejects.toThrow();

      const persisted = await loadProject();
      expect(persisted?.revision).toBe(1);
      expect(persisted?.mainMenu.gameTitle).toBe('Kararlı Revizyon 1');
    });

    it('rejects silent overwrite when saving over an existing project without expectedRevision or valid revision', async () => {
      const base = await saveProject({
        ...createDefaultProject('tr'),
        mainMenu: {...createDefaultProject('tr').mainMenu, gameTitle: 'Korunan Revizyon 1'},
      });
      expect(base.revision).toBe(1);

      const withoutRevision = {...base, mainMenu: {...base.mainMenu, gameTitle: 'Sessiz Ezme'}};
      delete withoutRevision.revision;

      await expect(saveProject(withoutRevision)).rejects.toBeInstanceOf(RevisionConflictError);

      const persisted = await loadProject();
      expect(persisted?.revision).toBe(1);
      expect(persisted?.mainMenu.gameTitle).toBe('Korunan Revizyon 1');

      // Explicit forceOverwrite still works for intentional reset/restore flows
      const forced = await saveProject(withoutRevision, {forceOverwrite: true});
      expect(forced.revision).toBe(2);
      expect(forced.mainMenu.gameTitle).toBe('Sessiz Ezme');
    });
  });

  describe('ZIP import memory optimization and data integrity regressions', () => {
    function makePaddedPng(totalSize: number): Uint8Array {
      const head = pngBytes();
      const buf = new Uint8Array(Math.max(totalSize, head.byteLength));
      buf.set(head, 0);
      return buf;
    }

    async function buildZipBackupBytes(
      zipPath: string,
      assetBytes: Uint8Array,
      gameTitle = 'Zip Test Hikayesi',
    ): Promise<Uint8Array<ArrayBuffer>> {
      const zip = new JSZip();
      const project = createDefaultProject('tr');
      project.mainMenu.gameTitle = gameTitle;
      project.mainMenu.backgroundAssetId = 'asset_zip_bg';

      zip.file(zipPath, assetBytes, {compression: 'STORE'});
      const manifest: ProjectZipBackupManifest = {
        format: 'talebound-project-backup-zip',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project,
        assets: [
          {
            assetId: 'asset_zip_bg',
            contentHash: 'hash_zip_bg',
            kind: 'image',
            fileName: zipPath.split('/').pop() || 'bg.png',
            mimeType: 'image/png',
            size: assetBytes.byteLength,
            createdAt: 1700000000000,
            zipPath,
          },
        ],
      };
      zip.file('project.json', JSON.stringify(manifest), {compression: 'DEFLATE'});
      return new Uint8Array(await zip.generateAsync({type: 'arraybuffer'}));
    }

    async function seedExisting(): Promise<void> {
      const existing = createDefaultProject('tr');
      existing.mainMenu.gameTitle = 'Korunan ZIP Öncesi Oyun';
      existing.mainMenu.backgroundAssetId = 'asset_keep';
      await importProjectBackup({
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: existing,
        assets: [makeAsset({assetId: 'asset_keep', fileName: 'keep.png'})],
      });
    }

    it('drops zipSource once verifiedZipAssets are extracted and preserves byte-exact media payloads', async () => {
      // > 64 KB triggers multi-chunk streaming in JSZip
      const payload = makePaddedPng(96 * 1024);
      const zipBytes = await buildZipBackupBytes('assets/bg.png', payload, 'Multi-Chunk Oyun');

      const report = await inspectZipBackupForImport(zipBytes);
      expect(report.sourceType).toBe('zip');
      expect(report.zipSource).toBeUndefined();
      expect(report.verifiedZipAssets).toHaveLength(1);

      const extractedBytes = new Uint8Array(await report.verifiedZipAssets![0].blob.arrayBuffer());
      expect(extractedBytes.byteLength).toBe(payload.byteLength);
      expect(extractedBytes.subarray(0, 8)).toEqual(payload.subarray(0, 8));

      const {project: stored, assetMetas} = await importProjectBackup(report);
      expect(stored.mainMenu.gameTitle).toBe('Multi-Chunk Oyun');
      expect(assetMetas.map((m) => m.assetId)).toEqual(['asset_zip_bg']);
    });

    it('does not double-decompress or double-count uppercase ZIP asset paths against total decompressed budget', async () => {
      const payload = makePaddedPng(20_000);
      const zipBytes = await buildZipBackupBytes('assets/HeroBanner.PNG', payload, 'Buyuk Harf Varlik');
      // Measure actual declared uncompressed total from a real ZIP load so the limit sits strictly
      // between (manifest + 1x asset) and (manifest + 2x asset).
      const loaded = await JSZip.loadAsync(zipBytes);
      const manifestLen = (await loaded.file('project.json')!.async('uint8array')).byteLength;
      const budgetBetweenOnceAndTwice = manifestLen + payload.byteLength + Math.floor(payload.byteLength / 2);

      const origLimit = BACKUP_SECURITY_LIMITS.MAX_ZIP_TOTAL_DECOMPRESSED_BYTES;
      Object.defineProperty(BACKUP_SECURITY_LIMITS, 'MAX_ZIP_TOTAL_DECOMPRESSED_BYTES', {
        value: budgetBetweenOnceAndTwice,
        configurable: true,
      });
      try {
        const report = await inspectZipBackupForImport(zipBytes);
        expect(report.assetCount).toBe(1);
        expect(report.zipManifestAssets?.[0].zipPath).toBe('assets/HeroBanner.PNG');
      } finally {
        Object.defineProperty(BACKUP_SECURITY_LIMITS, 'MAX_ZIP_TOTAL_DECOMPRESSED_BYTES', {
          value: origLimit,
          configurable: true,
        });
      }
    });

    it('rejects ZIP archives exceeding MAX_ZIP_COMPRESSED_BYTES', async () => {
      const zipBytes = await buildZipBackupBytes('assets/bg.png', makePaddedPng(4096));
      const origCompressedLimit = BACKUP_SECURITY_LIMITS.MAX_ZIP_COMPRESSED_BYTES;
      Object.defineProperty(BACKUP_SECURITY_LIMITS, 'MAX_ZIP_COMPRESSED_BYTES', {
        value: zipBytes.byteLength - 1,
        configurable: true,
      });
      try {
        await expect(inspectZipBackupForImport(zipBytes)).rejects.toThrow();
      } finally {
        Object.defineProperty(BACKUP_SECURITY_LIMITS, 'MAX_ZIP_COMPRESSED_BYTES', {
          value: origCompressedLimit,
          configurable: true,
        });
      }
    });

    it('rejects missing or corrupt ZIP media and preserves existing IndexedDB data', async () => {
      await seedExisting();

      // Missing media referenced by manifest
      const missingZip = new JSZip();
      const missingProject = createDefaultProject('tr');
      missingProject.mainMenu.backgroundAssetId = 'asset_missing';
      missingZip.file(
        'project.json',
        JSON.stringify({
          format: 'talebound-project-backup-zip',
          schemaVersion: 2,
          exportedAt: 1700000000000,
          project: missingProject,
          assets: [
            {
              assetId: 'asset_missing',
              contentHash: 'hm',
              kind: 'image',
              fileName: 'missing.png',
              mimeType: 'image/png',
              size: 100,
              createdAt: 1700000000000,
              zipPath: 'assets/missing.png',
            },
          ],
        } satisfies ProjectZipBackupManifest),
      );
      await expect(
        importProjectBackup(await missingZip.generateAsync({type: 'uint8array'})),
      ).rejects.toThrow();

      // Corrupt media bytes disguised as PNG
      const corruptZip = await buildZipBackupBytes(
        'assets/corrupt.png',
        new Uint8Array([0x01, 0x02, 0x03, 0x04, 0x05]),
      );
      await expect(importProjectBackup(new Blob([corruptZip]))).rejects.toThrow();

      const persisted = await loadProject();
      const assets = await getAllAssets();
      expect(persisted?.mainMenu.gameTitle).toBe('Korunan ZIP Öncesi Oyun');
      expect(assets.map((a) => a.assetId)).toEqual(['asset_keep']);
    });

    it('rolls back cleanly when IndexedDB throws synchronously mid-write (without manual tx.abort in mock) or hits QuotaExceededError during ZIP import', async () => {
      await seedExisting();
      const zipBytes = await buildZipBackupBytes('assets/bg.png', makePaddedPng(2048), 'Yeni Zip');
      const report = await inspectZipBackupForImport(zipBytes);

      const origPut = FakeIDBObjectStore.prototype.put;
      vi.spyOn(FakeIDBObjectStore.prototype, 'put').mockImplementation(function (
        this: InstanceType<typeof FakeIDBObjectStore>,
        ...args: [unknown, IDBValidKey?]
      ) {
        if (this.name === 'assets') {
          // Deliberately do NOT call tx.abort() here — importProjectBackup must abort explicitly
          throw new DOMException('Simulated quota exceeded', 'QuotaExceededError');
        }
        return origPut.apply(this, args as [unknown, IDBValidKey]);
      });

      let caught: unknown = null;
      try {
        await importProjectBackup(report);
      } catch (err) {
        caught = err;
      }

      expect(isQuotaExceededError(caught)).toBe(true);
      expect(classifyIndexedDbError(caught).code).toBe('QUOTA_EXCEEDED');

      const persisted = await loadProject();
      const assets = await getAllAssets();
      expect(persisted?.mainMenu.gameTitle).toBe('Korunan ZIP Öncesi Oyun');
      expect(assets.map((a) => a.assetId)).toEqual(['asset_keep']);
    });

    it('aborts ZIP inspection cleanly via AbortSignal without leaving partial data', async () => {
      await seedExisting();
      const zipBytes = await buildZipBackupBytes('assets/bg.png', makePaddedPng(2048));
      const controller = new AbortController();
      controller.abort();

      let caught: unknown = null;
      try {
        await inspectZipBackupForImport(zipBytes, {signal: controller.signal});
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(IndexedDbStorageError);
      expect(classifyIndexedDbError(caught).code).toBe('ABORTED');

      const persisted = await loadProject();
      const assets = await getAllAssets();
      expect(persisted?.mainMenu.gameTitle).toBe('Korunan ZIP Öncesi Oyun');
      expect(assets.map((a) => a.assetId)).toEqual(['asset_keep']);
    });
  });

  describe('Phase 2 IndexedDB transaction, concurrency, and migration regressions', () => {
    it('does not silently resurrect a project deleted by another tab when expectedRevision > 0', async () => {
      const saved = await saveProject({
        ...createDefaultProject('tr'),
        mainMenu: {...createDefaultProject('tr').mainMenu, gameTitle: 'Silinecek Proje'},
      });
      expect(saved.revision).toBe(1);

      // Simulate another tab deleting the project record directly from IndexedDB
      await new Promise<void>((resolve, reject) => {
        const openReq = indexedDB.open('talebound_engine_db', IDB_SCHEMA_VERSION);
        openReq.onerror = () => reject(openReq.error);
        openReq.onsuccess = () => {
          const db = openReq.result;
          const tx = db.transaction('projects', 'readwrite');
          tx.objectStore('projects').delete(saved.projectId);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      });

      let caught: unknown = null;
      try {
        await saveProject(
          {
            ...saved,
            mainMenu: {...saved.mainMenu, gameTitle: 'Eski Sekme Diriltme Denemesi'},
          },
          {expectedRevision: 1},
        );
      } catch (err) {
        caught = err;
      }

      expect(isRevisionConflictError(caught)).toBe(true);
      expect((caught as RevisionConflictError).expectedRevision).toBe(1);
      expect((caught as RevisionConflictError).actualRevision).toBe(0);
      expect(await loadProject()).toBeNull();
    });

    it('rolls back resetWorkspaceStorage cleanly when projectStore.put throws synchronously after assetStore.clear()', async () => {
      const base = createDefaultProject('tr');
      base.mainMenu.gameTitle = 'Sıfırlama Öncesi Korunan Proje';
      base.mainMenu.backgroundAssetId = 'asset_before_reset';
      await importProjectBackup({
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: base,
        assets: [makeAsset({assetId: 'asset_before_reset', fileName: 'keep.png'})],
      });

      const origPut = FakeIDBObjectStore.prototype.put;
      vi.spyOn(FakeIDBObjectStore.prototype, 'put').mockImplementation(function (
        this: InstanceType<typeof FakeIDBObjectStore>,
        ...args: [unknown, IDBValidKey?]
      ) {
        if (this.name === 'projects') {
          // Deliberately do NOT abort manually — resetWorkspaceStorage must abort explicitly
          throw new DOMException('Simulated sync write error', 'QuotaExceededError');
        }
        return origPut.apply(this, args as [unknown, IDBValidKey]);
      });

      await expect(resetWorkspaceStorage(createDefaultProject('en'))).rejects.toThrow();

      const persisted = await loadProject();
      const assets = await getAllAssets();
      expect(persisted?.mainMenu.gameTitle).toBe('Sıfırlama Öncesi Korunan Proje');
      expect(assets.map((a) => a.assetId)).toEqual(['asset_before_reset']);
    });

    it('reads project and asset metadata inside a single readonly transaction via loadProjectWithAssetMetas', async () => {
      const base = createDefaultProject('tr');
      base.mainMenu.gameTitle = 'Atomik Anlık Görüntü';
      base.mainMenu.backgroundAssetId = 'asset_snap';
      await importProjectBackup({
        format: 'talebound-project-backup',
        schemaVersion: 2,
        exportedAt: 1700000000000,
        project: base,
        assets: [makeAsset({assetId: 'asset_snap', fileName: 'snap.png'})],
      });

      const snapshot = await loadProjectWithAssetMetas();
      expect(snapshot.project?.mainMenu.gameTitle).toBe('Atomik Anlık Görüntü');
      expect(snapshot.assetMetas.map((m) => m.assetId)).toEqual(['asset_snap']);
      expect('blob' in (snapshot.assetMetas[0] as object)).toBe(false);
    });

    it('classifies UnknownError and browser DOMExceptions without leaking raw internal messages', () => {
      const unknownErr = new DOMException('internal SQLite page 42 corrupted secret', 'UnknownError');
      const classified = classifyIndexedDbError(unknownErr, 'Proje kaydı');
      expect(classified.code).toBe('UNKNOWN');
      expect(classified.message).not.toContain('SQLite page 42');
      expect(classified.message).not.toContain('secret');

      const dataErr = new DOMException('internal clone buffer details', 'DataCloneError');
      const classifiedClone = classifyIndexedDbError(dataErr, 'Proje kaydı');
      expect(classifiedClone.code).toBe('UNKNOWN');
      expect(classifiedClone.message).not.toContain('clone buffer');
    });

    it('captures asynchronous migration failure inside cursor.onsuccess and preserves original v1 data', async () => {
      const legacyProject = createDefaultProject('tr');
      legacyProject.schemaVersion = 1;
      legacyProject.mainMenu.gameTitle = 'Bozulmaması Gereken V1';
      delete legacyProject.revision;

      await new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('talebound_engine_db', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          db.createObjectStore('projects', {keyPath: 'projectId'});
          db.createObjectStore('assets', {keyPath: 'assetId'});
        };
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('projects', 'readwrite');
          tx.objectStore('projects').put(legacyProject);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      });

      closeDatabaseConnectionForTests();

      // Simulate cursor.update throwing asynchronously during v1 -> v3 migration
      vi.spyOn(FakeIDBCursor.prototype, 'update').mockImplementation(function () {
        throw new Error('Simulated async migration failure');
      });

      let caught: unknown = null;
      try {
        await loadProject();
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(IndexedDbStorageError);
      expect(classifyIndexedDbError(caught).code).toBe('UPGRADE_FAILED');

      // Verify original v1 database version and record are completely preserved after aborted upgrade
      const preserved = await new Promise<{version: number; title: string | undefined}>((resolve, reject) => {
        const req = indexedDB.open('talebound_engine_db');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const version = db.version;
          const tx = db.transaction('projects', 'readonly');
          const getReq = tx.objectStore('projects').get(legacyProject.projectId);
          getReq.onsuccess = () => {
            const title = (getReq.result as {mainMenu?: {gameTitle?: string}} | undefined)?.mainMenu?.gameTitle;
            db.close();
            resolve({version, title});
          };
          getReq.onerror = () => reject(getReq.error);
        };
      });
      expect(preserved.version).toBe(1);
      expect(preserved.title).toBe('Bozulmaması Gereken V1');
    });

    it('does not resolve saveProject before the IndexedDB transaction emits oncomplete', async () => {
      const origTransaction = FakeIDBDatabase.prototype.transaction;
      let releaseComplete!: () => void;
      const completeGate = new Promise<void>((resolve) => {
        releaseComplete = resolve;
      });
      let delayedOnce = false;

      vi.spyOn(FakeIDBDatabase.prototype, 'transaction').mockImplementation(function (
        this: InstanceType<typeof FakeIDBDatabase>,
        storeNames: string | Iterable<string>,
        mode?: IDBTransactionMode,
        options?: IDBTransactionOptions,
      ) {
        const tx = origTransaction.call(this, storeNames as string | string[], mode, options);
        if (!delayedOnce && mode === 'readwrite' && storeNames === 'projects') {
          delayedOnce = true;
          let wrapped: ((this: IDBTransaction, ev: Event) => unknown) | null = null;
          Object.defineProperty(tx, 'oncomplete', {
            configurable: true,
            get: () => wrapped,
            set: (fn) => {
              wrapped = fn
                ? function (this: IDBTransaction, ev: Event) {
                    void completeGate.then(() => {
                      fn.call(tx, ev);
                    });
                  }
                : null;
            },
          });
        }
        return tx;
      });

      let resolved = false;
      const savePromise = saveProject({
        ...createDefaultProject('tr'),
        mainMenu: {...createDefaultProject('tr').mainMenu, gameTitle: 'Complete Beklenen Kayıt'},
      }).then((res) => {
        resolved = true;
        return res;
      });

      await new Promise((r) => setTimeout(r, 40));
      expect(resolved).toBe(false);

      releaseComplete();
      const saved = await savePromise;
      expect(resolved).toBe(true);
      expect(saved.mainMenu.gameTitle).toBe('Complete Beklenen Kayıt');
    });
  });
});
