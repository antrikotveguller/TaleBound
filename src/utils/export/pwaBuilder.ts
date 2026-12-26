import type {
  AppDisplayMode,
  AppOrientationMode,
  PwaExportConfig,
  PwaExportProfile,
  TaleboundProject,
} from '../../types/project';
import {
  APP_IDENTITY_LIMITS,
  DEFAULT_APP_BACKGROUND_COLOR,
  DEFAULT_APP_THEME_COLOR,
  createDefaultAppIdentity,
  isValidAppDisplayMode,
  isValidAppHexColor,
  isValidAppOrientation,
  normalizeAppHexColor,
  pickReadableForeground,
} from '../appIdentity';
import {
  buildExportCspContent,
  computeCspSha256Source,
  sanitizeUnicodeDownloadName,
} from '../exportSecurity';
import {buildVnGameKey} from '../vnPlayerEngine';

export interface PwaIconAssetEntry {
  /** Path relative to the game root inside the ZIP (e.g. `assets/icons/icon-192.png`). */
  path: string;
  width: number;
  height: number;
  mimeType: string;
  purpose: 'any' | 'maskable' | 'favicon' | 'apple-touch' | 'splash';
  source: 'uploaded' | 'derived-from-source' | 'derived-from-asset' | 'generated-default';
  hasSafeZonePadding?: boolean;
}

export interface PwaManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: 'any' | 'maskable';
}

export interface PwaWebAppManifest {
  id: string;
  name: string;
  short_name: string;
  description: string;
  lang: string;
  start_url: string;
  scope: string;
  display: AppDisplayMode;
  orientation: AppOrientationMode;
  theme_color: string;
  background_color: string;
  categories: string[];
  icons: PwaManifestIcon[];
}

export interface PwaValidationItem {
  code: string;
  severity: 'error' | 'warning';
  message: string;
  detail?: string;
}

export interface PwaValidationCheck {
  id:
    | 'manifest'
    | 'icons'
    | 'icon-sizes'
    | 'start-url'
    | 'scope'
    | 'service-worker'
    | 'sw-registration'
    | 'asset-paths'
    | 'offline-page'
    | 'cacheable-media'
    | 'save-load'
    | 'project-identity';
  passed: boolean;
  severity: 'error' | 'warning';
  label: string;
  detail: string;
}

export interface PwaValidationReport {
  isValid: boolean;
  isInstallReady: boolean;
  errors: PwaValidationItem[];
  warnings: PwaValidationItem[];
  checks: PwaValidationCheck[];
}

export const PWA_PROFILE_DEFAULTS: Readonly<Record<PwaExportProfile, {
  displayMode: AppDisplayMode;
  includeOfflinePage: boolean;
  enableInstallPrompt: boolean;
  maxCacheMb: number;
  offlineStrictFonts: boolean;
}>> = {
  standalone: {
    displayMode: 'standalone',
    includeOfflinePage: true,
    enableInstallPrompt: true,
    maxCacheMb: 40,
    offlineStrictFonts: false,
  },
  'offline-ready': {
    displayMode: 'standalone',
    includeOfflinePage: true,
    enableInstallPrompt: true,
    maxCacheMb: 80,
    offlineStrictFonts: true,
  },
  'zip-package': {
    displayMode: 'standalone',
    includeOfflinePage: true,
    enableInstallPrompt: false,
    maxCacheMb: 40,
    offlineStrictFonts: false,
  },
};

export function createDefaultPwaExportConfig(
  project?: Pick<TaleboundProject, 'projectId' | 'storyUid' | 'appIdentity' | 'mainMenu'> | null,
  profile: PwaExportProfile = 'standalone',
): PwaExportConfig {
  const preset = PWA_PROFILE_DEFAULTS[profile];
  const rawDisplay = project?.appIdentity?.displayMode;
  const rawOrient = project?.appIdentity?.orientation;
  const explicitProjectId =
    project?.projectId && project.projectId !== 'active-project' && project.projectId !== 'default'
      ? project.projectId
      : '';
  const cacheSeed = project?.storyUid || explicitProjectId || project?.mainMenu?.gameTitle || 'vn';
  return {
    profile,
    displayMode: isValidAppDisplayMode(rawDisplay) ? rawDisplay : preset.displayMode,
    orientation: isValidAppOrientation(rawOrient) ? rawOrient : 'any',
    cacheVersion: buildPwaCacheVersion(cacheSeed),
    includeOfflinePage: preset.includeOfflinePage,
    enableInstallPrompt: preset.enableInstallPrompt,
    maxCacheMb: preset.maxCacheMb,
    offlineStrictFonts: preset.offlineStrictFonts,
  };
}

export function isValidPwaExportProfile(val: unknown): val is PwaExportProfile {
  return val === 'standalone' || val === 'offline-ready' || val === 'zip-package';
}

export function sanitizePwaExportConfig(
  raw: unknown,
  project?: Pick<TaleboundProject, 'projectId' | 'storyUid' | 'appIdentity' | 'mainMenu'> | null,
): PwaExportConfig {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const profile: PwaExportProfile = isValidPwaExportProfile(obj.profile) ? obj.profile : 'standalone';
  const defaults = createDefaultPwaExportConfig(project, profile);
  const rawCacheMb = typeof obj.maxCacheMb === 'number' && Number.isFinite(obj.maxCacheMb)
    ? Math.max(10, Math.min(250, Math.round(obj.maxCacheMb)))
    : defaults.maxCacheMb;
  return {
    profile,
    displayMode: isValidAppDisplayMode(obj.displayMode) ? obj.displayMode : defaults.displayMode,
    orientation: isValidAppOrientation(obj.orientation) ? obj.orientation : defaults.orientation,
    cacheVersion:
      typeof obj.cacheVersion === 'string' && obj.cacheVersion.trim()
        ? sanitizePwaCacheVersion(obj.cacheVersion, defaults.cacheVersion)
        : defaults.cacheVersion,
    includeOfflinePage:
      typeof obj.includeOfflinePage === 'boolean' ? obj.includeOfflinePage : defaults.includeOfflinePage,
    enableInstallPrompt:
      typeof obj.enableInstallPrompt === 'boolean' ? obj.enableInstallPrompt : defaults.enableInstallPrompt,
    maxCacheMb: rawCacheMb,
    offlineStrictFonts:
      typeof obj.offlineStrictFonts === 'boolean' ? obj.offlineStrictFonts : defaults.offlineStrictFonts,
  };
}

export function sanitizePwaCacheVersion(raw: string | undefined | null, fallback = 'v1'): string {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned || fallback;
}

export function buildPwaCacheVersion(seed = 'vn', date = new Date()): string {
  const safeSeed = String(seed)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 6) || 'vn';
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  return `${safeSeed}-${y}${m}${d}-${hh}${mm}`;
}

export function buildSafePwaScopeSlug(
  project: Pick<TaleboundProject, 'projectId' | 'storyUid' | 'mainMenu'> & {scenes?: Array<{id?: string}>},
): string {
  const storyUid = project.storyUid?.trim();
  const explicitId = project.projectId?.trim();
  const isGenericId = !explicitId || explicitId === 'active-project' || explicitId === 'default';
  const rawKey =
    storyUid && storyUid !== 'active-project' && storyUid !== 'default'
      ? storyUid
      : !isGenericId
        ? explicitId!
        : buildVnGameKey(project.mainMenu.gameTitle, project.scenes?.[0]?.id);
  const slug = rawKey
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return slug || 'talebound-vn';
}

export function buildSafePwaRootFolderName(title: string, fallbackSlug = 'MyVisualNovel'): string {
  const clean = sanitizeUnicodeDownloadName(title, fallbackSlug);
  return clean || fallbackSlug;
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeForJsonScript(value: unknown): string {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (ch) => {
    const map: Record<string, string> = {
      '<': '\\u003c',
      '>': '\\u003e',
      '&': '\\u0026',
      '\u2028': '\\u2028',
      '\u2029': '\\u2029',
    };
    return map[ch] || ch;
  });
}

function normalizeRelativePwaPath(raw: string | undefined, fallback = './'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 160) return fallback;
  if (
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ||
    trimmed.startsWith('//') ||
    trimmed.includes('..') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed.startsWith('./') || trimmed.startsWith('/') ? trimmed : `./${trimmed}`;
}

export function buildPwaManifest(params: {
  project: Pick<
    TaleboundProject,
    'projectId' | 'storyUid' | 'gameLanguage' | 'mainMenu' | 'theme' | 'appIdentity'
  >;
  config: PwaExportConfig;
  icons: readonly PwaIconAssetEntry[];
}): PwaWebAppManifest {
  const {project, config, icons} = params;
  const identity = project.appIdentity ?? createDefaultAppIdentity(project);
  const name =
    identity.appName.trim() || project.mainMenu.gameTitle.trim() || 'TaleBound Visual Novel';
  const shortName =
    identity.shortName.trim() || name.slice(0, APP_IDENTITY_LIMITS.RECOMMENDED_SHORT_NAME_MAX);
  const description =
    identity.description.trim() ||
    project.mainMenu.gameSubtitle.trim() ||
    `${name} — Interactive visual novel.`;

  const startUrl = normalizeRelativePwaPath(identity.startUrlHint || './index.html', './');
  const scope = normalizeRelativePwaPath(identity.scopeHint || './', './');
  const safeStartUrl = startUrl === './' ? './' : startUrl;
  const safeScope = scope === './' ? './' : scope;
  const stableIdSeed = buildSafePwaScopeSlug(project);
  const manifestId =
    safeStartUrl === './' || safeStartUrl === './index.html'
      ? `./?app=${encodeURIComponent(stableIdSeed)}`
      : safeStartUrl;

  const manifestIcons: PwaManifestIcon[] = [];
  for (const entry of icons) {
    if (entry.purpose === 'splash' || entry.purpose === 'apple-touch') continue;
    if (entry.purpose === 'maskable') {
      manifestIcons.push({
        src: `./${entry.path}`,
        sizes: `${entry.width}x${entry.height}`,
        type: entry.mimeType || 'image/png',
        purpose: 'maskable',
      });
    } else {
      manifestIcons.push({
        src: `./${entry.path}`,
        sizes: `${entry.width}x${entry.height}`,
        type: entry.mimeType || 'image/png',
        purpose: 'any',
      });
    }
  }

  return {
    id: manifestId,
    name: name.slice(0, APP_IDENTITY_LIMITS.MAX_APP_NAME_LENGTH),
    short_name: shortName.slice(0, APP_IDENTITY_LIMITS.MAX_SHORT_NAME_LENGTH),
    description: description.slice(0, APP_IDENTITY_LIMITS.MAX_DESCRIPTION_LENGTH),
    lang: project.gameLanguage || 'tr',
    start_url: safeStartUrl,
    scope: safeScope,
    display: isValidAppDisplayMode(config.displayMode) ? config.displayMode : 'standalone',
    orientation: isValidAppOrientation(config.orientation) ? config.orientation : 'any',
    theme_color: normalizeAppHexColor(identity.themeColor, DEFAULT_APP_THEME_COLOR),
    background_color: normalizeAppHexColor(identity.backgroundColor, DEFAULT_APP_BACKGROUND_COLOR),
    categories: ['games'],
    icons: manifestIcons,
  };
}

export interface PwaSwClientLabels {
  offlineBadge: string;
  installBtn: string;
  installHintTitle: string;
  installHintIos: string;
  installHintUnsupported: string;
  updateAvailable: string;
  updateNowBtn: string;
  laterBtn: string;
  closeBtn: string;
}

function resolvePwaUiLabels(lang: string): PwaSwClientLabels {
  const code = (lang || 'en').toLowerCase().split('-')[0];
  if (code === 'tr') {
    return {
      offlineBadge: 'Çevrim dışı mod',
      installBtn: 'Uygulamayı Kur',
      installHintTitle: 'Uygulama Kurulumu',
      installHintIos:
        'iPhone/iPad için Safari paylaş düğmesine dokunup "Ana Ekrana Ekle" seçeneğini seçin.',
      installHintUnsupported:
        'Bu tarayıcı tek tıkla kurulum istemini desteklemiyor. Tarayıcı menüsünden "Uygulamayı Yükle" veya "Ana Ekrana Ekle" seçeneğini kullanabilirsiniz.',
      updateAvailable: 'Yeni bir sürüm hazır. Kayıtlarınız korunacaktır.',
      updateNowBtn: 'Güncelle',
      laterBtn: 'Sonra',
      closeBtn: 'Kapat',
    };
  }
  if (code === 'az') {
    return {
      offlineBadge: 'Oflayn rejim',
      installBtn: 'Tətbiqi quraşdır',
      installHintTitle: 'Tətbiqin quraşdırılması',
      installHintIos:
        'iPhone/iPad üçün Safari paylaş düyməsinə toxunub "Əsas ekrana əlavə et" seçin.',
      installHintUnsupported:
        'Bu brauzer bir kliklə quraşdırmanı dəstəkləmir. Brauzer menyusundan "Tətbiqi quraşdır" seçin.',
      updateAvailable: 'Yeni versiya hazırdır. Yaddaşlarınız qorunacaq.',
      updateNowBtn: 'Yenilə',
      laterBtn: 'Sonra',
      closeBtn: 'Bağla',
    };
  }
  return {
    offlineBadge: 'Offline mode',
    installBtn: 'Install App',
    installHintTitle: 'Install App',
    installHintIos:
      'On iPhone/iPad, tap the Share button in Safari and choose "Add to Home Screen".',
    installHintUnsupported:
      'Your browser does not expose one-click install prompts here. You can still use the browser menu ("Install app" or "Add to Home Screen") over HTTPS or localhost.',
    updateAvailable: 'A new version is available. Your saves will be kept.',
    updateNowBtn: 'Update',
    laterBtn: 'Later',
    closeBtn: 'Close',
  };
}

export function buildPwaOfflineHtml(params: {
  title: string;
  themeColor: string;
  backgroundColor: string;
  lang: string;
  iconRelPath?: string;
}): string {
  const safeTheme = normalizeAppHexColor(params.themeColor, DEFAULT_APP_THEME_COLOR);
  const safeBg = normalizeAppHexColor(params.backgroundColor, DEFAULT_APP_BACKGROUND_COLOR);
  const fg = pickReadableForeground(safeBg);
  const btnFg = pickReadableForeground(safeTheme);
  const safeTitle = escapeHtmlText(params.title || 'Visual Novel');
  const code = (params.lang || 'en').toLowerCase().split('-')[0];
  const copy =
    code === 'tr'
      ? {
          heading: 'Çevrim Dışı',
          body: 'İnternet bağlantısı şu anda yok. Daha önce önbelleğe alınan oyun dosyaları hazır olduğunda kaldığınız yerden devam edebilirsiniz.',
          retry: 'Tekrar Dene',
          home: 'Oyuna Dön',
        }
      : code === 'az'
        ? {
            heading: 'Oflayn',
            body: 'İnternet bağlantısı hazırda yoxdur. Əvvəlcə keşlənmiş oyun faylları hazır olduqda davam edə bilərsiniz.',
            retry: 'Yenidən yoxla',
            home: 'Oyuna qayıt',
          }
        : {
            heading: 'You Are Offline',
            body: 'There is no network connection right now. Cached game files and your local saves remain safe on this device.',
            retry: 'Retry',
            home: 'Return to Game',
          };

  const safeIconRel = params.iconRelPath
    ? normalizeRelativePwaPath(params.iconRelPath, '').replace(/^\.\//, '')
    : '';
  const iconTag = safeIconRel
    ? `<img class="offline-icon" src="./${escapeHtmlText(safeIconRel)}" alt="" width="88" height="88" />`
    : '';

  const styleBody = `
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      min-height: 100%;
      background: ${safeBg};
      color: ${fg};
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      text-align: center;
    }
    .card {
      max-width: 420px;
      width: 100%;
      border: 1px solid rgba(255,255,255,0.16);
      background: rgba(255,255,255,0.05);
      border-radius: 20px;
      padding: 32px 24px;
    }
    .offline-icon {
      border-radius: 20px;
      display: block;
      margin: 0 auto 20px;
      object-fit: cover;
    }
    h1 { margin: 0 0 8px; font-size: 22px; }
    .game { margin: 0 0 14px; opacity: 0.72; font-size: 13px; }
    p { margin: 0 0 24px; font-size: 14px; line-height: 1.6; opacity: 0.88; }
    .actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
    a.btn, button.btn {
      appearance: none;
      border: 1px solid ${safeTheme};
      background: ${safeTheme};
      color: ${btnFg};
      padding: 10px 18px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
    }
    a.secondary {
      background: transparent;
      color: ${fg};
      border-color: rgba(255,255,255,0.28);
    }
  `;
  const styleSha = computeCspSha256Source(styleBody);
  const offlineCsp = `default-src 'none'; style-src ${styleSha}; img-src 'self'; base-uri 'none'; form-action 'none'`;

  return `<!doctype html>
<html lang="${escapeHtmlText(params.lang || 'en')}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${escapeHtmlText(offlineCsp)}" />
  <meta name="theme-color" content="${safeTheme}" />
  <title>${safeTitle} — ${escapeHtmlText(copy.heading)}</title>
  <style>${styleBody}</style>
</head>
<body>
  <main class="card">
    ${iconTag}
    <h1>${escapeHtmlText(copy.heading)}</h1>
    <div class="game">${safeTitle}</div>
    <p>${escapeHtmlText(copy.body)}</p>
    <div class="actions">
      <a class="btn" href="./index.html">${escapeHtmlText(copy.home)}</a>
      <a class="btn secondary" href="./">${escapeHtmlText(copy.retry)}</a>
    </div>
  </main>
</body>
</html>`;
}

export function buildPwaHostingHeaders(params: {allowGoogleFonts: boolean}): string {
  const cspContent = buildExportCspContent({
    mode: 'pwa-package',
    allowGoogleFonts: params.allowGoogleFonts,
  });
  return `# Static hosting headers for TaleBound PWA export (Cloudflare Pages / Netlify)
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: ${cspContent}

/*.webmanifest
  Content-Type: application/manifest+json; charset=utf-8
  Cache-Control: no-cache, must-revalidate

/manifest.webmanifest
  Content-Type: application/manifest+json; charset=utf-8
  Cache-Control: no-cache, must-revalidate

/sw.js
  Cache-Control: no-cache, no-store, must-revalidate

/index.html
  Cache-Control: no-cache, must-revalidate
`;
}

export function buildPwaServiceWorkerScript(params: {
  scopeSlug: string;
  cacheVersion: string;
  shellFiles: readonly string[];
  imageFiles: readonly string[];
  audioFiles: readonly string[];
  fontFiles: readonly string[];
  hasOfflinePage: boolean;
  allowGoogleFonts: boolean;
  maxCacheMb: number;
}): string {
  const safePrefix = `tb-pwa-${params.scopeSlug.replace(/[^a-z0-9_-]/gi, '-')}`;
  const safeVersion = sanitizePwaCacheVersion(params.cacheVersion, 'v1');
  const maxCacheBytes = Math.max(5, Math.min(500, Math.round(params.maxCacheMb || 40))) * 1024 * 1024;
  const maxSingleItemBytes = Math.min(20 * 1024 * 1024, Math.max(2 * 1024 * 1024, Math.floor(maxCacheBytes * 0.4)));

  const uniq = (list: readonly string[]) =>
    Array.from(
      new Set(
        list
          .map((p) => p.trim().replace(/^\.\//, ''))
          .filter((p) => p && !p.includes('..') && !p.startsWith('/'))
          .map((p) => `./${p}`),
      ),
    );

  const shellList = uniq(['./', ...params.shellFiles]);
  const imageList = uniq(params.imageFiles);
  const audioList = uniq(params.audioFiles);
  const fontList = uniq(params.fontFiles);

  return `/* TaleBound Exported PWA Service Worker — Version: ${safeVersion} */
/* Saves (localStorage & IndexedDB) are completely independent and NEVER modified here. */
'use strict';

var CACHE_PREFIX = ${JSON.stringify(`${safePrefix}-`)};
var CACHE_VERSION = ${JSON.stringify(safeVersion)};
var SHELL_CACHE = CACHE_PREFIX + 'shell-' + CACHE_VERSION;
var MEDIA_CACHE = CACHE_PREFIX + 'media-' + CACHE_VERSION;
var FONTS_CACHE = CACHE_PREFIX + 'fonts-' + CACHE_VERSION;
var OFFLINE_URL = ${params.hasOfflinePage ? "'./offline.html'" : 'null'};
var ALLOW_GOOGLE_FONTS = ${params.allowGoogleFonts ? 'true' : 'false'};
var MAX_MEDIA_CACHE_BYTES = ${maxCacheBytes};
var MAX_SINGLE_MEDIA_BYTES = ${maxSingleItemBytes};
var MAX_MEDIA_ENTRIES = 160;

var SHELL_ASSETS = ${JSON.stringify(shellList, null, 2)};
var INITIAL_IMAGES = ${JSON.stringify(imageList, null, 2)};
var INITIAL_AUDIO = ${JSON.stringify(audioList, null, 2)};
var INITIAL_FONTS = ${JSON.stringify(fontList, null, 2)};

function isSameOrigin(url) {
  try {
    return new URL(url).origin === self.location.origin;
  } catch (e) {
    return false;
  }
}

function isFontOrigin(url) {
  if (!ALLOW_GOOGLE_FONTS) return false;
  try {
    var host = new URL(url).hostname;
    return host === 'fonts.googleapis.com' || host === 'fonts.gstatic.com';
  } catch (e) {
    return false;
  }
}

function getResponseSize(res) {
  try {
    var cl = res.headers.get('content-length');
    if (cl) {
      var n = parseInt(cl, 10);
      if (isFinite(n) && n >= 0) return n;
    }
  } catch (e) {}
  return 0;
}

function trimMediaCache(cache) {
  return cache.keys().then(function (keys) {
    if (keys.length <= MAX_MEDIA_ENTRIES) return;
    var excess = keys.slice(0, keys.length - MAX_MEDIA_ENTRIES);
    return Promise.all(excess.map(function (req) { return cache.delete(req); }));
  }).catch(function () {});
}

function precacheLimitedList(cacheName, urls, totalBudgetBytes) {
  return caches.open(cacheName).then(function (cache) {
    var usedBytes = 0;
    var idx = 0;
    function next() {
      if (idx >= urls.length || usedBytes >= totalBudgetBytes) {
        return Promise.resolve();
      }
      var relUrl = urls[idx++];
      return fetch(new Request(relUrl, { cache: 'reload' }))
        .then(function (res) {
          if (!res || res.status !== 200) return;
          var size = getResponseSize(res);
          if (size > MAX_SINGLE_MEDIA_BYTES) return;
          if (usedBytes + size > totalBudgetBytes) return;
          usedBytes += size;
          return cache.put(relUrl, res);
        })
        .catch(function () {})
        .then(next);
    }
    return next();
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(function (cache) {
        return cache.addAll(SHELL_ASSETS).catch(function () {
          return Promise.all(
            SHELL_ASSETS.map(function (url) {
              return cache.add(url).catch(function () {});
            })
          );
        });
      })
      .then(function () {
        return Promise.all([
          precacheLimitedList(FONTS_CACHE, INITIAL_FONTS, 12 * 1024 * 1024),
          precacheLimitedList(MEDIA_CACHE, INITIAL_IMAGES.concat(INITIAL_AUDIO), MAX_MEDIA_CACHE_BYTES)
        ]);
      })
  );
});

self.addEventListener('activate', function (event) {
  var keep = {};
  keep[SHELL_CACHE] = true;
  keep[MEDIA_CACHE] = true;
  keep[FONTS_CACHE] = true;
  event.waitUntil(
    caches.keys()
      .then(function (names) {
        return Promise.all(
          names.map(function (name) {
            // Only remove outdated caches belonging to THIS exact exported game
            if (name.indexOf(CACHE_PREFIX) === 0 && !keep[name]) {
              return caches.delete(name);
            }
            return Promise.resolve(false);
          })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener('message', function (event) {
  if (!event || !event.source) return;
  if (!event.data || typeof event.data !== 'object') return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function handleNavigate(request) {
  return fetch(request)
    .then(function (res) {
      if (res && res.status === 200 && isSameOrigin(res.url)) {
        var copy = res.clone();
        caches.open(SHELL_CACHE).then(function (c) { c.put('./index.html', copy); }).catch(function () {});
      }
      return res;
    })
    .catch(function () {
      return caches.open(SHELL_CACHE).then(function (c) {
        return c.match('./index.html').then(function (hit) {
          if (hit) return hit;
          return c.match('./').then(function (rootHit) {
            if (rootHit) return rootHit;
            if (OFFLINE_URL) return c.match(OFFLINE_URL);
            return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
          });
        });
      });
    });
}

function handleCacheFirst(request, cacheName, checkSizeBudget) {
  return caches.open(cacheName).then(function (cache) {
    return cache.match(request).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (res) {
        if (!res || (res.status !== 200 && res.type !== 'opaque')) {
          return res;
        }
        if (checkSizeBudget && res.status === 200) {
          var size = getResponseSize(res);
          if (size > MAX_SINGLE_MEDIA_BYTES) {
            return res;
          }
        }
        if (res.status === 200 || res.type === 'opaque') {
          var clone = res.clone();
          cache.put(request, clone)
            .then(function () { return checkSizeBudget ? trimMediaCache(cache) : undefined; })
            .catch(function () {});
        }
        return res;
      }).catch(function () {
        if (OFFLINE_URL && request.destination === 'document') {
          return caches.open(SHELL_CACHE).then(function (shellCache) {
            return shellCache.match(OFFLINE_URL);
          });
        }
        return new Response('', { status: 504 });
      });
    });
  });
}

function handleCachedAudioRange(request) {
  var rangeHeader = request.headers.get('range');
  if (!rangeHeader) return fetch(request);
  var match = /^bytes=(\\d*)-(\\d*)$/i.exec(rangeHeader.trim());
  if (!match) return fetch(request);

  return caches.open(MEDIA_CACHE).then(function (cache) {
    return cache.match(request.url, { ignoreVary: true }).then(function (cached) {
      if (!cached || cached.status !== 200) {
        return fetch(request);
      }
      return cached.arrayBuffer().then(function (buf) {
        var total = buf.byteLength;
        var start = match[1] ? parseInt(match[1], 10) : 0;
        var end = match[2] ? parseInt(match[2], 10) : total - 1;
        if (!match[1] && match[2]) {
          var suffixLen = parseInt(match[2], 10);
          start = Math.max(0, total - suffixLen);
          end = total - 1;
        }
        if (!isFinite(start) || !isFinite(end) || start < 0 || start >= total || end < start) {
          return new Response('', {
            status: 416,
            headers: { 'Content-Range': 'bytes */' + total }
          });
        }
        end = Math.min(end, total - 1);
        var slice = buf.slice(start, end + 1);
        var headers = new Headers(cached.headers);
        headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + total);
        headers.set('Content-Length', String(slice.byteLength));
        headers.set('Accept-Ranges', 'bytes');
        return new Response(slice, {
          status: 206,
          statusText: 'Partial Content',
          headers: headers
        });
      });
    });
  }).catch(function () {
    return fetch(request);
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (!req || req.method !== 'GET') return;

  var url = req.url || '';
  if (url.indexOf('http://') !== 0 && url.indexOf('https://') !== 0) return;

  var pathname = '';
  try { pathname = new URL(url).pathname; } catch (e) {}

  // Serve cached audio Range requests as RFC 7233 206 slices so <audio> works offline
  // (never stores 206 responses in Cache Storage — only full 200 entries are cached).
  if (req.headers && req.headers.get('range')) {
    if (isSameOrigin(url) && pathname.indexOf('/assets/audio/') !== -1) {
      event.respondWith(handleCachedAudioRange(req));
    }
    return;
  }

  if (req.mode === 'navigate') {
    if (isSameOrigin(url)) {
      event.respondWith(handleNavigate(req));
    }
    return;
  }

  if (isFontOrigin(url)) {
    event.respondWith(handleCacheFirst(req, FONTS_CACHE, false));
    return;
  }

  if (!isSameOrigin(url)) return;

  if (pathname.indexOf('/assets/fonts/') !== -1) {
    event.respondWith(handleCacheFirst(req, FONTS_CACHE, false));
    return;
  }
  if (pathname.indexOf('/assets/images/') !== -1 || pathname.indexOf('/assets/audio/') !== -1) {
    event.respondWith(handleCacheFirst(req, MEDIA_CACHE, true));
    return;
  }

  event.respondWith(handleCacheFirst(req, SHELL_CACHE, false));
});
`;
}

export function buildPwaClientScript(params: {
  themeColor: string;
  backgroundColor: string;
  lang: string;
  enableInstallPrompt: boolean;
}): string {
  const safeTheme = normalizeAppHexColor(params.themeColor, DEFAULT_APP_THEME_COLOR);
  const safeBg = normalizeAppHexColor(params.backgroundColor, DEFAULT_APP_BACKGROUND_COLOR);
  const btnFg = pickReadableForeground(safeTheme);
  const labels = resolvePwaUiLabels(params.lang);

  return `/* TaleBound PWA Client Runtime — Install, Offline Indicator & Safe Updates */
(function () {
  'use strict';

  var LABELS = ${escapeForJsonScript(labels)};
  var ENABLE_INSTALL_PROMPT = ${params.enableInstallPrompt ? 'true' : 'false'};
  var THEME_COLOR = ${JSON.stringify(safeTheme)};
  var BG_COLOR = ${JSON.stringify(safeBg)};
  var BTN_FG = ${JSON.stringify(btnFg)};

  var deferredPrompt = null;
  var waitingWorker = null;
  var isRefreshing = false;

  function isStandaloneMode() {
    try {
      return (
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true
      );
    } catch (e) {
      return false;
    }
  }

  function isIosDevice() {
    try {
      return /iphone|ipad|ipod/i.test(window.navigator.userAgent || '');
    } catch (e) {
      return false;
    }
  }

  function ensureHostBar() {
    var existing = document.getElementById('tb-pwa-bar');
    if (existing) return existing;
    var bar = document.createElement('div');
    bar.id = 'tb-pwa-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'PWA');
    bar.style.position = 'fixed';
    bar.style.left = '14px';
    bar.style.bottom = '14px';
    bar.style.zIndex = '9990';
    bar.style.display = 'flex';
    bar.style.flexWrap = 'wrap';
    bar.style.alignItems = 'center';
    bar.style.gap = '8px';
    bar.style.maxWidth = 'calc(100vw - 28px)';
    bar.style.fontFamily = 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    document.body.appendChild(bar);
    return bar;
  }

  function makePillButton(text, primary) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = text;
    btn.style.appearance = 'none';
    btn.style.borderRadius = '999px';
    btn.style.border = primary ? ('1px solid ' + THEME_COLOR) : '1px solid rgba(255,255,255,0.28)';
    btn.style.background = primary ? THEME_COLOR : 'rgba(15,23,42,0.88)';
    btn.style.color = primary ? BTN_FG : '#f8fafc';
    btn.style.padding = '7px 14px';
    btn.style.fontSize = '12px';
    btn.style.fontWeight = '600';
    btn.style.cursor = 'pointer';
    btn.style.boxShadow = '0 8px 20px rgba(0,0,0,0.45)';
    return btn;
  }

  function showHintModal(titleText, bodyText) {
    var old = document.getElementById('tb-pwa-hint-modal');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var backdrop = document.createElement('div');
    backdrop.id = 'tb-pwa-hint-modal';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.style.position = 'fixed';
    backdrop.style.inset = '0';
    backdrop.style.zIndex = '9999';
    backdrop.style.background = 'rgba(0,0,0,0.72)';
    backdrop.style.display = 'flex';
    backdrop.style.alignItems = 'center';
    backdrop.style.justifyContent = 'center';
    backdrop.style.padding = '20px';

    var card = document.createElement('div');
    card.style.maxWidth = '380px';
    card.style.width = '100%';
    card.style.borderRadius = '16px';
    card.style.border = '1px solid rgba(255,255,255,0.2)';
    card.style.background = BG_COLOR;
    card.style.color = '#f8fafc';
    card.style.padding = '20px';
    card.style.fontFamily = 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    card.style.boxShadow = '0 20px 50px rgba(0,0,0,0.65)';

    var h = document.createElement('h2');
    h.textContent = titleText;
    h.style.margin = '0 0 10px';
    h.style.fontSize = '16px';

    var p = document.createElement('p');
    p.textContent = bodyText;
    p.style.margin = '0 0 16px';
    p.style.fontSize = '13px';
    p.style.lineHeight = '1.55';
    p.style.opacity = '0.9';

    var closeBtn = makePillButton(LABELS.closeBtn, true);
    closeBtn.onclick = function () {
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    };
    card.appendChild(h);
    card.appendChild(p);
    card.appendChild(closeBtn);
    backdrop.appendChild(card);
    backdrop.onclick = function (e) {
      if (e.target === backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    };
    document.body.appendChild(backdrop);
  }

  function renderOfflineBadge() {
    var existing = document.getElementById('tb-pwa-offline-pill');
    if (navigator.onLine !== false) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) return;
    var pill = document.createElement('span');
    pill.id = 'tb-pwa-offline-pill';
    pill.setAttribute('role', 'status');
    pill.textContent = LABELS.offlineBadge;
    pill.style.borderRadius = '999px';
    pill.style.border = '1px solid rgba(251,191,36,0.65)';
    pill.style.background = 'rgba(120,53,15,0.92)';
    pill.style.color = '#fef3c7';
    pill.style.padding = '6px 12px';
    pill.style.fontSize = '11px';
    pill.style.fontWeight = '600';
    pill.style.boxShadow = '0 8px 20px rgba(0,0,0,0.45)';
    ensureHostBar().appendChild(pill);
  }

  function renderInstallButton() {
    var existing = document.getElementById('tb-pwa-install-btn');
    if (!ENABLE_INSTALL_PROMPT || isStandaloneMode()) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (!deferredPrompt && !isIosDevice()) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) return;
    var btn = makePillButton(LABELS.installBtn, true);
    btn.id = 'tb-pwa-install-btn';
    btn.onclick = function () {
      if (deferredPrompt) {
        var promptEvt = deferredPrompt;
        deferredPrompt = null;
        promptEvt.prompt();
        if (promptEvt.userChoice && typeof promptEvt.userChoice.then === 'function') {
          promptEvt.userChoice.then(function () {
            renderInstallButton();
          }).catch(function () {});
        }
      } else if (isIosDevice()) {
        showHintModal(LABELS.installHintTitle, LABELS.installHintIos);
      } else {
        showHintModal(LABELS.installHintTitle, LABELS.installHintUnsupported);
      }
    };
    ensureHostBar().appendChild(btn);
  }

  function renderUpdateBanner() {
    var existing = document.getElementById('tb-pwa-update-banner');
    if (!waitingWorker) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) return;

    var banner = document.createElement('div');
    banner.id = 'tb-pwa-update-banner';
    banner.setAttribute('role', 'status');
    banner.style.position = 'fixed';
    banner.style.left = '50%';
    banner.style.bottom = '16px';
    banner.style.transform = 'translateX(-50%)';
    banner.style.zIndex = '9995';
    banner.style.display = 'flex';
    banner.style.flexWrap = 'wrap';
    banner.style.alignItems = 'center';
    banner.style.gap = '10px';
    banner.style.maxWidth = 'calc(100vw - 24px)';
    banner.style.borderRadius = '14px';
    banner.style.border = '1px solid ' + THEME_COLOR;
    banner.style.background = 'rgba(15,23,42,0.96)';
    banner.style.color = '#f8fafc';
    banner.style.padding = '10px 14px';
    banner.style.fontSize = '12px';
    banner.style.fontFamily = 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    banner.style.boxShadow = '0 16px 38px rgba(0,0,0,0.6)';

    var textSpan = document.createElement('span');
    textSpan.textContent = LABELS.updateAvailable;

    var updateBtn = makePillButton(LABELS.updateNowBtn, true);
    updateBtn.onclick = function () {
      if (waitingWorker) {
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      }
    };

    var laterBtn = makePillButton(LABELS.laterBtn, false);
    laterBtn.onclick = function () {
      if (banner.parentNode) banner.parentNode.removeChild(banner);
    };

    banner.appendChild(textSpan);
    banner.appendChild(updateBtn);
    banner.appendChild(laterBtn);
    document.body.appendChild(banner);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    if (!ENABLE_INSTALL_PROMPT) return;
    e.preventDefault();
    deferredPrompt = e;
    renderInstallButton();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    renderInstallButton();
  });

  window.addEventListener('online', renderOfflineBadge);
  window.addEventListener('offline', renderOfflineBadge);

  function init() {
    renderOfflineBadge();
    renderInstallButton();

    if (!('serviceWorker' in navigator)) return;
    var proto = window.location && window.location.protocol;
    if (proto !== 'https:' && proto !== 'http:') {
      return;
    }

    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (isRefreshing) return;
      isRefreshing = true;
      window.location.reload();
    });

    function registerServiceWorker() {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then(function (reg) {
          if (reg.waiting && navigator.serviceWorker.controller) {
            waitingWorker = reg.waiting;
            renderUpdateBanner();
          }
          reg.addEventListener('updatefound', function () {
            var newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', function () {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                waitingWorker = newWorker;
                renderUpdateBanner();
              }
            });
          });
        })
        .catch(function (err) {
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('[TaleBound PWA] Service Worker registration skipped:', err);
          }
        });
    }

    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(registerServiceWorker, { timeout: 1500 });
    } else {
      window.setTimeout(registerServiceWorker, 120);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`;
}

export function buildPwaReadmeTxt(params: {
  title: string;
  folderName: string;
  cacheVersion: string;
  displayMode: AppDisplayMode;
  hasAudio: boolean;
  hasImages: boolean;
  hasFonts: boolean;
  hasOfflinePage: boolean;
  iconPaths: readonly string[];
  lang: string;
}): string {
  const {title, folderName, cacheVersion, displayMode, hasAudio, hasImages, hasFonts, hasOfflinePage, iconPaths, lang} = params;
  const isTr = (lang || 'tr').toLowerCase().startsWith('tr');

  const treeLines = [
    `${folderName}/`,
    `├── index.html`,
    `├── styles.css`,
    `├── runtime.js`,
    `├── pwa-client.js`,
    `├── manifest.webmanifest`,
    `├── _headers`,
    `├── sw.js`,
    ...(hasOfflinePage ? [`├── offline.html`] : []),
    `├── assets/`,
    `│   ├── icons/ (${iconPaths.length} PNG)`,
    ...(hasImages ? [`│   ├── images/`] : []),
    ...(hasAudio ? [`│   ├── audio/`] : []),
    ...(hasFonts ? [`│   └── fonts/`] : []),
    `└── README.txt`,
  ].join('\n');

  if (isTr) {
    return `${title} — Kurulabilir Progressive Web App (PWA) Paketi
Önbellek Sürümü: ${cacheVersion}
Görüntüleme Modu: ${displayMode}

ÖNEMLİ UYARI (file:// SINIRLAMASI)
-----------------------------------
Bu paket doğrudan bilgisayardan "index.html" dosyasına çift tıklanarak ("file://")
açıldığında Service Worker, manifest ve çevrim dışı önbellekleme ÇALIŞMAYABİLİR.
PWA özelliklerinin tamamı için paketi HTTPS veya "http://localhost" üzerinden sunmanız gerekir.

1. YEREL TEST YÖNTEMİ
---------------------
ZIP dosyasını çıkarın, terminalde "${folderName}" klasörüne girin ve bir yerel sunucu başlatın:
  - Node.js:  npx serve .
  - Python:   python -m http.server 8080
Ardından tarayıcıda http://localhost:8080 (veya sunucunun verdiği adresi) açın.

2. SUNUCUYA YÜKLEME
-------------------
"${folderName}" klasörünün İÇİNDEKİ tüm dosyaları HTTPS destekli statik bir sunucuya
(GitHub Pages, Netlify, Cloudflare Pages, Vercel, Nginx, Apache vb.) yükleyin.
Tüm yollar göreceli ("./...") olduğu için hem ana dizinde ("/") hem alt dizinde ("/oyun/") çalışır.
Sunucuda ".webmanifest" uzantısının "application/manifest+json" MIME türüyle sunulduğundan emin olun.

3. PWA KURULUMU
---------------
- Android (Chrome / Edge): Siteyi açın, "Uygulamayı Kur" düğmesine veya tarayıcı menüsündeki
  "Ana ekrana ekle / Uygulamayı yükle" seçeneğine dokunun.
- Masaüstü (Chrome / Edge): Adres çubuğundaki kurulum simgesini veya "Uygulamayı Kur"
  düğmesini kullanın.
- iPhone / iPad (Safari): Paylaş düğmesine dokunup "Ana Ekrana Ekle" seçeneğini seçin.
Not: Tarayıcı tek tıkla kurulum istemini desteklemiyorsa menüden manuel kurulum yapılmalıdır.

4. ÇEVRİM DIŞI KULLANIM
-----------------------
İlk başarılı çevrim içi açılışta temel dosyalar ve depolama sınırı dahilindeki görsel/ses
kaynakları otomatik olarak önbelleğe alınır. İnternet kesildiğinde oyun çevrim dışı çalışmaya
devam eder; henüz önbelleğe alınmamış bir sayfa istendiğinde offline.html gösterilir.

5. GÜNCELLEME VE KAYIT GÜVENLİĞİ
--------------------------------
Yeni bir PWA paketi yüklediğinizde yeni Service Worker sürümü (${cacheVersion}) arka planda
hazırlanır ve oyuncunun karşısına "Yeni bir sürüm hazır" bildirimi çıkar.
- Aktif oyun oturumu zorla kesilmez.
- Eski ve kullanılmayan önbellekler yalnızca bu oyuna ait önbellek öneki altında temizlenir.
- Oyuncu kayıtları (localStorage ve IndexedDB) Service Worker önbelleğinden tamamen bağımsızdır
  ve güncellemeler sırasında ASLA silinmez. Ayrıca oyun içinden JSON kayıt yedeği alınabilir.

6. KLASÖR YAPISI
----------------
${treeLines}
`;
  }

  return `${title} — Installable Progressive Web App (PWA) Package
Cache Version: ${cacheVersion}
Display Mode: ${displayMode}

IMPORTANT LIMITATION (file://)
------------------------------
Opening "index.html" directly from disk via "file://" will NOT register the Service Worker
or enable offline caching. Serve this folder over HTTPS or "http://localhost".

1. LOCAL TESTING
----------------
Extract the ZIP, open a terminal inside "${folderName}", and start a static HTTP server:
  - Node.js:  npx serve .
  - Python:   python -m http.server 8080
Then open http://localhost:8080 in Chrome or Edge.

2. HOSTING / DEPLOYMENT
-----------------------
Upload the contents of "${folderName}" to any HTTPS static host (GitHub Pages, Netlify,
Cloudflare Pages, Vercel, Nginx, Apache). All URLs are relative ("./..."), so both root ("/")
and subdirectory ("/game/") hosting work out of the box.

3. INSTALLING THE PWA
---------------------
- Android (Chrome / Edge): Click "Install App" or use the browser menu -> "Install app" /
  "Add to Home screen".
- Desktop (Chrome / Edge): Use the install button in the address bar or the in-app button.
- iPhone / iPad (Safari): Tap Share -> "Add to Home Screen".

4. OFFLINE USAGE
----------------
After the first online load, core shell files and media within the configured cache budget
are cached for offline play. If an uncached navigation occurs offline, offline.html is shown.

5. UPDATES & SAVE PRESERVATION
------------------------------
When you deploy a new build with a new cache version, players see a non-blocking update banner.
Active gameplay is never interrupted, old caches for this exact game are cleaned safely, and
player saves (localStorage & IndexedDB) remain completely separate and are NEVER deleted.

6. PACKAGE STRUCTURE
--------------------
${treeLines}
`;
}

export function validatePwaPackage(params: {
  project: Pick<
    TaleboundProject,
    'projectId' | 'storyUid' | 'mainMenu' | 'theme' | 'appIdentity' | 'gameLanguage'
  >;
  config: PwaExportConfig;
  manifest: PwaWebAppManifest;
  icons: readonly PwaIconAssetEntry[];
  serviceWorkerCode: string;
  offlineHtml: string | null;
  pwaClientCode: string;
  runtimeJs: string;
  missingAssetIds: readonly string[];
  rawMediaBytes: number;
  allPackagedPaths: readonly string[];
}): PwaValidationReport {
  const {
    project,
    config,
    manifest,
    icons,
    serviceWorkerCode,
    offlineHtml,
    pwaClientCode,
    runtimeJs,
    missingAssetIds,
    rawMediaBytes,
    allPackagedPaths,
  } = params;

  const errors: PwaValidationItem[] = [];
  const warnings: PwaValidationItem[] = [];
  const pathSet = new Set(allPackagedPaths.map((p) => p.replace(/^\.\//, '')));

  // 1. Project Identity
  const hasProjectId = Boolean(
    project.storyUid?.trim() || project.projectId?.trim() || manifest.id?.trim(),
  );
  const hasAppName = Boolean(manifest.name.trim());
  const hasShortName = Boolean(manifest.short_name.trim());
  const shortNameTooLong = manifest.short_name.trim().length > APP_IDENTITY_LIMITS.RECOMMENDED_SHORT_NAME_MAX;
  if (!hasProjectId) {
    errors.push({code: 'missing-project-id', severity: 'error', message: 'Missing project ID / manifest id.'});
  }
  if (!hasAppName) {
    errors.push({code: 'missing-name', severity: 'error', message: 'Manifest name is empty.'});
  }
  if (!hasShortName) {
    errors.push({code: 'missing-short-name', severity: 'error', message: 'Manifest short_name is empty.'});
  } else if (shortNameTooLong) {
    warnings.push({
      code: 'short-name-length',
      severity: 'warning',
      message: `short_name "${manifest.short_name}" exceeds 12 characters and may truncate on mobile home screens.`,
    });
  }

  // 2. Manifest fields
  const validThemeColor = isValidAppHexColor(manifest.theme_color);
  const validBgColor = isValidAppHexColor(manifest.background_color);
  const validDisplay = isValidAppDisplayMode(manifest.display);
  if (!validThemeColor) {
    errors.push({code: 'invalid-theme-color', severity: 'error', message: `Invalid theme_color: ${manifest.theme_color}`});
  }
  if (!validBgColor) {
    errors.push({code: 'invalid-bg-color', severity: 'error', message: `Invalid background_color: ${manifest.background_color}`});
  }
  if (!validDisplay) {
    errors.push({code: 'invalid-display', severity: 'error', message: `Invalid display mode: ${manifest.display}`});
  }

  // 3. Start URL & Scope
  const startUrlSafe =
    Boolean(manifest.start_url) &&
    !manifest.start_url.includes('..') &&
    !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(manifest.start_url);
  const scopeSafe =
    Boolean(manifest.scope) &&
    !manifest.scope.includes('..') &&
    !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(manifest.scope);
  if (!startUrlSafe) {
    errors.push({code: 'invalid-start-url', severity: 'error', message: `Unsafe or missing start_url: ${manifest.start_url}`});
  }
  if (!scopeSafe) {
    errors.push({code: 'invalid-scope', severity: 'error', message: `Unsafe or missing scope: ${manifest.scope}`});
  }

  // 4. Icons & sizes
  const manifestIconsPresent = manifest.icons.length > 0;
  let allManifestIconsExist = manifestIconsPresent;
  let has192 = false;
  let has512 = false;
  let hasMaskable512 = false;
  let hasMixedPurpose = false;

  for (const mIcon of manifest.icons) {
    const cleanSrc = mIcon.src.replace(/^\.\//, '');
    if (!pathSet.has(cleanSrc)) {
      allManifestIconsExist = false;
      errors.push({
        code: 'missing-manifest-icon-file',
        severity: 'error',
        message: `Manifest icon file is missing from package: ${mIcon.src}`,
      });
    }
    if ((mIcon.purpose as string).includes(' ')) {
      hasMixedPurpose = true;
    }
    if (mIcon.sizes === '192x192' && mIcon.purpose === 'any') has192 = true;
    if (mIcon.sizes === '512x512' && mIcon.purpose === 'any') has512 = true;
    if (mIcon.sizes === '512x512' && mIcon.purpose === 'maskable') hasMaskable512 = true;
  }

  if (hasMixedPurpose) {
    errors.push({
      code: 'mixed-icon-purpose',
      severity: 'error',
      message: 'Icon purpose must keep "any" and "maskable" separate.',
    });
  }
  if (!has192) {
    errors.push({code: 'missing-icon-192', severity: 'error', message: 'Missing 192x192 PNG icon (purpose: any).'});
  }
  if (!has512) {
    errors.push({code: 'missing-icon-512', severity: 'error', message: 'Missing 512x512 PNG icon (purpose: any).'});
  }
  if (!hasMaskable512) {
    warnings.push({
      code: 'missing-maskable-512',
      severity: 'warning',
      message: 'Missing dedicated 512x512 maskable icon (recommended for Android adaptive shapes).',
    });
  }

  const derivedCount = icons.filter((i) => i.source !== 'uploaded').length;
  if (derivedCount > 0) {
    warnings.push({
      code: 'derived-icons-used',
      severity: 'warning',
      message: `${derivedCount} icon(s) were automatically derived or generated from project artwork because dedicated icon slots were empty.`,
    });
  }

  const maskableEntry = icons.find((i) => i.purpose === 'maskable');
  if (maskableEntry && maskableEntry.source === 'uploaded' && !maskableEntry.hasSafeZonePadding) {
    warnings.push({
      code: 'maskable-safe-zone-review',
      severity: 'warning',
      message: 'Uploaded maskable icon detected — verify important artwork sits inside the central 80% safe zone.',
    });
  }

  // 5. Service Worker & registration
  const swValid =
    Boolean(serviceWorkerCode) &&
    serviceWorkerCode.includes("addEventListener('install'") &&
    serviceWorkerCode.includes("addEventListener('activate'") &&
    serviceWorkerCode.includes("addEventListener('fetch'") &&
    serviceWorkerCode.includes('SKIP_WAITING');
  if (!swValid) {
    errors.push({code: 'invalid-sw', severity: 'error', message: 'Service Worker file is missing required lifecycle handlers.'});
  }

  const swRegValid =
    Boolean(pwaClientCode) &&
    pwaClientCode.includes("serviceWorker.register('./sw.js'");
  if (!swRegValid) {
    errors.push({code: 'missing-sw-register', severity: 'error', message: 'PWA client registration script is missing.'});
  }

  // 6. Offline page
  const offlineReady = !config.includeOfflinePage || Boolean(offlineHtml && offlineHtml.includes('<!doctype html>'));
  if (config.includeOfflinePage && !offlineReady) {
    errors.push({code: 'missing-offline-page', severity: 'error', message: 'offline.html is missing.'});
  }

  // 7. Asset paths & missing refs
  const unsafePathFound = allPackagedPaths.some(
    (p) => p.includes('..') || p.includes('\\') || p.startsWith('/'),
  );
  if (unsafePathFound) {
    errors.push({code: 'unsafe-asset-path', severity: 'error', message: 'Unsafe archive path detected.'});
  }
  if (missingAssetIds.length > 0) {
    warnings.push({
      code: 'missing-project-assets',
      severity: 'warning',
      message: `${missingAssetIds.length} referenced project media asset(s) were missing from storage.`,
    });
  }

  // 8. Cache budget
  const budgetBytes = Math.max(5, config.maxCacheMb || 40) * 1024 * 1024;
  const mediaWithinBudget = rawMediaBytes <= budgetBytes;
  if (!mediaWithinBudget) {
    warnings.push({
      code: 'media-exceeds-cache-budget',
      severity: 'warning',
      message: `Total project media exceeds the ${config.maxCacheMb} MB cache budget. Larger media files will stream over network instead of overflowing cache.`,
    });
  }

  // 9. Save/Load integration
  const saveLoadPresent =
    runtimeJs.includes('talebound_vn_saves_') &&
    runtimeJs.includes('tbExportSaveSlot') &&
    runtimeJs.includes('tbValidateAndParseSaveFile');
  if (!saveLoadPresent) {
    errors.push({code: 'missing-save-load', severity: 'error', message: 'Visual Novel Save/Load engine markers missing from runtime.'});
  }

  const checks: PwaValidationCheck[] = [
    {
      id: 'manifest',
      passed: validThemeColor && validBgColor && validDisplay && hasAppName && hasShortName,
      severity: 'error',
      label: 'Web App Manifest',
      detail: `${manifest.display} · ${manifest.theme_color}`,
    },
    {
      id: 'icons',
      passed: manifestIconsPresent && allManifestIconsExist && !hasMixedPurpose,
      severity: 'error',
      label: 'Icon Files',
      detail: `${icons.length} PNG`,
    },
    {
      id: 'icon-sizes',
      passed: has192 && has512 && hasMaskable512,
      severity: has192 && has512 ? 'warning' : 'error',
      label: 'Icon Sizes',
      detail: [has192 ? '192' : '×192', has512 ? '512' : '×512', hasMaskable512 ? 'maskable' : '×maskable'].join(' · '),
    },
    {
      id: 'start-url',
      passed: startUrlSafe,
      severity: 'error',
      label: 'Start URL',
      detail: manifest.start_url,
    },
    {
      id: 'scope',
      passed: scopeSafe,
      severity: 'error',
      label: 'Scope',
      detail: manifest.scope,
    },
    {
      id: 'service-worker',
      passed: swValid,
      severity: 'error',
      label: 'Service Worker',
      detail: config.cacheVersion,
    },
    {
      id: 'sw-registration',
      passed: swRegValid,
      severity: 'error',
      label: 'SW Registration',
      detail: './sw.js',
    },
    {
      id: 'asset-paths',
      passed: !unsafePathFound && missingAssetIds.length === 0,
      severity: unsafePathFound ? 'error' : 'warning',
      label: 'Asset Paths',
      detail: `${allPackagedPaths.length} files`,
    },
    {
      id: 'offline-page',
      passed: offlineReady,
      severity: 'error',
      label: 'Offline Page',
      detail: config.includeOfflinePage ? 'offline.html' : 'Disabled',
    },
    {
      id: 'cacheable-media',
      passed: mediaWithinBudget,
      severity: 'warning',
      label: 'Cache Budget',
      detail: `${config.maxCacheMb} MB cap`,
    },
    {
      id: 'save-load',
      passed: saveLoadPresent,
      severity: 'error',
      label: 'Save / Load',
      detail: 'localStorage + IndexedDB + JSON',
    },
    {
      id: 'project-identity',
      passed: hasProjectId && hasAppName,
      severity: 'error',
      label: 'Project Identity',
      detail: manifest.name || '—',
    },
  ];

  const isValid = errors.length === 0;
  return {
    isValid,
    isInstallReady: isValid && has192 && has512 && swValid && swRegValid,
    errors,
    warnings,
    checks,
  };
}
