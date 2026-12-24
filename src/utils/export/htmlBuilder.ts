import type {TaleboundProject} from '../../types/project';
import {DEFAULT_GAME_FONT_FAMILY} from '../dialogueBoxStyle';
import {DITHER_PALETTES, normalizeVisualEffect} from '../ditherCatalog';
import {buildExportRuntimeScript} from '../exportRuntimeScript';
import {
  buildExportCspContent,
  computeCspSha256Source,
  isSafeRuntimeMediaUrl,
  sanitizeCssColor,
  sanitizeGameFontFamily,
} from '../exportSecurity';
import {normalizeLangCode, PRESET_GAME_LANGUAGES} from '../gameLanguages';
import {ENGINE_INTRO_DURATION_MS, ENGINE_INTRO_FADE_START_MS} from '../introSequence';
import {normalizeMenuHexColor} from '../menuButtonStyle';
import {getResolutionSpec} from '../resolution';
import {buildExportStylesheetCss, buildGoogleFontsHeadTags} from './exportStyles';
import type {BuildStandaloneHtmlOptions, EmbeddedAssetEntry} from './exportTypes';
import {
  buildFactoryMenuAliasesMap,
  EXPORT_RUNTIME_LABELS,
  resolveExportGameLanguage,
  resolveExportRuntimeLabels,
} from './runtimeLabels';
import {buildVnGameKey, resolveVnGameId, VN_GAME_VERSION_DEFAULT} from '../vnPlayerEngine';
import {sanitizeMenuLayout} from '../menuLayout';
import {isRtlLanguageCode} from '../gameLanguages';

const JSON_SCRIPT_ESCAPE_MAP: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeHtmlDoubleQuotedAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function safeJsonForHtmlScript(value: unknown): string {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (ch) => JSON_SCRIPT_ESCAPE_MAP[ch]);
}

const FORBIDDEN_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeRelativeAssetRef(rawHref: string | undefined, fallback: string): string {
  if (!rawHref || typeof rawHref !== 'string') return fallback;
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.length > 260) return fallback;
  if (
    /[\u0000-\u001f\u007f\\"'<>]/.test(trimmed) ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/') ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ||
    /(^|\/)\.\.(\/|$)/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

function sanitizeEmbeddedAssetsMap(
  rawMap: Record<string, EmbeddedAssetEntry>,
): Record<string, EmbeddedAssetEntry> {
  const safe: Record<string, EmbeddedAssetEntry> = {};
  for (const [id, entry] of Object.entries(rawMap || {})) {
    if (!id || FORBIDDEN_MAP_KEYS.has(id)) continue;
    if (!entry || typeof entry !== 'object') continue;
    if (!isSafeRuntimeMediaUrl(entry.url)) continue;
    safe[id] = {
      url: entry.url,
      pixelArt: Boolean(entry.pixelArt),
    };
  }
  return safe;
}

function sanitizeProcessedUrlsMap(
  rawMap: Record<string, string>,
): Record<string, string> {
  const safe: Record<string, string> = {};
  for (const [key, url] of Object.entries(rawMap || {})) {
    if (!key || FORBIDDEN_MAP_KEYS.has(key)) continue;
    if (isSafeRuntimeMediaUrl(url, 'image')) {
      safe[key] = url;
    }
  }
  return safe;
}

let cachedPalettesLookup: Record<string, string[]> | null = null;
function getPalettesLookup(): Record<string, string[]> {
  if (cachedPalettesLookup) return cachedPalettesLookup;
  const lookup: Record<string, string[]> = {};
  for (const p of DITHER_PALETTES) {
    lookup[p.id] = p.colors;
  }
  cachedPalettesLookup = lookup;
  return lookup;
}

interface CachedInlineBundle {
  inlineStyleBody: string;
  inlineScriptBody: string;
  inlineStyleShaSource: string;
  inlineScriptShaSource: string;
}

let cachedInlineBundle: CachedInlineBundle | null = null;

function getInlineBundle(): CachedInlineBundle {
  if (cachedInlineBundle) return cachedInlineBundle;
  const inlineStyleBody = `\n${buildExportStylesheetCss()}\n  `;
  const inlineScriptBody = `\n${buildExportRuntimeScript()}\n  `;
  cachedInlineBundle = {
    inlineStyleBody,
    inlineScriptBody,
    inlineStyleShaSource: computeCspSha256Source(inlineStyleBody),
    inlineScriptShaSource: computeCspSha256Source(inlineScriptBody),
  };
  return cachedInlineBundle;
}

export function buildStandaloneGameHtml(
  project: TaleboundProject,
  assetsMap: Record<string, EmbeddedAssetEntry>,
  engineLogoSrc = '',
  processedUrlsMap: Record<string, string> = {},
  options?: BuildStandaloneHtmlOptions,
): string {
  const mode =
    options?.mode === 'pwa-package'
      ? 'pwa-package'
      : options?.mode === 'zip-package'
        ? 'zip-package'
        : 'single-html';
  const offlineStrict = Boolean(options?.offlineStrict);
  const gameLang = resolveExportGameLanguage(project.gameLanguage, project.additionalLanguages);
  const isRtl = isRtlLanguageCode(gameLang);
  const labels = resolveExportRuntimeLabels(gameLang);
  const resSpec = getResolutionSpec(project.resolution);
  const title = escapeHtmlText(project.mainMenu.gameTitle.trim() || labels.defaultTitle);
  const primaryLangMeta =
    PRESET_GAME_LANGUAGES.find((lang) => lang.code === gameLang) ?? {
      code: gameLang,
      name: gameLang.toUpperCase(),
    };
  const seenLangs = new Set<string>([primaryLangMeta.code]);
  const allLanguages = [primaryLangMeta];
  for (const item of project.additionalLanguages ?? []) {
    const code = normalizeLangCode(item.code);
    if (!code || seenLangs.has(code)) continue;
    seenLangs.add(code);
    allLanguages.push({
      code,
      name: item.name.trim() || code.toUpperCase(),
    });
  }

  const labelsByLang: Record<string, unknown> = {...EXPORT_RUNTIME_LABELS};
  for (const langObj of allLanguages) {
    if (!labelsByLang[langObj.code]) {
      labelsByLang[langObj.code] = resolveExportRuntimeLabels(langObj.code);
    }
  }

  const safeTheme = {
    ...project.theme,
    fontFamily: sanitizeGameFontFamily(project.theme?.fontFamily, DEFAULT_GAME_FONT_FAMILY),
    dialogueBgColor: sanitizeCssColor(project.theme?.dialogueBgColor, '#0D111D'),
    borderColor: sanitizeCssColor(project.theme?.borderColor, '#64748B'),
    textColor: sanitizeCssColor(project.theme?.textColor, '#F1F5F9'),
    accentColor: sanitizeCssColor(project.theme?.accentColor, '#F5B041'),
    dialogueOpacity:
      typeof project.theme?.dialogueOpacity === 'number' &&
      Number.isFinite(project.theme.dialogueOpacity)
        ? Math.max(0.1, Math.min(1, project.theme.dialogueOpacity))
        : 0.9,
  };

  const normalizedMainMenu = {
    ...project.mainMenu,
    buttonBgColor: normalizeMenuHexColor(project.mainMenu.buttonBgColor),
    buttonTextColor: normalizeMenuHexColor(project.mainMenu.buttonTextColor),
    buttonBorderColor: normalizeMenuHexColor(project.mainMenu.buttonBorderColor),
    buttonHoverBgColor: normalizeMenuHexColor(project.mainMenu.buttonHoverBgColor),
    buttonHoverTextColor: normalizeMenuHexColor(project.mainMenu.buttonHoverTextColor),
    buttonHoverBorderColor: normalizeMenuHexColor(project.mainMenu.buttonHoverBorderColor),
    backgroundEffect: project.mainMenu.backgroundEffect
      ? normalizeVisualEffect(project.mainMenu.backgroundEffect)
      : undefined,
  };
  const normalizedScenes = project.scenes.map((sc) => ({
    ...sc,
    backgroundEffect: sc.backgroundEffect
      ? normalizeVisualEffect(sc.backgroundEffect)
      : undefined,
    characters: sc.characters.map((ch) => ({
      ...ch,
      effect: ch.effect ? normalizeVisualEffect(ch.effect) : undefined,
    })),
  }));

  const safeAssetsMap = sanitizeEmbeddedAssetsMap(assetsMap);
  const safeProcessedUrlsMap = sanitizeProcessedUrlsMap(processedUrlsMap);
  const safeEngineLogoSrc = isSafeRuntimeMediaUrl(engineLogoSrc, 'image') ? engineLogoSrc : '';
  const safeGameKey = buildVnGameKey(project.mainMenu.gameTitle, project.scenes[0]?.id);
  const safeGameId = resolveVnGameId(project, safeGameKey);
  const safeMenuLayout = project.mainMenu.menuLayout
    ? sanitizeMenuLayout(project.mainMenu.menuLayout)
    : null;
  const galleryAssets = Object.keys(safeAssetsMap)
    .filter((assetId) => {
      const url = safeAssetsMap[assetId]?.url || '';
      if (/^data:audio\//i.test(url)) return false;
      if (/\.(mp3|wav|ogg|m4a|aac|flac|opus)(\?|$)/i.test(url)) return false;
      if (assetId === project.mainMenu.musicAssetId) return false;
      if (project.scenes.some((sc) => sc.musicAssetId === assetId)) return false;
      return true;
    })
    .map((assetId, idx) => ({
      id: assetId,
      label: `#${idx + 1}`,
    }));

  const payloadJson = safeJsonForHtmlScript({
    gameKey: safeGameKey,
    gameId: safeGameId,
    gameVersion: VN_GAME_VERSION_DEFAULT,
    resolution: resSpec,
    gameLanguage: gameLang,
    languages: allLanguages,
    languageSwitcherLayout: project.languageSwitcherLayout === 'dropdown' ? 'dropdown' : 'buttons',
    audioSettings: project.audioSettings ?? {muted: false, volume: 80},
    theme: safeTheme,
    mainMenu: normalizedMainMenu,
    menuLayout: safeMenuLayout,
    galleryAssets,
    scenes: normalizedScenes,
    assets: safeAssetsMap,
    processedUrls: safeProcessedUrlsMap,
    palettes: getPalettesLookup(),
    labels,
    labelsByLang,
    factoryAliases: buildFactoryMenuAliasesMap(),
    engineLogoSrc: safeEngineLogoSrc,
    engineIntroDurationMs: ENGINE_INTRO_DURATION_MS,
    engineIntroFadeStartMs: ENGINE_INTRO_FADE_START_MS,
  });

  const fontHeadTags = buildGoogleFontsHeadTags(safeTheme.fontFamily, {offlineStrict});
  const allowGoogleFonts = fontHeadTags.length > 0;
  const htmlDirAttr = isRtl ? ' dir="rtl"' : '';

  if (mode === 'zip-package' || mode === 'pwa-package') {
    const cssHref = escapeHtmlText(sanitizeRelativeAssetRef(options?.externalCssHref, './styles.css'));
    const scriptSrc = escapeHtmlText(sanitizeRelativeAssetRef(options?.externalScriptSrc, './runtime.js'));
    const cspContent = escapeHtmlDoubleQuotedAttr(
      buildExportCspContent({
        mode,
        allowGoogleFonts,
      }),
    );

    const pwaMetaTags: string[] = [];
    let pwaClientTag = '';
    if (mode === 'pwa-package' && options?.pwa) {
      const pwa = options.pwa;
      const manifestHref = escapeHtmlDoubleQuotedAttr(
        sanitizeRelativeAssetRef(pwa.manifestHref, './manifest.webmanifest'),
      );
      const clientSrc = escapeHtmlDoubleQuotedAttr(
        sanitizeRelativeAssetRef(pwa.pwaClientScriptSrc, './pwa-client.js'),
      );
      const safeThemeHex = escapeHtmlDoubleQuotedAttr(sanitizeCssColor(pwa.themeColor, '#0F172A'));
      const appleTitle = escapeHtmlDoubleQuotedAttr(pwa.appleTitle || title);

      pwaMetaTags.push(`  <meta name="theme-color" content="${safeThemeHex}" />`);
      pwaMetaTags.push(`  <meta name="mobile-web-app-capable" content="yes" />`);
      pwaMetaTags.push(`  <meta name="apple-mobile-web-app-capable" content="yes" />`);
      pwaMetaTags.push(`  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`);
      pwaMetaTags.push(`  <meta name="apple-mobile-web-app-title" content="${appleTitle}" />`);
      pwaMetaTags.push(`  <link rel="manifest" href="${manifestHref}" />`);
      if (pwa.favicon16Href) {
        const href = escapeHtmlDoubleQuotedAttr(sanitizeRelativeAssetRef(pwa.favicon16Href, './assets/icons/favicon-16x16.png'));
        pwaMetaTags.push(`  <link rel="icon" type="image/png" sizes="16x16" href="${href}" />`);
      }
      if (pwa.favicon32Href) {
        const href = escapeHtmlDoubleQuotedAttr(sanitizeRelativeAssetRef(pwa.favicon32Href, './assets/icons/favicon-32x32.png'));
        pwaMetaTags.push(`  <link rel="icon" type="image/png" sizes="32x32" href="${href}" />`);
      }
      if (pwa.favicon48Href) {
        const href = escapeHtmlDoubleQuotedAttr(sanitizeRelativeAssetRef(pwa.favicon48Href, './assets/icons/favicon-48x48.png'));
        pwaMetaTags.push(`  <link rel="icon" type="image/png" sizes="48x48" href="${href}" />`);
      }
      if (pwa.appleTouchIconHref) {
        const href = escapeHtmlDoubleQuotedAttr(sanitizeRelativeAssetRef(pwa.appleTouchIconHref, './assets/icons/apple-touch-icon.png'));
        pwaMetaTags.push(`  <link rel="apple-touch-icon" sizes="180x180" href="${href}" />`);
      }
      if (pwa.splashImageHref) {
        const href = escapeHtmlDoubleQuotedAttr(sanitizeRelativeAssetRef(pwa.splashImageHref, './assets/icons/splash-screen.png'));
        pwaMetaTags.push(`  <link rel="apple-touch-startup-image" href="${href}" />`);
      }
      pwaClientTag = `\n  <script defer src="${clientSrc}"></script>`;
    }

    const viewportContent =
      mode === 'pwa-package'
        ? 'width=device-width, initial-scale=1.0, viewport-fit=cover'
        : 'width=device-width, initial-scale=1.0';

    return `<!doctype html>
<html lang="${escapeHtmlDoubleQuotedAttr(gameLang)}"${htmlDirAttr}>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="${viewportContent}" />
  <meta http-equiv="Content-Security-Policy" content="${cspContent}" />
  <title>${title}</title>
${pwaMetaTags.length > 0 ? `${pwaMetaTags.join('\n')}\n` : ''}${fontHeadTags ? `${fontHeadTags}\n` : ''}  <link rel="stylesheet" href="${cssHref}" />
</head>
<body>
  <div id="viewport" class="viewport"${htmlDirAttr}>
    <div id="stage-frame" class="stage-frame">
      <div id="stage" class="stage"${htmlDirAttr}></div>
    </div>
  </div>
  <audio id="bgm" loop></audio>
  <script id="talebound-data" type="application/json">${payloadJson}</script>
  <script defer src="${scriptSrc}"></script>${pwaClientTag}
</body>
</html>`;
  }

  const {
    inlineStyleBody,
    inlineScriptBody,
    inlineStyleShaSource,
    inlineScriptShaSource,
  } = getInlineBundle();
  const cspContent = escapeHtmlDoubleQuotedAttr(
    buildExportCspContent({
      mode: 'single-html',
      allowGoogleFonts,
      inlineStyleShaSource,
      inlineScriptShaSource,
    }),
  );

  return `<!doctype html>
<html lang="${escapeHtmlDoubleQuotedAttr(gameLang)}"${htmlDirAttr}>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${cspContent}" />
  <title>${title}</title>
${fontHeadTags ? `${fontHeadTags}\n` : ''}  <style>${inlineStyleBody}</style>
</head>
<body>
  <div id="viewport" class="viewport"${htmlDirAttr}>
    <div id="stage-frame" class="stage-frame">
      <div id="stage" class="stage"${htmlDirAttr}></div>
    </div>
  </div>
  <audio id="bgm" loop></audio>
  <script id="talebound-data" type="application/json">${payloadJson}</script>
  <script>${inlineScriptBody}</script>
</body>
</html>`;
}
