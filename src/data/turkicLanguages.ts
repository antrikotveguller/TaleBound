export type WritingScriptCode = 'Latn' | 'Cyrl' | 'Jpan';

export type TextDirection = 'ltr' | 'rtl';

export type UiVerificationStatus =
  | 'verified'
  | 'partial'
  | 'needs_native_review'
  | 'fallback';

const ACTIVE_SCRIPT_BY_LANG: Readonly<Record<string, WritingScriptCode>> = {
  tr: 'Latn',
  az: 'Latn',
  en: 'Latn',
  es: 'Latn',
  fr: 'Latn',
  ja: 'Jpan',
  ru: 'Cyrl',
};

const RTL_LANGUAGE_CODES = new Set([
  'ar',
  'ckb',
  'dv',
  'fa',
  'he',
  'iw',
  'ps',
  'sd',
  'ug',
  'ur',
  'yi',
]);

/**
 * Returns text direction for TaleBound UI and custom game languages.
 * All 7 built-in UI languages (tr, az, en, ru, es, fr, ja) are LTR.
 * Custom game languages using RTL scripts (e.g. ar, fa, he, ur) resolve to RTL.
 */
export function getLanguageDirection(code?: string): TextDirection {
  return isRtlLanguageCode(code) ? 'rtl' : 'ltr';
}

/**
 * Returns primary writing script hint for active TaleBound languages.
 * Unknown or legacy removed codes safely fall back to Latin (`Latn`).
 */
export function getLanguageScriptHint(code: string): WritingScriptCode {
  if (typeof code !== 'string') return 'Latn';
  const clean = code.trim().toLowerCase().split('-')[0];
  return ACTIVE_SCRIPT_BY_LANG[clean] ?? 'Latn';
}

/**
 * Returns true for standard RTL language tags (e.g. `ar`, `fa-IR`, `he`, `ur`).
 * All 7 built-in TaleBound languages return false.
 */
export function isRtlLanguageCode(code?: string): boolean {
  if (typeof code !== 'string') return false;
  const base = code.trim().toLowerCase().replace(/_/g, '-').split('-')[0];
  return RTL_LANGUAGE_CODES.has(base);
}
