import {CoreUiLanguageCode, UiLanguageCode} from '../types/project';

export interface UiLanguageOption {
  code: CoreUiLanguageCode;
  nativeName: string;
  shortCode: string;
}

/**
 * Exactly 7 active UI languages.
 * Turkish (`tr`) is the default and ALWAYS first.
 * The remaining 6 languages are sorted alphabetically by their native names:
 * Azərbaycan dili, English, Español, Français, 日本語, Русский.
 */
export const CORE_UI_LANGUAGES: UiLanguageOption[] = [
  {code: 'tr', nativeName: 'Türkçe', shortCode: 'TR'},
  {code: 'az', nativeName: 'Azərbaycan dili', shortCode: 'AZ'},
  {code: 'en', nativeName: 'English', shortCode: 'EN'},
  {code: 'es', nativeName: 'Español', shortCode: 'ES'},
  {code: 'fr', nativeName: 'Français', shortCode: 'FR'},
  {code: 'ru', nativeName: 'Русский', shortCode: 'RU'},
  {code: 'ja', nativeName: '日本語', shortCode: 'JA'},
];

const UI_LANGUAGE_COLLATOR = new Intl.Collator(['tr', 'en'], {
  sensitivity: 'base',
  numeric: true,
});

/**
 * Sorts UI language options so Turkish (`tr`) is ALWAYS first and every other
 * language is ordered alphabetically by its displayed own name (`nativeName`)
 * using Unicode-aware collation.
 */
export function sortUiLanguagesWithTurkishFirst<T extends {code: string; nativeName: string}>(
  items: readonly T[],
): T[] {
  return [...items].sort((a, b) => {
    const aIsTr = a.code.toLowerCase() === 'tr';
    const bIsTr = b.code.toLowerCase() === 'tr';
    if (aIsTr && !bIsTr) return -1;
    if (!aIsTr && bIsTr) return 1;
    const byName = UI_LANGUAGE_COLLATOR.compare(a.nativeName, b.nativeName);
    if (byName !== 0) return byName;
    return UI_LANGUAGE_COLLATOR.compare(a.code, b.code);
  });
}

/** Backward-compatible export preserving the 7 verified studio locales. */
export const SUPPORTED_UI_LANGUAGES: UiLanguageOption[] = CORE_UI_LANGUAGES;

export const MANUAL_UI_LANGUAGE_STORAGE_KEY = 'talebound_manual_ui_language';

const VALID_CORE_UI_LANGS = new Set<string>(['tr', 'az', 'en', 'ru', 'es', 'fr', 'ja']);

function normalizeAlias(raw: string): string {
  const clean = raw.trim().toLowerCase().replace(/_/g, '-');
  if (clean === 'az-az' || clean.startsWith('az-latn')) return 'az';
  if (clean === 'tr-tr') return 'tr';
  if (clean.startsWith('en-')) return 'en';
  if (clean.startsWith('es-')) return 'es';
  if (clean.startsWith('fr-')) return 'fr';
  if (clean.startsWith('ja-')) return 'ja';
  if (clean.startsWith('ru-')) return 'ru';
  return clean;
}

export function isCoreUiLanguage(val: unknown): val is CoreUiLanguageCode {
  if (typeof val !== 'string') return false;
  return VALID_CORE_UI_LANGS.has(normalizeAlias(val));
}

export function isValidUiLanguage(val: unknown): val is CoreUiLanguageCode {
  return isCoreUiLanguage(val);
}

/**
 * Resolves any known or legacy/removed language code to a valid core UI language.
 * Unknown or removed codes safely fall back to Turkish (`tr`).
 */
export function resolveCoreUiFallback(lang: UiLanguageCode): CoreUiLanguageCode {
  if (typeof lang !== 'string') return 'tr';
  const normalized = normalizeAlias(lang);
  if (VALID_CORE_UI_LANGS.has(normalized)) return normalized as CoreUiLanguageCode;
  return 'tr';
}

export function matchUiLanguagePrefix(raw: unknown): CoreUiLanguageCode | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!cleaned) return null;

  const directAlias = normalizeAlias(cleaned);
  if (VALID_CORE_UI_LANGS.has(directAlias)) return directAlias as CoreUiLanguageCode;

  const primary = cleaned.split('-')[0];
  if (primary === 'aze' || primary === 'azj') return 'az';
  if (primary === 'tur') return 'tr';
  if (primary === 'eng') return 'en';
  if (primary === 'spa') return 'es';
  if (primary === 'fra' || primary === 'fre') return 'fr';
  if (primary === 'jpn') return 'ja';
  if (primary === 'rus') return 'ru';
  if (VALID_CORE_UI_LANGS.has(primary)) return primary as CoreUiLanguageCode;

  return null;
}

export function detectSystemUiLanguage(
  navigatorLike: {language?: string; languages?: readonly string[]} | undefined =
    typeof navigator !== 'undefined' ? navigator : undefined,
): CoreUiLanguageCode {
  if (!navigatorLike) return 'tr';

  const candidates: string[] = [];
  if (Array.isArray(navigatorLike.languages)) {
    for (const item of navigatorLike.languages) {
      if (typeof item === 'string' && item.trim()) {
        candidates.push(item);
      }
    }
  }
  if (typeof navigatorLike.language === 'string' && navigatorLike.language.trim()) {
    candidates.push(navigatorLike.language);
  }

  for (const candidate of candidates) {
    const matched = matchUiLanguagePrefix(candidate);
    if (matched) return matched;
  }

  return 'tr';
}

export function getSavedManualUiLanguage(): CoreUiLanguageCode | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(MANUAL_UI_LANGUAGE_STORAGE_KEY);
    if (!raw) return null;
    const normalized = normalizeAlias(raw);
    return VALID_CORE_UI_LANGS.has(normalized) ? (normalized as CoreUiLanguageCode) : null;
  } catch {
    return null;
  }
}

export function saveManualUiLanguage(lang: UiLanguageCode): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!isValidUiLanguage(lang)) return;
    window.localStorage.setItem(MANUAL_UI_LANGUAGE_STORAGE_KEY, normalizeAlias(lang));
  } catch {
    // Ignore storage access failures inside restricted frames
  }
}

export function clearSavedManualUiLanguage(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(MANUAL_UI_LANGUAGE_STORAGE_KEY);
  } catch {
    // Ignore storage access failures inside restricted frames
  }
}

export function getInitialUiLanguage(): CoreUiLanguageCode {
  return getSavedManualUiLanguage() ?? detectSystemUiLanguage();
}
