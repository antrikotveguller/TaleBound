import JSZip from 'jszip';
import {describe, expect, it, vi} from 'vitest';
import {createDefaultProject} from '../../data/genreTemplates';
import type {AssetRecord} from '../../types/project';
import {DEFAULT_VISUAL_EFFECT, DITHER_PALETTES} from '../ditherCatalog';
import {buildExportRuntimeScript} from '../exportRuntimeScript';
import {
  collectEffectTaskAssetIds,
  fetchEngineIntroLogoBlob,
  sanitizeZipAssetFileName,
  throwIfExportAborted,
} from './assetProcessor';
import {verifyExportPackageIntegrity} from './exportIntegrity';
import {buildExportStylesheetCss, buildGoogleFontsHeadTags} from './exportStyles';
import {buildStandaloneGameHtml, safeJsonForHtmlScript} from './htmlBuilder';
import {
  buildFactoryMenuAliasesMap,
  EXPORT_RUNTIME_LABELS,
  getFallbackExportSlug,
  resolveExportGameLanguage,
} from './runtimeLabels';

describe('export modular decomposition', () => {
  it('runtimeLabels resolves languages, fallback slugs, and caches factory aliases', () => {
    expect(resolveExportGameLanguage('TR')).toBe('tr');
    expect(resolveExportGameLanguage('ja')).toBe('ja');
    expect(resolveExportGameLanguage('xx-unknown')).toBe('tr');
    expect(getFallbackExportSlug('tr')).toBe('talebound-oyunu');
    expect(getFallbackExportSlug('es')).toBe('juego-talebound');
    expect(getFallbackExportSlug('unknown')).toBe('talebound-oyunu');
    expect(EXPORT_RUNTIME_LABELS.tr.defaultTitle).toBeTruthy();

    const aliases1 = buildFactoryMenuAliasesMap();
    const aliases2 = buildFactoryMenuAliasesMap();
    expect(aliases1).toBe(aliases2);
    expect(aliases1.startButtonText.length).toBeGreaterThan(0);
  });

  it('exportStyles emits Google Font tags only for known web fonts in non-offline mode', () => {
    expect(buildGoogleFontsHeadTags('Pixelify Sans')).toContain('Pixelify+Sans');
    expect(buildGoogleFontsHeadTags('Pixelify Sans', {offlineStrict: true})).toBe('');
    expect(buildGoogleFontsHeadTags('Georgia')).toBe('');
    expect(buildExportStylesheetCss()).toContain('.stage-frame');
  });

  it('htmlBuilder escapes script-breaking chars and caches inline bundle SHA-256 CSP hashes', () => {
    const escaped = safeJsonForHtmlScript({t: '</script>&\u2028\u2029'});
    expect(escaped).not.toContain('</script>');
    expect(escaped).toContain('\\u003c/script\\u003e');
    expect(escaped).toContain('\\u0026');

    const project = createDefaultProject();
    const html1 = buildStandaloneGameHtml(project, {}, '', {}, {mode: 'single-html'});
    const html2 = buildStandaloneGameHtml(project, {}, '', {}, {mode: 'single-html'});
    expect(html1).toBe(html2);

    const cspMatch = /http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i.exec(html1);
    expect(cspMatch?.[1]).toContain('sha256-');
    expect(cspMatch?.[1]).not.toContain("'unsafe-inline'");
  });

  it('exportRuntimeScript assembles all sections once and returns the cached script string', () => {
    const s1 = buildExportRuntimeScript();
    const s2 = buildExportRuntimeScript();
    expect(s1).toBe(s2);
    expect(s1).toContain('TB_ALLOWED_FONTS');
    expect(s1).toContain('tbProcessDitherPixels');
    expect(s1).toContain('function resolveNextSceneAudio');
    expect(s1).toContain('function render()');
    expect(s1.length).toBeGreaterThan(50_000);
  });

  it('assetProcessor sanitizes ZIP filenames, collects effect asset IDs, and honors AbortSignal', () => {
    const rec: AssetRecord = {
      assetId: 'asset_image_abcdef123456',
      contentHash: 'abc',
      sourceHash: 'abc',
      kind: 'image',
      fileName: '../../evil name.png',
      mimeType: 'image/png',
      size: 100,
      blob: new Blob([new Uint8Array([1])], {type: 'image/png'}),
      createdAt: 0,
    };
    const used = new Set<string>();
    const first = sanitizeZipAssetFileName(rec, used);
    const second = sanitizeZipAssetFileName(rec, used);
    expect(first).not.toContain('..');
    expect(first).not.toContain('/');
    expect(second).not.toBe(first);

    const project = createDefaultProject();
    project.scenes[0].backgroundAssetId = 'asset_bg_fx';
    project.scenes[0].backgroundEffect = {
      ...DEFAULT_VISUAL_EFFECT,
      algorithm: 'bayer4x4',
      paletteId: DITHER_PALETTES[0].id,
      pixelSize: 2,
      ditherStrength: 0.7,
    };
    const ids = collectEffectTaskAssetIds(project);
    expect(ids.has('asset_bg_fx')).toBe(true);

    const controller = new AbortController();
    controller.abort();
    expect(() => throwIfExportAborted(controller.signal)).toThrow(/cancelled/i);
  });

  it('exportIntegrity verifies CSP, runtime markers, and rejects unsafe ZIP asset paths', () => {
    const project = createDefaultProject();
    const runtimeJs = buildExportRuntimeScript();
    const stylesCss = buildExportStylesheetCss();
    const html = buildStandaloneGameHtml(project, {}, '', {}, {mode: 'zip-package'});
    const zip = new JSZip();
    zip.file('index.html', html);
    zip.file('styles.css', stylesCss);
    zip.file('runtime.js', runtimeJs);

    expect(() =>
      verifyExportPackageIntegrity({
        mode: 'zip-package',
        html,
        runtimeJs,
        stylesCss,
        assetsMap: {},
        processedUrlsMap: {},
        engineLogoSrc: '',
        zip,
        missingAssetIds: [],
      }),
    ).not.toThrow();

    expect(() =>
      verifyExportPackageIntegrity({
        mode: 'zip-package',
        html,
        runtimeJs,
        stylesCss,
        assetsMap: {bad: {url: 'assets/../secret.png', pixelArt: false}},
        processedUrlsMap: {},
        engineLogoSrc: '',
        zip,
        missingAssetIds: [],
      }),
    ).toThrow(/Güvensiz|beklenen biçimde/i);
  });

  it('sanitizes externalCssHref/externalScriptSrc, strips prototype keys, and enforces required CSP directives', () => {
    const project = createDefaultProject();
    const pollutedAssets = JSON.parse(
      '{"__proto__":{"url":"assets/evil.png","pixelArt":false},"ok":{"url":"assets/ok.png","pixelArt":true}}',
    );
    const html = buildStandaloneGameHtml(project, pollutedAssets, '', {}, {
      mode: 'zip-package',
      externalCssHref: 'https://evil.example/a.css',
      externalScriptSrc: '//evil.example/b.js',
    });
    expect(html).toContain('href="./styles.css"');
    expect(html).toContain('src="./runtime.js"');
    expect(html).not.toContain('evil.example');
    expect(html).not.toContain('"__proto__"');
    expect(html).toContain('"ok"');

    const runtimeJs = buildExportRuntimeScript();
    const stylesCss = buildExportStylesheetCss();
    const weakenedHtml = html.replace("default-src 'none'; ", '');
    const zip = new JSZip();
    zip.file('index.html', weakenedHtml);
    zip.file('styles.css', stylesCss);
    zip.file('runtime.js', runtimeJs);

    expect(() =>
      verifyExportPackageIntegrity({
        mode: 'zip-package',
        html: weakenedHtml,
        runtimeJs,
        stylesCss,
        assetsMap: {},
        processedUrlsMap: {},
        engineLogoSrc: '',
        zip,
        missingAssetIds: [],
      }),
    ).toThrow(/CSP/i);
  });

  it('fetchEngineIntroLogoBlob rejects 200 OK SPA HTML fallbacks and resolves a genuine transparent PNG blob', async () => {
    const htmlFallbackFetch = vi.fn(async () => ({
      ok: true,
      headers: {
        get: (name: string) => (name.toLowerCase() === 'content-type' ? 'text/html; charset=utf-8' : null),
      },
      blob: async () => new Blob(['<!doctype html><html></html>'], {type: 'text/html'}),
    }));
    vi.stubGlobal('fetch', htmlFallbackFetch);

    try {
      const logoBlob = await fetchEngineIntroLogoBlob();
      expect(logoBlob).not.toBeNull();
      expect(logoBlob!.type).toBe('image/png');
      const header = new Uint8Array(await logoBlob!.slice(0, 8).arrayBuffer());
      expect(Array.from(header)).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
