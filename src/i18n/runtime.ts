import {
  getLanguageDirection,
  getLanguageScriptHint,
  TextDirection,
  WritingScriptCode,
} from '../utils/gameLanguages';
import {CoreUiLanguageCode, UiLanguageCode} from '../types/project';
import {tr} from './tr';

export interface TranslationTree {
  readonly [key: string]: string | TranslationTree;
}

export const CORE_LOCALE_CODES = new Set<string>(['tr', 'az', 'en', 'ru', 'es', 'fr', 'ja']);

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

const runtimeDictionaries: Partial<Record<CoreUiLanguageCode, TranslationTree>> = {
  tr,
};

const inFlightLocaleLoads: Partial<Record<CoreUiLanguageCode, Promise<boolean>>> = {};

export function registerLocaleDictionaries(
  dicts: Partial<Record<CoreUiLanguageCode, TranslationTree>>,
): void {
  for (const [code, dict] of Object.entries(dicts) as Array<
    [CoreUiLanguageCode, TranslationTree | undefined]
  >) {
    if (dict) {
      runtimeDictionaries[code] = dict;
    }
  }
}

export function normalizeUiCode(lang: unknown): string {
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

export function isLocaleLoaded(lang: UiLanguageCode): boolean {
  const clean = normalizeUiCode(lang);
  if (!CORE_LOCALE_CODES.has(clean)) return true;
  return Boolean(runtimeDictionaries[clean as CoreUiLanguageCode]);
}

function loadLocaleModule(code: CoreUiLanguageCode): Promise<TranslationTree> {
  switch (code) {
    case 'tr':
      return Promise.resolve(tr);
    case 'az':
      return import('./az').then((m) => m.az);
    case 'en':
      return import('./en').then((m) => m.en);
    case 'es':
      return import('./es').then((m) => m.es);
    case 'fr':
      return import('./fr').then((m) => m.fr);
    case 'ja':
      return import('./ja').then((m) => m.ja);
    case 'ru':
      return import('./ru').then((m) => m.ru);
  }
}

export function ensureLocaleLoaded(lang: UiLanguageCode): Promise<boolean> {
  const clean = normalizeUiCode(lang);
  if (!CORE_LOCALE_CODES.has(clean)) {
    return Promise.resolve(false);
  }
  const code = clean as CoreUiLanguageCode;
  if (runtimeDictionaries[code]) {
    return Promise.resolve(true);
  }
  const existingPromise = inFlightLocaleLoads[code];
  if (existingPromise) {
    return existingPromise;
  }

  const loadPromise = loadLocaleModule(code)
    .then((dict) => {
      runtimeDictionaries[code] = dict;
      delete inFlightLocaleLoads[code];
      return true;
    })
    .catch(() => {
      delete inFlightLocaleLoads[code];
      return false;
    });

  inFlightLocaleLoads[code] = loadPromise;
  return loadPromise;
}

export function getLoadedDictionaryForLang(lang: string): TranslationTree | undefined {
  if (CORE_LOCALE_CODES.has(lang)) {
    return runtimeDictionaries[lang as CoreUiLanguageCode];
  }
  return undefined;
}

export function getNestedValue(dict: TranslationTree | undefined, path: string): string | undefined {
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

  const directDict = getLoadedDictionaryForLang(clean);
  const directVal = getNestedValue(directDict, key);
  if (directVal !== undefined && directVal.trim().length > 0) {
    template = directVal;
    source = 'direct';
    resolvedLang = clean;
  } else {
    for (let i = 0; i < chain.length; i += 1) {
      const candidateLang = chain[i];
      if (candidateLang === clean) continue;
      const candidateDict = getLoadedDictionaryForLang(candidateLang);
      const val = getNestedValue(candidateDict, key);
      if (val !== undefined && val.trim().length > 0) {
        template = val;
        source = 'fallback';
        resolvedLang = candidateLang;
        break;
      }
    }

    if (template === undefined) {
      const trVal = clean !== 'tr' ? getNestedValue(tr, key) : undefined;
      if (trVal !== undefined && trVal.trim().length > 0) {
        template = trVal;
        source = 'fallback';
        resolvedLang = 'tr';
      } else {
        const enDict = runtimeDictionaries.en;
        const enVal = clean !== 'en' ? getNestedValue(enDict, key) : undefined;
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
    directDict &&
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
