import type {
  AppDisplayMode,
  AppIconSlotId,
  AppIdentityIcons,
  AppIdentityMetadata,
  AppOrientationMode,
  AssetMeta,
  TaleboundProject,
} from '../types/project';

export const APP_DISPLAY_MODES: readonly AppDisplayMode[] = [
  'standalone',
  'fullscreen',
  'minimal-ui',
  'browser',
] as const;

export const APP_ORIENTATION_MODES: readonly AppOrientationMode[] = [
  'any',
  'landscape',
  'portrait',
] as const;

export interface AppIconSlotSpec {
  id: AppIconSlotId;
  targetWidth: number;
  targetHeight: number;
  minWidth: number;
  minHeight: number;
  requireSquare: boolean;
  requiredForPwa: boolean;
  purpose: 'any' | 'maskable' | 'splash';
  fileNameBase: string;
  manifestSizes: string;
  safeZonePct?: number;
}

export const APP_ICON_SLOT_SPECS: readonly AppIconSlotSpec[] = [
  {
    id: 'favicon',
    targetWidth: 64,
    targetHeight: 64,
    minWidth: 16,
    minHeight: 16,
    requireSquare: true,
    requiredForPwa: true,
    purpose: 'any',
    fileNameBase: 'favicon',
    manifestSizes: '64x64',
  },
  {
    id: 'favicon16',
    targetWidth: 16,
    targetHeight: 16,
    minWidth: 16,
    minHeight: 16,
    requireSquare: true,
    requiredForPwa: false,
    purpose: 'any',
    fileNameBase: 'favicon-16x16',
    manifestSizes: '16x16',
  },
  {
    id: 'favicon32',
    targetWidth: 32,
    targetHeight: 32,
    minWidth: 32,
    minHeight: 32,
    requireSquare: true,
    requiredForPwa: false,
    purpose: 'any',
    fileNameBase: 'favicon-32x32',
    manifestSizes: '32x32',
  },
  {
    id: 'favicon48',
    targetWidth: 48,
    targetHeight: 48,
    minWidth: 48,
    minHeight: 48,
    requireSquare: true,
    requiredForPwa: false,
    purpose: 'any',
    fileNameBase: 'favicon-48x48',
    manifestSizes: '48x48',
  },
  {
    id: 'appleTouchIcon',
    targetWidth: 180,
    targetHeight: 180,
    minWidth: 180,
    minHeight: 180,
    requireSquare: true,
    requiredForPwa: false,
    purpose: 'any',
    fileNameBase: 'apple-touch-icon',
    manifestSizes: '180x180',
  },
  {
    id: 'icon192',
    targetWidth: 192,
    targetHeight: 192,
    minWidth: 192,
    minHeight: 192,
    requireSquare: true,
    requiredForPwa: true,
    purpose: 'any',
    fileNameBase: 'icon-192',
    manifestSizes: '192x192',
  },
  {
    id: 'icon512',
    targetWidth: 512,
    targetHeight: 512,
    minWidth: 512,
    minHeight: 512,
    requireSquare: true,
    requiredForPwa: true,
    purpose: 'any',
    fileNameBase: 'icon-512',
    manifestSizes: '512x512',
  },
  {
    id: 'maskableIcon',
    targetWidth: 512,
    targetHeight: 512,
    minWidth: 512,
    minHeight: 512,
    requireSquare: true,
    requiredForPwa: false,
    purpose: 'maskable',
    fileNameBase: 'icon-maskable-512',
    manifestSizes: '512x512',
    safeZonePct: 80,
  },
  {
    id: 'splashImage',
    targetWidth: 1080,
    targetHeight: 1920,
    minWidth: 320,
    minHeight: 320,
    requireSquare: false,
    requiredForPwa: false,
    purpose: 'splash',
    fileNameBase: 'splash-screen',
    manifestSizes: '1080x1920',
  },
] as const;

export const APP_ICON_SLOT_IDS: readonly AppIconSlotId[] = APP_ICON_SLOT_SPECS.map((s) => s.id);

export const APP_ICON_SLOT_MAP: Readonly<Record<AppIconSlotId, AppIconSlotSpec>> =
  APP_ICON_SLOT_SPECS.reduce(
    (acc, spec) => {
      acc[spec.id] = spec;
      return acc;
    },
    {} as Record<AppIconSlotId, AppIconSlotSpec>,
  );

export const APP_IDENTITY_LIMITS = {
  MAX_APP_NAME_LENGTH: 80,
  MAX_SHORT_NAME_LENGTH: 30,
  RECOMMENDED_SHORT_NAME_MAX: 12,
  MAX_DESCRIPTION_LENGTH: 500,
  MAX_AUTHOR_LENGTH: 120,
  MAX_PATH_HINT_LENGTH: 120,
  MAX_ASSET_ID_LENGTH: 160,
} as const;

export const DEFAULT_APP_THEME_COLOR = '#0F172A';
export const DEFAULT_APP_BACKGROUND_COLOR = '#0F172A';
export const APP_IDENTITY_ICON_FOLDER = 'app-icons';

const SAFE_ICON_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function createEmptyAppIdentityIcons(): AppIdentityIcons {
  return {
    favicon: null,
    favicon16: null,
    favicon32: null,
    favicon48: null,
    appleTouchIcon: null,
    icon192: null,
    icon512: null,
    maskableIcon: null,
    splashImage: null,
  };
}

export function createDefaultAppIdentity(
  project?: Pick<TaleboundProject, 'mainMenu' | 'theme'> | null,
): AppIdentityMetadata {
  const title = project?.mainMenu?.gameTitle?.trim() ?? '';
  const author = project?.mainMenu?.creditsAuthorText?.trim() ?? '';
  const themeColor = normalizeAppHexColor(
    project?.theme?.accentColor,
    DEFAULT_APP_THEME_COLOR,
  );
  const backgroundColor = normalizeAppHexColor(
    project?.theme?.dialogueBgColor,
    DEFAULT_APP_BACKGROUND_COLOR,
  );
  return {
    appName: title.slice(0, APP_IDENTITY_LIMITS.MAX_APP_NAME_LENGTH),
    shortName: title.slice(0, APP_IDENTITY_LIMITS.RECOMMENDED_SHORT_NAME_MAX),
    description: '',
    author: author.slice(0, APP_IDENTITY_LIMITS.MAX_AUTHOR_LENGTH),
    themeColor,
    backgroundColor,
    displayMode: 'standalone',
    orientation: 'any',
    startUrlHint: './',
    scopeHint: './',
    originalSourceAssetId: null,
    icons: createEmptyAppIdentityIcons(),
  };
}

export function isValidAppHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

export function normalizeAppHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  const short = /^#([0-9a-fA-F])([0-9a-fA-F])([0-9a-fA-F])$/.exec(trimmed);
  if (short) {
    return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toUpperCase();
  }
  return fallback;
}

export function isValidAppDisplayMode(value: unknown): value is AppDisplayMode {
  return typeof value === 'string' && (APP_DISPLAY_MODES as readonly string[]).includes(value);
}

export function isValidAppOrientation(value: unknown): value is AppOrientationMode {
  return typeof value === 'string' && (APP_ORIENTATION_MODES as readonly string[]).includes(value);
}

function sanitizePathHint(value: unknown, fallback = './'): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, APP_IDENTITY_LIMITS.MAX_PATH_HINT_LENGTH);
  if (!trimmed) return fallback;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return fallback;
  if (trimmed.includes('..') || trimmed.includes('\\') || trimmed.startsWith('//')) {
    return fallback;
  }
  return trimmed.startsWith('./') || trimmed.startsWith('/') ? trimmed : `./${trimmed}`;
}

function sanitizeAssetId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > APP_IDENTITY_LIMITS.MAX_ASSET_ID_LENGTH) return null;
  if (FORBIDDEN_KEYS.has(trimmed)) return null;
  return trimmed;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.length > maxLen ? value.slice(0, maxLen) : value;
}

export function sanitizeAppIdentity(
  raw: unknown,
  fallbackProject?: Pick<TaleboundProject, 'mainMenu' | 'theme'> | null,
): AppIdentityMetadata {
  const defaults = createDefaultAppIdentity(fallbackProject);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }
  const obj = raw as Record<string, unknown>;
  const rawIcons =
    obj.icons && typeof obj.icons === 'object' && !Array.isArray(obj.icons)
      ? (obj.icons as Record<string, unknown>)
      : {};

  const icons = createEmptyAppIdentityIcons();
  for (const slotId of APP_ICON_SLOT_IDS) {
    icons[slotId] = sanitizeAssetId(
      Object.prototype.hasOwnProperty.call(rawIcons, slotId) ? rawIcons[slotId] : null,
    );
  }

  let derivedFrom: Partial<Record<AppIconSlotId, string>> | undefined;
  if (obj.derivedFrom && typeof obj.derivedFrom === 'object' && !Array.isArray(obj.derivedFrom)) {
    const rawDerived = obj.derivedFrom as Record<string, unknown>;
    const nextDerived: Partial<Record<AppIconSlotId, string>> = {};
    for (const slotId of APP_ICON_SLOT_IDS) {
      if (!Object.prototype.hasOwnProperty.call(rawDerived, slotId)) continue;
      const srcId = sanitizeAssetId(rawDerived[slotId]);
      if (srcId && icons[slotId]) {
        nextDerived[slotId] = srcId;
      }
    }
    if (Object.keys(nextDerived).length > 0) {
      derivedFrom = nextDerived;
    }
  }

  return {
    appName:
      typeof obj.appName === 'string'
        ? sanitizeText(obj.appName, APP_IDENTITY_LIMITS.MAX_APP_NAME_LENGTH)
        : defaults.appName,
    shortName:
      typeof obj.shortName === 'string'
        ? sanitizeText(obj.shortName, APP_IDENTITY_LIMITS.MAX_SHORT_NAME_LENGTH)
        : defaults.shortName,
    description:
      typeof obj.description === 'string'
        ? sanitizeText(obj.description, APP_IDENTITY_LIMITS.MAX_DESCRIPTION_LENGTH)
        : defaults.description,
    author:
      typeof obj.author === 'string'
        ? sanitizeText(obj.author, APP_IDENTITY_LIMITS.MAX_AUTHOR_LENGTH)
        : defaults.author,
    themeColor: normalizeAppHexColor(obj.themeColor, defaults.themeColor),
    backgroundColor: normalizeAppHexColor(obj.backgroundColor, defaults.backgroundColor),
    displayMode: isValidAppDisplayMode(obj.displayMode) ? obj.displayMode : defaults.displayMode,
    orientation: isValidAppOrientation(obj.orientation) ? obj.orientation : defaults.orientation,
    startUrlHint: sanitizePathHint(obj.startUrlHint, './'),
    scopeHint: sanitizePathHint(obj.scopeHint, './'),
    originalSourceAssetId: sanitizeAssetId(obj.originalSourceAssetId),
    icons,
    ...(derivedFrom ? {derivedFrom} : {}),
  };
}

export function collectAppIdentityAssetIds(
  identity: AppIdentityMetadata | null | undefined,
): string[] {
  if (!identity) return [];
  const ids = new Set<string>();
  if (identity.originalSourceAssetId) {
    ids.add(identity.originalSourceAssetId);
  }
  for (const slotId of APP_ICON_SLOT_IDS) {
    const id = identity.icons[slotId];
    if (id) ids.add(id);
  }
  return Array.from(ids);
}

export function countAppIdentityAssetUsages(
  identity: AppIdentityMetadata | null | undefined,
  assetId: string,
): number {
  if (!identity || !assetId) return 0;
  let count = 0;
  if (identity.originalSourceAssetId === assetId) count += 1;
  for (const slotId of APP_ICON_SLOT_IDS) {
    if (identity.icons[slotId] === assetId) count += 1;
  }
  return count;
}

export type AppIdentityIssueSeverity = 'error' | 'warning';

export type AppIdentityIssueCode =
  | 'missing-app-name'
  | 'missing-short-name'
  | 'short-name-too-long'
  | 'missing-description'
  | 'missing-author'
  | 'invalid-theme-color'
  | 'invalid-bg-color'
  | 'low-color-contrast'
  | 'missing-required-icon'
  | 'missing-recommended-icon'
  | 'broken-asset-ref'
  | 'invalid-asset-kind'
  | 'invalid-asset-mime'
  | 'icon-not-square'
  | 'icon-too-small';

export interface AppIdentityValidationIssue {
  code: AppIdentityIssueCode;
  severity: AppIdentityIssueSeverity;
  field?: keyof AppIdentityMetadata | AppIconSlotId;
  slotId?: AppIconSlotId;
  expectedWidth?: number;
  expectedHeight?: number;
  actualWidth?: number;
  actualHeight?: number;
}

export interface AppIdentityValidationReport {
  issues: AppIdentityValidationIssue[];
  errors: AppIdentityValidationIssue[];
  warnings: AppIdentityValidationIssue[];
  readinessScore: number;
  isManifestReady: boolean;
  configuredIconCount: number;
  totalIconSlots: number;
  checklist: {
    hasIdentityFields: boolean;
    hasColors: boolean;
    hasFavicon: boolean;
    hasPwaIcons: boolean;
    hasMaskableIcon: boolean;
    hasAppleTouchIcon: boolean;
    hasSplashImage: boolean;
  };
}

function hexLuminance(hex: string): number {
  const clean = normalizeAppHexColor(hex, '#000000').slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const ch = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

export function computeHexContrastRatio(hexA: string, hexB: string): number {
  const lumA = hexLuminance(hexA);
  const lumB = hexLuminance(hexB);
  const light = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);
  return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
}

export function pickReadableForeground(bgHex: string): '#FFFFFF' | '#0F172A' {
  const darkContrast = computeHexContrastRatio(bgHex, '#0F172A');
  const lightContrast = computeHexContrastRatio(bgHex, '#FFFFFF');
  return lightContrast >= darkContrast ? '#FFFFFF' : '#0F172A';
}

export function validateAppIdentity(
  identityInput: AppIdentityMetadata | null | undefined,
  assetMetas: readonly Pick<AssetMeta, 'assetId' | 'kind' | 'mimeType' | 'width' | 'height'>[],
): AppIdentityValidationReport {
  const identity = identityInput ?? createDefaultAppIdentity();
  const assetMap = new Map(assetMetas.map((m) => [m.assetId, m]));
  const issues: AppIdentityValidationIssue[] = [];

  const appName = identity.appName.trim();
  const shortName = identity.shortName.trim();
  const description = identity.description.trim();
  const author = identity.author.trim();

  if (!appName) {
    issues.push({code: 'missing-app-name', severity: 'error', field: 'appName'});
  }
  if (!shortName) {
    issues.push({code: 'missing-short-name', severity: 'error', field: 'shortName'});
  } else if (shortName.length > APP_IDENTITY_LIMITS.RECOMMENDED_SHORT_NAME_MAX) {
    issues.push({code: 'short-name-too-long', severity: 'warning', field: 'shortName'});
  }
  if (!description) {
    issues.push({code: 'missing-description', severity: 'warning', field: 'description'});
  }
  if (!author) {
    issues.push({code: 'missing-author', severity: 'warning', field: 'author'});
  }

  const themeValid = isValidAppHexColor(identity.themeColor);
  const bgValid = isValidAppHexColor(identity.backgroundColor);
  if (!themeValid) {
    issues.push({code: 'invalid-theme-color', severity: 'error', field: 'themeColor'});
  }
  if (!bgValid) {
    issues.push({code: 'invalid-bg-color', severity: 'error', field: 'backgroundColor'});
  }

  let configuredIconCount = 0;

  if (identity.originalSourceAssetId && !assetMap.has(identity.originalSourceAssetId)) {
    issues.push({
      code: 'broken-asset-ref',
      severity: 'warning',
      field: 'originalSourceAssetId',
    });
  }

  for (const spec of APP_ICON_SLOT_SPECS) {
    const assetId = identity.icons[spec.id];
    if (!assetId) {
      issues.push({
        code: spec.requiredForPwa ? 'missing-required-icon' : 'missing-recommended-icon',
        severity: spec.requiredForPwa ? 'error' : 'warning',
        field: spec.id,
        slotId: spec.id,
        expectedWidth: spec.targetWidth,
        expectedHeight: spec.targetHeight,
      });
      continue;
    }

    configuredIconCount += 1;
    const meta = assetMap.get(assetId);
    if (!meta) {
      issues.push({
        code: 'broken-asset-ref',
        severity: 'error',
        field: spec.id,
        slotId: spec.id,
      });
      continue;
    }
    if (meta.kind !== 'image') {
      issues.push({
        code: 'invalid-asset-kind',
        severity: 'error',
        field: spec.id,
        slotId: spec.id,
      });
      continue;
    }
    const normMime = meta.mimeType.split(';')[0].trim().toLowerCase();
    if (!SAFE_ICON_MIMES.has(normMime)) {
      issues.push({
        code: 'invalid-asset-mime',
        severity: 'error',
        field: spec.id,
        slotId: spec.id,
      });
    }
    if (meta.width && meta.height) {
      if (spec.requireSquare && meta.width !== meta.height) {
        issues.push({
          code: 'icon-not-square',
          severity: 'warning',
          field: spec.id,
          slotId: spec.id,
          expectedWidth: spec.targetWidth,
          expectedHeight: spec.targetHeight,
          actualWidth: meta.width,
          actualHeight: meta.height,
        });
      }
      if (meta.width < spec.minWidth || meta.height < spec.minHeight) {
        issues.push({
          code: 'icon-too-small',
          severity: spec.requiredForPwa ? 'error' : 'warning',
          field: spec.id,
          slotId: spec.id,
          expectedWidth: spec.minWidth,
          expectedHeight: spec.minHeight,
          actualWidth: meta.width,
          actualHeight: meta.height,
        });
      }
    }
  }

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  const isSlotValid = (slotId: AppIconSlotId) => {
    const id = identity.icons[slotId];
    if (!id) return false;
    const meta = assetMap.get(id);
    if (!meta || meta.kind !== 'image') return false;
    return SAFE_ICON_MIMES.has(meta.mimeType.split(';')[0].trim().toLowerCase());
  };

  const checklist = {
    hasIdentityFields: Boolean(appName && shortName && description && author),
    hasColors: themeValid && bgValid,
    hasFavicon: isSlotValid('favicon'),
    hasPwaIcons: isSlotValid('icon192') && isSlotValid('icon512'),
    hasMaskableIcon: isSlotValid('maskableIcon'),
    hasAppleTouchIcon: isSlotValid('appleTouchIcon'),
    hasSplashImage: isSlotValid('splashImage'),
  };

  // Weighted readiness score (0..100)
  let score = 0;
  if (appName) score += 15;
  if (shortName) score += 10;
  if (description) score += 5;
  if (author) score += 5;
  if (themeValid && bgValid) score += 10;
  if (checklist.hasFavicon) score += 10;
  if (isSlotValid('favicon16') || isSlotValid('favicon32') || isSlotValid('favicon48')) score += 5;
  if (isSlotValid('appleTouchIcon')) score += 10;
  if (isSlotValid('icon192')) score += 10;
  if (isSlotValid('icon512')) score += 10;
  if (isSlotValid('maskableIcon')) score += 5;
  if (isSlotValid('splashImage')) score += 5;

  return {
    issues,
    errors,
    warnings,
    readinessScore: Math.min(100, score),
    isManifestReady: errors.length === 0,
    configuredIconCount,
    totalIconSlots: APP_ICON_SLOT_SPECS.length,
    checklist,
  };
}

export interface FutureWebAppManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: 'any' | 'maskable';
}

export interface FutureWebAppManifestDraft {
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
  icons: FutureWebAppManifestIcon[];
  talebound_meta: {
    author: string;
    has_splash_image: boolean;
    favicon_asset_id: string | null;
    apple_touch_icon_asset_id: string | null;
    splash_image_asset_id: string | null;
    schema_ready_for_pwa: true;
  };
}

/**
 * Pure read-only structural draft showing how `AppIdentityMetadata` maps 1:1 to a
 * future W3C Web App Manifest. Does NOT package, write, or export any PWA files.
 */
export function buildFutureWebAppManifestDraft(
  identityInput: AppIdentityMetadata | null | undefined,
  project: Pick<TaleboundProject, 'gameLanguage' | 'mainMenu' | 'theme'>,
  assetMetas: readonly Pick<AssetMeta, 'assetId' | 'mimeType' | 'width' | 'height'>[],
): FutureWebAppManifestDraft {
  const identity = identityInput ?? createDefaultAppIdentity(project);
  const assetMap = new Map(assetMetas.map((m) => [m.assetId, m]));
  const name = identity.appName.trim() || project.mainMenu.gameTitle.trim() || 'TaleBound Game';
  const shortName =
    identity.shortName.trim() || name.slice(0, APP_IDENTITY_LIMITS.RECOMMENDED_SHORT_NAME_MAX);

  const manifestIcons: FutureWebAppManifestIcon[] = [];
  const iconSlotOrder: AppIconSlotId[] = [
    'favicon16',
    'favicon32',
    'favicon48',
    'icon192',
    'icon512',
    'maskableIcon',
  ];

  for (const slotId of iconSlotOrder) {
    const assetId = identity.icons[slotId];
    if (!assetId) continue;
    const spec = APP_ICON_SLOT_MAP[slotId];
    const meta = assetMap.get(assetId);
    const sizes =
      meta?.width && meta?.height ? `${meta.width}x${meta.height}` : spec.manifestSizes;
    const type = meta?.mimeType || 'image/png';
    manifestIcons.push({
      src: `./icons/${spec.fileNameBase}.png`,
      sizes,
      type,
      purpose: spec.purpose === 'maskable' ? 'maskable' : 'any',
    });
  }

  return {
    id: identity.startUrlHint || './',
    name,
    short_name: shortName,
    description: identity.description.trim(),
    lang: project.gameLanguage || 'tr',
    start_url: identity.startUrlHint || './',
    scope: identity.scopeHint || './',
    display: identity.displayMode,
    orientation: identity.orientation,
    theme_color: normalizeAppHexColor(identity.themeColor, DEFAULT_APP_THEME_COLOR),
    background_color: normalizeAppHexColor(
      identity.backgroundColor,
      DEFAULT_APP_BACKGROUND_COLOR,
    ),
    categories: ['games'],
    icons: manifestIcons,
    talebound_meta: {
      author: identity.author.trim(),
      has_splash_image: Boolean(identity.icons.splashImage),
      favicon_asset_id: identity.icons.favicon,
      apple_touch_icon_asset_id: identity.icons.appleTouchIcon,
      splash_image_asset_id: identity.icons.splashImage,
      schema_ready_for_pwa: true,
    },
  };
}
