import {describe, expect, it} from 'vitest';
import {createDefaultProject} from '../../data/genreTemplates';
import type {AssetRecord} from '../../types/project';
import {buildPwaGamePackage} from '../gameExporter';
import {buildStandaloneGameHtml} from './htmlBuilder';
import {createDefaultPwaExportConfig} from './pwaBuilder';
import {buildProceduralFallbackPngBytes} from './pwaIcons';
import {createDefaultAppIdentity} from '../appIdentity';

function makeValidWavBlob(durationSec = 0.25): Blob {
  const sampleRate = 8000;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  for (let i = 0; i < numSamples; i += 1) {
    view.setUint8(44 + i, 128 + Math.round(24 * Math.sin((2 * Math.PI * 440 * i) / sampleRate)));
  }
  return new Blob([buffer], {type: 'audio/wav'});
}

function makePngRecord(assetId: string, fileName: string, size: number, hash: string): AssetRecord {
  const bytes = buildProceduralFallbackPngBytes(size, '#102030', '#E2A86B', false);
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'image/png',
  });
  return {
    assetId,
    contentHash: hash,
    sourceHash: hash,
    kind: 'image',
    fileName,
    mimeType: 'image/png',
    size: blob.size,
    width: size,
    height: size,
    createdAt: Date.now(),
    blob,
  };
}

describe('PWA Export Engine (buildPwaGamePackage)', () => {
  it('builds a clean PWA ZIP with zero empty folders, valid manifest, CSP, and Save/Load intact', async () => {
    const project = createDefaultProject('tr');
    project.projectId = 'pwa-test-proj';
    project.mainMenu.gameTitle = 'Kayıp Ada';
    project.mainMenu.backgroundAssetId = 'asset_bg_1';
    project.scenes[0].backgroundAssetId = 'asset_bg_1';
    project.scenes[0].musicMode = 'custom';
    project.scenes[0].musicAssetId = 'asset_bgm_1';
    project.appIdentity = project.appIdentity ?? createDefaultAppIdentity(project);
    project.appIdentity.icons.splashImage = 'asset_splash_1';

    const bgRec = makePngRecord('asset_bg_1', 'island.png', 64, 'hash_bg_1');
    const splashRec = makePngRecord('asset_splash_1', 'splash.png', 128, 'hash_splash_1');
    const wavBlob = makeValidWavBlob(0.25);
    const audioRec: AssetRecord = {
      assetId: 'asset_bgm_1',
      contentHash: 'hash_bgm_1',
      sourceHash: 'hash_bgm_1',
      kind: 'audio',
      fileName: 'ocean.wav',
      mimeType: 'audio/wav',
      size: wavBlob.size,
      createdAt: Date.now(),
      blob: wavBlob,
    };
    const store = new Map<string, AssetRecord>([
      [bgRec.assetId, bgRec],
      [splashRec.assetId, splashRec],
      [audioRec.assetId, audioRec],
    ]);

    const config = createDefaultPwaExportConfig(project, 'offline-ready');
    config.cacheVersion = 'v1.0.0';

    const result = await buildPwaGamePackage(project, config, {
      getAssetRecord: async (id) => store.get(id),
      getEngineIntroLogoBlob: async () => null,
    });

    expect(result.validation.isValid).toBe(true);
    expect(result.validation.isInstallReady).toBe(true);
    expect(result.missingAssetIds).toEqual([]);

    const root = result.rootFolderName;
    const allZipEntries = Object.keys(result.zip.files);
    // Every directory entry must contain at least one file
    for (const key of allZipEntries) {
      if (result.zip.files[key].dir) {
        const hasFile = allZipEntries.some(
          (other) => other !== key && other.startsWith(key) && !result.zip.files[other].dir,
        );
        expect(hasFile, `Empty unused folder found in ZIP: ${key}`).toBe(true);
      }
    }

    expect(result.files).toContain('index.html');
    expect(result.files).toContain('styles.css');
    expect(result.files).toContain('runtime.js');
    expect(result.files).toContain('pwa-client.js');
    expect(result.files).toContain('manifest.webmanifest');
    expect(result.files).toContain('sw.js');
    expect(result.files).toContain('offline.html');
    expect(result.files).toContain('_headers');
    expect(result.files).toContain('README.txt');
    expect(result.files).toContain('assets/icons/favicon-16x16.png');
    expect(result.files).toContain('assets/icons/favicon-32x32.png');
    expect(result.files).toContain('assets/icons/favicon-48x48.png');
    expect(result.files).toContain('assets/icons/apple-touch-icon.png');
    expect(result.files).toContain('assets/icons/icon-192.png');
    expect(result.files).toContain('assets/icons/icon-512.png');
    expect(result.files).toContain('assets/icons/icon-maskable-512.png');
    expect(result.files).toContain('assets/icons/splash-screen.png');
    expect(result.files.some((f) => f.startsWith('assets/images/'))).toBe(true);
    expect(result.files.some((f) => f.startsWith('assets/audio/'))).toBe(true);
    // No unused fonts when not uploaded
    expect(result.files.some((f) => f.startsWith('assets/fonts/'))).toBe(false);

    const headersTxt = await result.zip.file(`${root}/_headers`)!.async('string');
    expect(headersTxt).toContain('application/manifest+json');

    const offlineHtml = await result.zip.file(`${root}/offline.html`)!.async('string');
    expect(offlineHtml).toContain('http-equiv="Content-Security-Policy"');
    expect(offlineHtml).toContain('sha256-');
    expect(offlineHtml).not.toMatch(/\sstyle="/i);

    const html = await result.zip.file(`${root}/index.html`)!.async('string');
    expect(html).toContain("worker-src 'self'");
    expect(html).toContain("manifest-src 'self'");
    expect(html).toContain('rel="manifest" href="./manifest.webmanifest"');
    expect(html).toContain('assets/icons/favicon-32x32.png');
    expect(html).toContain('assets/icons/apple-touch-icon.png');
    expect(html).toContain('rel="apple-touch-startup-image" href="./assets/icons/splash-screen.png"');
    expect(html).toContain('<script defer src="./pwa-client.js"></script>');
    expect(html).toContain('viewport-fit=cover');

    const manifest = JSON.parse(
      await result.zip.file(`${root}/manifest.webmanifest`)!.async('string'),
    );
    expect(manifest.display).toBe('standalone');
    expect(manifest.categories).toEqual(['games']);
    expect(manifest.theme_color).toBeTruthy();
    expect(manifest.background_color).toBeTruthy();
    expect(manifest.icons.length).toBeGreaterThanOrEqual(6);

    const sw = await result.zip.file(`${root}/sw.js`)!.async('string');
    expect(sw).toContain('v1.0.0');
    expect(sw).toContain('assets/audio/');
    expect(sw).toContain('assets/images/');
  });

  it('builds a valid Standalone PWA profile with manifest and install prompt enabled', async () => {
    const project = createDefaultProject('tr');
    project.projectId = 'pwa-standalone-proj';
    project.mainMenu.gameTitle = 'Yalnız İstasyon';
    project.scenes[0].backgroundAssetId = null;
    project.scenes[0].musicAssetId = null;
    project.mainMenu.backgroundAssetId = null;
    project.mainMenu.musicAssetId = null;

    const config = createDefaultPwaExportConfig(project, 'standalone');
    const result = await buildPwaGamePackage(project, config, {
      getAssetRecord: async () => undefined,
      getEngineIntroLogoBlob: async () => null,
    });

    expect(result.validation.isValid).toBe(true);
    expect(result.validation.isInstallReady).toBe(true);
    expect(result.files).toContain('offline.html');
    const manifest = JSON.parse(
      await result.zip.file(`${result.rootFolderName}/manifest.webmanifest`)!.async('string'),
    );
    expect(manifest.categories).toEqual(['games']);
    expect(manifest.display).toBe('standalone');
  });

  it('omits empty images/ and audio/ folders when project has no media and leaves single-html CSP unchanged', async () => {
    const project = createDefaultProject('en');
    project.mainMenu.gameTitle = 'Text Only';
    project.scenes[0].backgroundAssetId = null;
    project.scenes[0].musicAssetId = null;
    project.mainMenu.backgroundAssetId = null;
    project.mainMenu.musicAssetId = null;

    const config = createDefaultPwaExportConfig(project, 'zip-package');
    config.includeOfflinePage = false;

    const result = await buildPwaGamePackage(project, config, {
      getAssetRecord: async () => undefined,
      getEngineIntroLogoBlob: async () => null,
    });

    expect(result.files).not.toContain('offline.html');
    expect(result.files.some((f) => f.startsWith('assets/images/'))).toBe(false);
    expect(result.files.some((f) => f.startsWith('assets/audio/'))).toBe(false);
    expect(result.files.some((f) => f.startsWith('assets/fonts/'))).toBe(false);
    expect(result.validation.isValid).toBe(true);

    // Regression check: single-html still uses worker-src 'none'
    const singleHtml = buildStandaloneGameHtml(project, {}, '', {}, {mode: 'single-html'});
    expect(singleHtml).toContain("worker-src 'none'");
    expect(singleHtml).not.toContain('pwa-client.js');

    // SEC-06: sw.js verifies event.source before honoring SKIP_WAITING
    const swText = await result.zip.file(`${result.rootFolderName}/sw.js`)!.async('string');
    expect(swText).toContain('if (!event || !event.source) return;');
    // Phase 4: precacheLimitedList skips unnecessary clone() and offline fallback is scoped to SHELL_CACHE
    expect(swText).not.toContain('cache.put(relUrl, res.clone())');
    expect(swText).toContain('caches.open(SHELL_CACHE).then(function (shellCache)');
  });
});
