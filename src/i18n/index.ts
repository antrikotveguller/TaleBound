import {
  getLanguageDirection,
  getLanguageScriptHint,
  TextDirection,
  UiVerificationStatus,
  WritingScriptCode,
} from '../data/turkicLanguages';
import {CoreUiLanguageCode, UiLanguageCode} from '../types/project';
import {resolveIntlLocale} from '../utils/formatters';
import {az} from './az';
import {
  DEPRECATED_ORPHAN_KEY_SET,
  getTotalUnboundUiStrings,
  INVARIANT_TECHNICAL_KEY_SET,
} from './coverageAudit';
import {en} from './en';
import {es} from './es';
import {fr} from './fr';
import {ja} from './ja';
import {CORE_UI_LANGUAGES} from './languageDetection';
import {ru} from './ru';
import {tr} from './tr';

export interface TranslationTree {
  readonly [key: string]: string | TranslationTree;
}

const CORE_DICTIONARIES: Record<CoreUiLanguageCode, TranslationTree> = {
  tr,
  az,
  en,
  ru,
  es,
  fr,
  ja,
};

const CORE_LOCALE_CODES = new Set<string>(['tr', 'az', 'en', 'ru', 'es', 'fr', 'ja']);

function normalizeUiCode(lang: unknown): string {
  if (typeof lang !== 'string') return 'tr';
  const clean = lang.trim().toLowerCase().replace(/_/g, '-');
  if (!clean) return 'tr';
  if (clean === 'az-az' || clean.startsWith('az-latn')) return 'az';
  if (clean === 'tr-tr') return 'tr';
  if (clean.startsWith('en-')) return 'en';
  if (clean.startsWith('es-')) return 'es';
  if (clean.startsWith('fr-')) return 'fr';
  if (clean.startsWith('ja-')) return 'ja';
  if (clean.startsWith('ru-')) return 'ru';
  return clean;
}

function getDictionaryForLang(lang: string): TranslationTree | undefined {
  if (lang in CORE_DICTIONARIES) {
    return CORE_DICTIONARIES[lang as CoreUiLanguageCode];
  }
  return undefined;
}

function getNestedValue(dict: TranslationTree | undefined, path: string): string | undefined {
  if (!dict) return undefined;
  const parts = path.split('.');
  let current: string | TranslationTree | undefined = dict;
  for (const part of parts) {
    if (!current || typeof current !== 'object') return undefined;
    current = current[part];
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Returns the ordered fallback chain for a language code.
 * Turkish (`tr`) is the default fallback for all unknown/removed codes.
 */
export function getUiFallbackChain(lang: UiLanguageCode): readonly string[] {
  const clean = normalizeUiCode(lang);
  if (clean === 'tr') return ['tr', 'en'];
  if (clean === 'az') return ['az', 'tr', 'en'];
  if (clean === 'en') return ['en', 'tr'];
  if (CORE_LOCALE_CODES.has(clean)) {
    return [clean, 'tr', 'en'];
  }
  // Controlled Turkish fallback for any legacy/removed or unknown code.
  return ['tr', 'en'];
}

const warnedMissingKeys = new Set<string>();

export type TranslationResolutionSource = 'direct' | 'fallback' | 'missing';

export interface TranslationTraceResult {
  readonly key: string;
  readonly requestedLang: string;
  readonly text: string;
  readonly source: TranslationResolutionSource;
  readonly resolvedLang: string | null;
  readonly requestedScript: WritingScriptCode;
  readonly resolvedScript: WritingScriptCode | null;
  readonly requestedDirection: TextDirection;
  readonly resolvedDirection: TextDirection | null;
  readonly scriptMismatch: boolean;
  readonly directionMismatch: boolean;
  readonly fallbackChain: readonly string[];
}

function interpolateParams(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_match, token: string) => {
    const replacement = params[token];
    return replacement !== undefined ? String(replacement) : `{${token}}`;
  });
}

/**
 * Resolves a translation key for `lang` with full audit metadata identifying
 * whether it was matched directly, resolved via a fallback dictionary, or missing.
 */
export function resolveTranslationWithTrace(
  lang: UiLanguageCode,
  key: string,
  params?: Record<string, string | number>,
): TranslationTraceResult {
  const clean = normalizeUiCode(lang);
  const chain = getUiFallbackChain(clean);
  const requestedScript = getLanguageScriptHint(clean);
  const requestedDirection = getLanguageDirection(clean);

  let template: string | undefined;
  let source: TranslationResolutionSource = 'missing';
  let resolvedLang: string | null = null;

  // 1. Direct lookup on the requested active dictionary.
  const directDict = getDictionaryForLang(clean);
  const directVal = getNestedValue(directDict, key);
  if (directVal !== undefined && directVal.trim().length > 0) {
    template = directVal;
    source = 'direct';
    resolvedLang = clean;
  } else {
    // 2. Ordered fallback chain walk (excluding target lang itself).
    for (let i = 0; i < chain.length; i += 1) {
      const candidateLang = chain[i];
      if (candidateLang === clean) continue;
      const candidateDict = getDictionaryForLang(candidateLang);
      const val = getNestedValue(candidateDict, key);
      if (val !== undefined && val.trim().length > 0) {
        template = val;
        source = 'fallback';
        resolvedLang = candidateLang;
        break;
      }
    }

    // 3. Controlled ultimate default: Turkish (`tr`) -> English (`en`).
    if (template === undefined) {
      const trVal = clean !== 'tr' ? getNestedValue(CORE_DICTIONARIES.tr, key) : undefined;
      if (trVal !== undefined && trVal.trim().length > 0) {
        template = trVal;
        source = 'fallback';
        resolvedLang = 'tr';
      } else {
        const enVal = clean !== 'en' ? getNestedValue(CORE_DICTIONARIES.en, key) : undefined;
        if (enVal !== undefined && enVal.trim().length > 0) {
          template = enVal;
          source = 'fallback';
          resolvedLang = 'en';
        }
      }
    }
  }

  const resolvedScript = resolvedLang ? getLanguageScriptHint(resolvedLang) : null;
  const resolvedDirection = resolvedLang ? getLanguageDirection(resolvedLang) : null;

  if (
    source !== 'direct' &&
    CORE_LOCALE_CODES.has(clean) &&
    import.meta.env?.DEV &&
    !warnedMissingKeys.has(`${clean}:${key}`)
  ) {
    warnedMissingKeys.add(`${clean}:${key}`);
    console.warn(`[TaleBound i18n] Missing translation key "${key}" for core locale "${clean}".`);
  }

  return {
    key,
    requestedLang: clean,
    text: interpolateParams(template ?? key, params),
    source,
    resolvedLang,
    requestedScript,
    resolvedScript,
    requestedDirection,
    resolvedDirection,
    scriptMismatch: resolvedScript !== null && resolvedScript !== requestedScript,
    directionMismatch: resolvedDirection !== null && resolvedDirection !== requestedDirection,
    fallbackChain: chain,
  };
}

export function translate(
  lang: UiLanguageCode,
  key: string,
  params?: Record<string, string | number>,
): string {
  return resolveTranslationWithTrace(lang, key, params).text;
}

function collectLeafKeys(node: TranslationTree, prefix = '', out: string[] = []): string[] {
  for (const [k, v] of Object.entries(node)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out.push(next);
    } else if (v && typeof v === 'object') {
      collectLeafKeys(v, next, out);
    }
  }
  return out;
}

let cachedTotalUiKeys: string[] | null = null;
export function getTotalUiKeys(): string[] {
  if (!cachedTotalUiKeys) {
    cachedTotalUiKeys = collectLeafKeys(CORE_DICTIONARIES.tr);
  }
  return cachedTotalUiKeys;
}

let cachedTranslatableUiKeys: string[] | null = null;
export function getTranslatableCoreUiKeys(): string[] {
  if (!cachedTranslatableUiKeys) {
    cachedTranslatableUiKeys = getTotalUiKeys().filter((k) => !INVARIANT_TECHNICAL_KEY_SET.has(k));
  }
  return cachedTranslatableUiKeys;
}

export interface UiLanguageVerificationInfo {
  code: string;
  status: UiVerificationStatus;
  totalCoreKeys: number;
  invariantKeys: number;
  deprecatedKeys: number;
  totalTranslatableCoreKeys: number;
  presentDirectKeys: number;
  missingKeys: number;
  emptyKeys: number;
  invalidOrExtraKeys: number;
  turkishMatches: number;
  turkishMatchesIncludingInvariants: number;
  fallbackKeys: number;
  unboundUiStrings: number;
  verifiedCoveragePct: number;
  translatedKeys: number;
  extraKeys: number;
  totalKeys: number;
  coveragePct: number;
  fallbackChain: readonly string[];
}

export function computeCoveragePct(translated: number, totalKeys: number): number {
  if (totalKeys <= 0 || translated <= 0) return 0;
  if (translated >= totalKeys) return 100;
  const pct = Math.round((translated / totalKeys) * 100);
  return Math.min(99, Math.max(1, pct));
}

export interface EvaluateDictionaryCoverageOptions {
  readonly code: string;
  readonly sourceDict: TranslationTree;
  readonly targetDict: TranslationTree | undefined;
  readonly fallbackDicts: readonly (TranslationTree | undefined)[];
  readonly fallbackChain: readonly string[];
  readonly invariantKeySet?: ReadonlySet<string>;
  readonly deprecatedKeySet?: ReadonlySet<string>;
  readonly unboundUiStrings?: number;
  readonly isSourceTurkish?: boolean;
  readonly isCoreVerifiedLocale?: boolean;
  readonly declaredStatus?: UiVerificationStatus;
  readonly forceNonVerifiedWhenComplete?: boolean;
}

function hasFallbackValue(
  fallbackDicts: readonly (TranslationTree | undefined)[],
  key: string,
): boolean {
  for (const dict of fallbackDicts) {
    const val = getNestedValue(dict, key);
    if (val !== undefined && val.trim().length > 0) {
      return true;
    }
  }
  return false;
}

export function evaluateDictionaryCoverage(
  options: EvaluateDictionaryCoverageOptions,
): UiLanguageVerificationInfo {
  const {
    code,
    sourceDict,
    targetDict,
    fallbackDicts,
    fallbackChain,
    invariantKeySet = INVARIANT_TECHNICAL_KEY_SET,
    deprecatedKeySet = DEPRECATED_ORPHAN_KEY_SET,
    unboundUiStrings = 0,
    isSourceTurkish = false,
    isCoreVerifiedLocale = false,
    declaredStatus,
    forceNonVerifiedWhenComplete = false,
  } = options;

  const allSourceKeys = collectLeafKeys(sourceDict);
  const sourceKeySet = new Set(allSourceKeys);
  const translatableKeys = allSourceKeys.filter((k) => !invariantKeySet.has(k));
  const invariantKeys = allSourceKeys.length - translatableKeys.length;
  const deprecatedKeys = allSourceKeys.filter((k) => deprecatedKeySet.has(k)).length;
  const totalTranslatableCoreKeys = translatableKeys.length;

  let invalidOrExtraKeys = 0;
  if (targetDict) {
    const targetKeys = collectLeafKeys(targetDict);
    for (const tk of targetKeys) {
      if (!sourceKeySet.has(tk)) invalidOrExtraKeys += 1;
    }
  }

  let presentDirectKeys = 0;
  let missingKeys = 0;
  let emptyKeys = 0;
  let turkishMatches = 0;
  let turkishMatchesIncludingInvariants = 0;
  let fallbackKeys = 0;

  if (!isSourceTurkish && targetDict) {
    for (const k of allSourceKeys) {
      if (!invariantKeySet.has(k)) continue;
      const val = getNestedValue(targetDict, k);
      const trVal = getNestedValue(sourceDict, k);
      if (val !== undefined && val.trim().length > 0 && trVal !== undefined && val === trVal) {
        turkishMatchesIncludingInvariants += 1;
      }
    }
  }

  for (const k of translatableKeys) {
    const val = getNestedValue(targetDict, k);
    if (val === undefined) {
      missingKeys += 1;
      if (hasFallbackValue(fallbackDicts, k)) {
        fallbackKeys += 1;
      }
      continue;
    }
    if (val.trim().length === 0) {
      emptyKeys += 1;
      if (hasFallbackValue(fallbackDicts, k)) {
        fallbackKeys += 1;
      }
      continue;
    }
    presentDirectKeys += 1;
    if (!isSourceTurkish) {
      const trVal = getNestedValue(sourceDict, k);
      if (trVal !== undefined && val === trVal) {
        turkishMatches += 1;
        turkishMatchesIncludingInvariants += 1;
      }
    }
  }

  const verifiedCoveragePct = computeCoveragePct(presentDirectKeys, totalTranslatableCoreKeys);
  const isComplete = missingKeys === 0 && emptyKeys === 0;

  let status: UiVerificationStatus;
  if (presentDirectKeys === 0) {
    status = 'fallback';
  } else if (!isComplete) {
    status = declaredStatus === 'needs_native_review' ? 'needs_native_review' : 'partial';
  } else if (declaredStatus === 'needs_native_review' || forceNonVerifiedWhenComplete) {
    status = 'needs_native_review';
  } else if (isCoreVerifiedLocale) {
    status = 'verified';
  } else {
    status = 'needs_native_review';
  }

  return {
    code,
    status,
    totalCoreKeys: allSourceKeys.length,
    invariantKeys,
    deprecatedKeys,
    totalTranslatableCoreKeys,
    presentDirectKeys,
    missingKeys,
    emptyKeys,
    invalidOrExtraKeys,
    turkishMatches,
    turkishMatchesIncludingInvariants,
    fallbackKeys,
    unboundUiStrings,
    verifiedCoveragePct,
    translatedKeys: presentDirectKeys,
    extraKeys: invalidOrExtraKeys,
    totalKeys: totalTranslatableCoreKeys,
    coveragePct: verifiedCoveragePct,
    fallbackChain,
  };
}

function getFallbackDictsForChain(
  primaryCode: string,
  chain: readonly string[],
): (TranslationTree | undefined)[] {
  const dicts: (TranslationTree | undefined)[] = [];
  for (const candidate of chain) {
    if (candidate === primaryCode) continue;
    dicts.push(getDictionaryForLang(candidate));
  }
  if (!chain.includes('tr') && primaryCode !== 'tr') {
    dicts.push(CORE_DICTIONARIES.tr);
  }
  if (!chain.includes('en') && primaryCode !== 'en') {
    dicts.push(CORE_DICTIONARIES.en);
  }
  return dicts;
}

export function getUiLanguageVerificationInfo(lang: UiLanguageCode): UiLanguageVerificationInfo {
  const clean = normalizeUiCode(lang);
  const fallbackChain = getUiFallbackChain(clean);
  const unboundUiStrings = getTotalUnboundUiStrings(clean);

  if (CORE_LOCALE_CODES.has(clean)) {
    return evaluateDictionaryCoverage({
      code: clean,
      sourceDict: CORE_DICTIONARIES.tr,
      targetDict: CORE_DICTIONARIES[clean as CoreUiLanguageCode],
      fallbackDicts: getFallbackDictsForChain(clean, fallbackChain),
      fallbackChain,
      unboundUiStrings,
      isSourceTurkish: clean === 'tr',
      isCoreVerifiedLocale: true,
    });
  }

  // Legacy/removed/unknown language code falls back cleanly to Turkish.
  return evaluateDictionaryCoverage({
    code: clean,
    sourceDict: CORE_DICTIONARIES.tr,
    targetDict: undefined,
    fallbackDicts: [CORE_DICTIONARIES.tr, CORE_DICTIONARIES.en],
    fallbackChain: ['tr', 'en'],
    unboundUiStrings,
    isCoreVerifiedLocale: false,
  });
}

export function getAllRegisteredUiLanguageCodes(): CoreUiLanguageCode[] {
  return CORE_UI_LANGUAGES.map((entry) => entry.code);
}

export function auditAllUiLanguages(): UiLanguageVerificationInfo[] {
  return getAllRegisteredUiLanguageCodes().map((code) => getUiLanguageVerificationInfo(code));
}

export type UiLanguageCategory = 'core';

export interface UiLanguageMetadata {
  readonly code: string;
  readonly nativeName: string;
  readonly nameTr: string;
  readonly nameEn: string;
  readonly category: UiLanguageCategory;
  readonly primaryScript: WritingScriptCode;
  readonly alternateScripts: readonly WritingScriptCode[];
  readonly direction: TextDirection;
  readonly intlLocale: string;
  readonly fallbackChain: readonly string[];
  readonly intermediateFallbacks: readonly string[];
  readonly controlledDefaultTail: readonly string[];
  readonly hasDirectDictionary: boolean;
  readonly verification: UiLanguageVerificationInfo;
}

export const CORE_LANGUAGE_NAMES: Record<
  CoreUiLanguageCode,
  {readonly nameTr: string; readonly nameEn: string}
> = {
  tr: {nameTr: 'Türkçe', nameEn: 'Turkish'},
  az: {nameTr: 'Azerice', nameEn: 'Azerbaijani'},
  en: {nameTr: 'İngilizce', nameEn: 'English'},
  es: {nameTr: 'İspanyolca', nameEn: 'Spanish'},
  fr: {nameTr: 'Fransızca', nameEn: 'French'},
  ja: {nameTr: 'Japonca', nameEn: 'Japanese'},
  ru: {nameTr: 'Rusça', nameEn: 'Russian'},
};

export function getUiLanguageMetadata(lang: UiLanguageCode): UiLanguageMetadata {
  const clean = normalizeUiCode(lang);
  const coreOption = CORE_UI_LANGUAGES.find((c) => c.code === clean) ?? CORE_UI_LANGUAGES[0];
  const fallbackChain = getUiFallbackChain(clean);
  const verification = getUiLanguageVerificationInfo(clean);
  const primaryScript = getLanguageScriptHint(coreOption.code);
  const direction = getLanguageDirection(coreOption.code);
  const intlLocale = resolveIntlLocale(coreOption.code);
  const names = CORE_LANGUAGE_NAMES[coreOption.code];

  return {
    code: clean,
    nativeName: coreOption.nativeName,
    nameTr: names.nameTr,
    nameEn: names.nameEn,
    category: 'core',
    primaryScript,
    alternateScripts: [],
    direction,
    intlLocale,
    fallbackChain,
    intermediateFallbacks: [],
    controlledDefaultTail: fallbackChain.filter((c) => c !== clean),
    hasDirectDictionary: Boolean(getDictionaryForLang(clean)),
    verification,
  };
}

export function getAllUiLanguageMetadata(): UiLanguageMetadata[] {
  return getAllRegisteredUiLanguageCodes().map((code) => getUiLanguageMetadata(code));
}

export function extractPlaceholderTokens(text: string): string[] {
  const matches = text.match(/\{[a-zA-Z0-9_]+\}/g);
  return matches ? [...new Set(matches)].sort() : [];
}
