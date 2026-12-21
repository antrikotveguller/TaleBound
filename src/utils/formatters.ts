import {resolveCoreUiFallback} from '../i18n/languageDetection';
import {UiLanguageCode} from '../types/project';

const INTL_LOCALE_MAP: Record<string, string> = {
  tr: 'tr-TR',
  az: 'az-AZ',
  en: 'en-US',
  ru: 'ru-RU',
  es: 'es-ES',
  fr: 'fr-FR',
  ja: 'ja-JP',
};

function isIntlDateLocaleSupported(tag: string): boolean {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf([tag]).length > 0;
  } catch {
    return false;
  }
}

/**
 * Resolves a verified Intl locale tag for date/number formatting across the 7 supported languages.
 * Unknown or legacy removed codes safely fall back to Turkish (`tr-TR`).
 */
export function resolveIntlLocale(lang: UiLanguageCode = 'tr'): string {
  const fallbackCore = resolveCoreUiFallback(lang);
  const direct = INTL_LOCALE_MAP[fallbackCore];
  if (direct && isIntlDateLocaleSupported(direct)) {
    return direct;
  }
  return 'tr-TR';
}

export function hexToRgba(hex: string, opacity: number): string {
  const clean = hex.replace('#', '').trim();
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);

  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);

  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(18, 22, 34, ${opacity})`;
  }

  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, opacity))})`;
}

export function formatNumberTr(
  value: number,
  lang: UiLanguageCode = 'tr',
  options?: Intl.NumberFormatOptions,
): string {
  try {
    const intlLocale = resolveIntlLocale(lang);
    return new Intl.NumberFormat(intlLocale, options).format(value);
  } catch {
    return String(value);
  }
}

export function formatBytesTr(bytes: number, lang: UiLanguageCode = 'tr'): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  const fallback = resolveCoreUiFallback(lang);
  const sep = fallback === 'en' || fallback === 'ja' ? '.' : ',';
  if (kb < 1024) return `${kb.toFixed(1).replace('.', sep)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2).replace('.', sep)} MB`;
}

export function formatTimestampTr(timestamp: number, lang: UiLanguageCode = 'tr'): string {
  try {
    const intlLocale = resolveIntlLocale(lang);
    return new Intl.DateTimeFormat(intlLocale, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: 'short',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}
