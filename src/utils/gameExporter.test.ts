import {describe, expect, it} from 'vitest';
import JSZip from 'jszip';
import {createDefaultCharacter, createDefaultProject} from '../data/genreTemplates';
import {sanitizeExternalUrl} from '../data/aboutDefaults';
import type {AssetRecord, LanguageCode} from '../types/project';
import {
  buildExportStylesheetCss,
  buildGoogleFontsHeadTags,
  buildStandaloneGameHtml,
  exportSingleHtmlGame,
  sanitizeZipAssetFileName,
  slugifyGameTitle,
  verifyExportPackageIntegrity,
} from './gameExporter';
import {buildExportRuntimeScript} from './exportRuntimeScript';
import {
  computeCspSha256Source,
  isSafeRuntimeMediaUrl,
  sanitizeCssColor,
  sanitizeGameFontFamily,
} from './exportSecurity';

const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

interface EmbeddedExportPayload {
  gameLanguage: string;
  theme: {
    fontFamily: string;
    dialogueBgColor: string;
    borderColor: string;
    textColor: string;
    accentColor: string;
  };
  assets: Record<string, {url: string; pixelArt: boolean}>;
  processedUrls: Record<string, string>;
  engineLogoSrc: string;
  labels: {
    settingsTitle: string;
    homeBtn: string;
    replayBtn: string;
    defaultTitle: string;
  };
  mainMenu: {
    gameTitle: string;
    buttonBgColor: string;
  };
  scenes: Array<{
    speakerName: string;
    dialogueText: string;
  }>;
}

function extractEmbeddedPayload(html: string): {rawJson: string; data: EmbeddedExportPayload} {
  const match = /<script id="talebound-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
    html,
  );
  if (!match) {
    throw new Error('talebound-data script tag not found in generated HTML');
  }
  const rawJson = match[1];
  return {
    rawJson,
    data: JSON.parse(rawJson) as EmbeddedExportPayload,
  };
}

function extractCspMeta(html: string): string {
  const match = /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i.exec(html);
  if (!match) {
    throw new Error('CSP meta tag not found');
  }
  return match[1];
}

describe('gameExporter buildStandaloneGameHtml & fonts', () => {
  it('sets matching <html lang> and runtime labels for tr, en, es, fr, ja without silent tr fallback', () => {
    const cases: Array<{
      lang: string;
      expectedSettingsTitle: string;
      expectedHomeBtn: string;
    }> = [
      {lang: 'tr', expectedSettingsTitle: 'Ayarlar', expectedHomeBtn: 'Ana Menü'},
      {lang: 'en', expectedSettingsTitle: 'Settings', expectedHomeBtn: 'Main Menu'},
      {lang: 'es', expectedSettingsTitle: 'Ajustes', expectedHomeBtn: 'Menú principal'},
      {lang: 'fr', expectedSettingsTitle: 'Paramètres', expectedHomeBtn: 'Menu principal'},
      {lang: 'ja', expectedSettingsTitle: '設定', expectedHomeBtn: 'メインメニュー'},
    ];

    for (const tc of cases) {
      const project = createDefaultProject('tr');
      project.gameLanguage = tc.lang as unknown as LanguageCode;

      const html = buildStandaloneGameHtml(project, {});
      expect(html).toContain(`<html lang="${tc.lang}">`);

      const {data} = extractEmbeddedPayload(html);
      expect(data.gameLanguage).toBe(tc.lang);
      expect(data.labels.settingsTitle).toBe(tc.expectedSettingsTitle);
      expect(data.labels.homeBtn).toBe(tc.expectedHomeBtn);
    }
  });

  it('falls back safely to Turkish for unknown gameLanguage codes', () => {
    const project = createDefaultProject('tr');
    project.gameLanguage = 'zz-unknown' as unknown as LanguageCode;

    const html = buildStandaloneGameHtml(project, {});
    expect(html).toContain('<html lang="tr">');

    const {data} = extractEmbeddedPayload(html);
    expect(data.gameLanguage).toBe('tr');
    expect(data.labels.settingsTitle).toBe('Ayarlar');
    expect(data.labels.homeBtn).toBe('Ana Menü');
  });

  it('escapes XSS payloads in title, speaker, dialogue, choices, character, and credits without script breakout', () => {
    const xssTitle = 'Evil </script><script>alert(1)</script> & "Title"';
    const xssDialogue = 'Hello </script><script>alert("xss")</script> <img src=x onerror=alert(1)>';
    const xssSpeaker = '<script>alert(2)</script>';
    const xssChoice = 'Go </script><svg onload=alert(3)>';
    const xssCharName = '<img src=x onerror=window.__xss=1>';
    const xssCredits = '</script><script>window.__xss=99</script>';

    const project = createDefaultProject('en');
    project.mainMenu.gameTitle = xssTitle;
    project.mainMenu.gameSubtitle = '<svg onload=alert(4)>';
    project.mainMenu.creditsAuthorText = xssCredits;
    project.scenes[0].title = '<script>bad</script>';
    project.scenes[0].speakerName = xssSpeaker;
    project.scenes[0].dialogueText = xssDialogue;
    project.scenes[0].characters = [{...createDefaultCharacter(1, 'en'), name: xssCharName}];
    project.scenes[0].choices = [{id: 'c1', label: xssChoice, targetSceneId: null}];

    const html = buildStandaloneGameHtml(project, {});

    // Title tag must HTML-escape <, >, &, quotes
    const titleMatch = /<title>([\s\S]*?)<\/title>/.exec(html);
    expect(titleMatch).not.toBeNull();
    expect(titleMatch?.[1]).not.toContain('<script>');
    expect(titleMatch?.[1]).not.toContain('</script>');
    expect(titleMatch?.[1]).toContain('&lt;/script&gt;&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(titleMatch?.[1]).toContain('&amp;');

    // Embedded JSON script must never allow a raw </script> breakout
    const {rawJson, data} = extractEmbeddedPayload(html);
    expect(rawJson).not.toContain('</script>');
    expect(rawJson).not.toContain('<script>');
    expect(rawJson).toContain('\\u003c');
    expect(rawJson).toContain('\\u003e');
    expect(rawJson).toContain('\\u0026');

    // Parsed JSON preserves authored plain strings safely
    expect(data.mainMenu.gameTitle).toBe(xssTitle);
    expect(data.scenes[0].speakerName).toBe(xssSpeaker);
    expect(data.scenes[0].dialogueText).toBe(xssDialogue);
  });

  it('includes only the active Google Font and emits no font tags for system fonts or strict offline mode', () => {
    const loraTags = buildGoogleFontsHeadTags('Lora');
    expect(loraTags).toContain('family=Lora:wght@400;600;700');
    expect(loraTags).not.toContain('Pixelify+Sans');
    expect(loraTags).not.toContain('JetBrains+Mono');

    expect(buildGoogleFontsHeadTags('Georgia')).toBe('');
    expect(buildGoogleFontsHeadTags('Arial')).toBe('');
    expect(buildGoogleFontsHeadTags('Lora', {offlineStrict: true})).toBe('');

    const projectWithLora = createDefaultProject('en');
    projectWithLora.theme.fontFamily = 'Lora';
    const htmlWithLora = buildStandaloneGameHtml(projectWithLora, {});
    expect(htmlWithLora).toContain('https://fonts.googleapis.com/css2?family=Lora:wght@400;600;700&display=swap');
    expect(htmlWithLora).not.toContain('Pixelify+Sans');

    const htmlStrictOffline = buildStandaloneGameHtml(projectWithLora, {}, '', {}, {offlineStrict: true});
    expect(htmlStrictOffline).not.toContain('fonts.googleapis.com');
    expect(htmlStrictOffline).not.toContain('fonts.gstatic.com');
    const strictCsp = extractCspMeta(htmlStrictOffline);
    expect(strictCsp).not.toContain('fonts.googleapis.com');
    expect(strictCsp).not.toContain('fonts.gstatic.com');
    expect(strictCsp).toContain("connect-src 'none'");

    const projectWithSystemFont = createDefaultProject('en');
    projectWithSystemFont.theme.fontFamily = 'Georgia';
    const htmlWithSystemFont = buildStandaloneGameHtml(projectWithSystemFont, {});
    expect(htmlWithSystemFont).not.toContain('fonts.googleapis.com');
  });

  it('sanitizes injected CSS colors, font families, and unsafe media URLs before embedding', () => {
    expect(sanitizeCssColor('#000; background: url(https://evil.test)', '#111111')).toBe('#111111');
    expect(sanitizeCssColor('expression(alert(1))', '#111111')).toBe('#111111');
    expect(sanitizeCssColor('rgba(10, 20, 30, 0.75)', '#111111')).toBe('rgba(10, 20, 30, 0.75)');
    expect(sanitizeGameFontFamily('Lora; body{display:none}', 'Pixelify Sans')).toBe('Pixelify Sans');
    expect(sanitizeGameFontFamily('lora', 'Pixelify Sans')).toBe('Lora');

    expect(isSafeRuntimeMediaUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeRuntimeMediaUrl('https://evil.example/a.png', 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl('data:image/svg+xml;base64,PHN2Zy8+', 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl('assets/../secret.png', 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl('assets/bg.png?foo=bar#hash', 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl(VALID_PNG_DATA_URL, 'image')).toBe(true);
    expect(isSafeRuntimeMediaUrl('assets/bg_1.png', 'image')).toBe(true);

    const project = createDefaultProject('en');
    project.theme.fontFamily = 'BadFont; url(https://evil.test)';
    project.theme.dialogueBgColor = '#111; color: red';
    project.theme.accentColor = 'expression(alert(1))';
    project.mainMenu.buttonBgColor = 'javascript:alert(1)';

    const html = buildStandaloneGameHtml(
      project,
      {
        safe_bg: {url: VALID_PNG_DATA_URL, pixelArt: false},
        evil_js: {url: 'javascript:alert(1)', pixelArt: false},
        evil_svg: {url: 'data:image/svg+xml;base64,PHN2Zy8+', pixelArt: false},
        evil_trav: {url: 'assets/../secret.png', pixelArt: false},
      },
      'https://evil.test/logo.png',
      {
        fx_evil: 'javascript:alert(1)',
        fx_ok: 'assets/fx_1.png',
      },
    );

    const {data} = extractEmbeddedPayload(html);
    expect(data.theme.fontFamily).toBe('Pixelify Sans');
    expect(data.theme.dialogueBgColor).toBe('#0D111D');
    expect(data.theme.accentColor).toBe('#F5B041');
    expect(data.mainMenu.buttonBgColor).toBe('');
    expect(data.engineLogoSrc).toBe('');
    expect(data.assets.safe_bg.url).toBe(VALID_PNG_DATA_URL);
    expect(data.assets.evil_js).toBeUndefined();
    expect(data.assets.evil_svg).toBeUndefined();
    expect(data.assets.evil_trav).toBeUndefined();
    expect(data.processedUrls.fx_ok).toBe('assets/fx_1.png');
    expect(data.processedUrls.fx_evil).toBeUndefined();
  });

  it('emits strict SHA-256 CSP for Single HTML and self-only CSP + classic external assets for ZIP', async () => {
    const project = createDefaultProject('tr');
    project.theme.fontFamily = 'Lora';

    // Single HTML mode
    const singleHtml = buildStandaloneGameHtml(project, {});
    const singleCsp = extractCspMeta(singleHtml);
    expect(singleCsp).not.toContain("'unsafe-inline'");
    expect(singleCsp).not.toContain("'unsafe-eval'");
    expect(singleCsp).toContain("default-src 'none'");
    expect(singleCsp).toContain("object-src 'none'");

    const styleMatch = /<style>([\s\S]*?)<\/style>/.exec(singleHtml);
    const scriptMatches = Array.from(singleHtml.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g));
    const runtimeScriptTag = scriptMatches.find((m) => !m[0].includes('type="application/json"'));
    expect(styleMatch).not.toBeNull();
    expect(runtimeScriptTag).toBeDefined();

    const styleHash = computeCspSha256Source(styleMatch![1]);
    const scriptHash = computeCspSha256Source(runtimeScriptTag![1]);
    expect(singleCsp).toContain(`script-src ${scriptHash}`);
    expect(singleCsp).toContain(`style-src ${styleHash}`);

    // ZIP package mode
    const zipHtml = buildStandaloneGameHtml(
      project,
      {a1: {url: 'assets/bg_test.png', pixelArt: false}},
      '',
      {},
      {mode: 'zip-package', externalCssHref: './styles.css', externalScriptSrc: './runtime.js'},
    );
    const zipCsp = extractCspMeta(zipHtml);
    expect(zipCsp).toContain("script-src 'self'");
    expect(zipCsp).toContain("style-src 'self'");
    expect(zipCsp).not.toContain("'unsafe-inline'");
    expect(zipCsp).not.toContain("'unsafe-eval'");
    expect(zipHtml).toContain('<link rel="stylesheet" href="./styles.css" />');
    expect(zipHtml).toContain('<script defer src="./runtime.js"></script>');
    expect(zipHtml).not.toContain('<style>');

    // Verify integrity gate passes valid ZIP & rejects tampered ZIP
    const validZip = new JSZip();
    const cssText = buildExportStylesheetCss();
    const runtimeJs = buildExportRuntimeScript();
    validZip.file('index.html', zipHtml);
    validZip.file('styles.css', cssText);
    validZip.file('runtime.js', runtimeJs);
    validZip.file('assets/bg_test.png', new Uint8Array([1, 2, 3]));

    expect(() =>
      verifyExportPackageIntegrity({
        mode: 'zip-package',
        html: zipHtml,
        runtimeJs,
        stylesCss: cssText,
        assetsMap: {a1: {url: 'assets/bg_test.png', pixelArt: false}},
        processedUrlsMap: {},
        engineLogoSrc: '',
        zip: validZip,
        missingAssetIds: [],
      }),
    ).not.toThrow();

    // Missing asset in ZIP should throw
    validZip.remove('assets/bg_test.png');
    expect(() =>
      verifyExportPackageIntegrity({
        mode: 'zip-package',
        html: zipHtml,
        runtimeJs,
        stylesCss: cssText,
        assetsMap: {a1: {url: 'assets/bg_test.png', pixelArt: false}},
        processedUrlsMap: {},
        engineLogoSrc: '',
        zip: validZip,
        missingAssetIds: [],
      }),
    ).toThrow(/eksik/i);

    // Stripped or unsafe-inline CSP must throw
    expect(() =>
      verifyExportPackageIntegrity({
        mode: 'single-html',
        html: singleHtml.replace("'sha256-", "'unsafe-inline' 'sha256-"),
        assetsMap: {},
        processedUrlsMap: {},
        engineLogoSrc: '',
        missingAssetIds: [],
      }),
    ).toThrow(/CSP/i);

    // strictMissingAssets blocks export when assets are missing
    expect(() =>
      verifyExportPackageIntegrity({
        mode: 'single-html',
        html: singleHtml,
        assetsMap: {},
        processedUrlsMap: {},
        engineLogoSrc: '',
        missingAssetIds: ['missing_1'],
        strictMissingAssets: true,
      }),
    ).toThrow(/eksik medya/i);
  });

  it('preserves Unicode (Turkish/Japanese) download titles, deduplicates ZIP asset paths, and sanitizes URL-breaking chars', () => {
    expect(slugifyGameTitle('Çalışma & Günlük! <Test>', 'fallback')).toBe('Çalışma-Günlük!-Test');
    expect(slugifyGameTitle('桜の物語・第一幕?v=1', 'fallback')).toBe('桜の物語・第一幕-v=1');
    expect(slugifyGameTitle('CON', 'fallback')).toBe('fallback');

    const usedPaths = new Set<string>();
    const rec1 = {
      assetId: 'asset_abcdef12',
      kind: 'image',
      fileName: 'Sahne #1?günlük%test.png',
      mimeType: 'image/png',
    } as AssetRecord;
    const rec2 = {
      assetId: 'asset_abcdef12',
      kind: 'image',
      fileName: 'Sahne #1?günlük%test.png',
      mimeType: 'image/png',
    } as AssetRecord;

    const out1 = sanitizeZipAssetFileName(rec1, usedPaths);
    const out2 = sanitizeZipAssetFileName(rec2, usedPaths);
    expect(out1).not.toBe(out2);
    expect(out1).not.toMatch(/[?#%\\]/);
    expect(out2).toMatch(/_2\.png$/);
    expect(isSafeRuntimeMediaUrl(`assets/${out1}`, 'image')).toBe(true);
    expect(isSafeRuntimeMediaUrl(`assets/${out2}`, 'image')).toBe(true);
  });

  it('sanitizes About & Contact external social URLs against javascript:, data:, and credentials', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeExternalUrl('https://user:pass@evil.example/a')).toBe('');
    expect(sanitizeExternalUrl('https://github.com/antrikotveguller')).toBe(
      'https://github.com/antrikotveguller',
    );
    expect(sanitizeExternalUrl('antrikotveguller@gmail.com')).toBe(
      'mailto:antrikotveguller@gmail.com',
    );
  });

  it('validates multi-MB base64 data URLs cleanly and rejects trailing invalid chars', () => {
    const bigValid = `data:image/png;base64,${'QUJD'.repeat(250_000)}`; // ~1 MB
    expect(isSafeRuntimeMediaUrl(bigValid, 'image')).toBe(true);
    expect(isSafeRuntimeMediaUrl(`${bigValid}!`, 'image')).toBe(false);
    expect(isSafeRuntimeMediaUrl('data:image/png;base64,', 'image')).toBe(false);
  });

  it('rejects export immediately with AbortError when AbortSignal is already aborted', async () => {
    const project = createDefaultProject('tr');
    const controller = new AbortController();
    controller.abort();

    await expect(
      exportSingleHtmlGame(project, {signal: controller.signal}),
    ).rejects.toMatchObject({name: 'AbortError'});
  });

  it('embeds TaleBound intro logo/title in exported HTML & ZIP runtime without developer credit text', () => {
    const project = createDefaultProject('tr');
    const singleHtml = buildStandaloneGameHtml(project, {}, 'assets/talebound-logo.png');
    const zipHtml = buildStandaloneGameHtml(project, {}, 'assets/talebound-logo.png', {}, {mode: 'zip-package'});
    const runtimeJs = buildExportRuntimeScript();

    for (const content of [singleHtml, zipHtml, runtimeJs]) {
      expect(content).not.toContain('Developer: Arif Kılıç');
      expect(content).not.toContain('Google AI Studio');
    }
    expect(runtimeJs).toContain('tb-intro-screen');
    expect(runtimeJs).toContain('TaleBound');
  });
});

