import {CustomGameLanguage, LanguageCode, SceneItem} from '../types/project';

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

/**
 * Exactly 7 active preset game languages:
 * Turkish (`tr`) is the default and ALWAYS first.
 * The remaining 6 languages are sorted alphabetically by their native names.
 */
export const WORLD_PRESET_GAME_LANGUAGES: CustomGameLanguage[] = [
  {code: 'tr', name: 'Türkçe'},
  {code: 'az', name: 'Azərbaycan dili'},
  {code: 'en', name: 'English'},
  {code: 'es', name: 'Español'},
  {code: 'fr', name: 'Français'},
  {code: 'ru', name: 'Русский'},
  {code: 'ja', name: '日本語'},
];

export const PRESET_GAME_LANGUAGES: CustomGameLanguage[] = WORLD_PRESET_GAME_LANGUAGES;

const FORBIDDEN_LANG_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function normalizeLangCode(raw: string): string {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '')
    .slice(0, 16);
  if (!normalized || FORBIDDEN_LANG_KEYS.has(normalized)) return '';
  return normalized;
}

export function getPrimaryLanguageOption(primaryLang: LanguageCode): CustomGameLanguage {
  const code = normalizeLangCode(primaryLang || 'tr') || 'tr';
  const preset = PRESET_GAME_LANGUAGES.find((item) => item.code === code);
  if (preset) return preset;

  // Preserve legacy/custom code display safely when opening older projects.
  return {
    code,
    name: code.toUpperCase(),
  };
}

export function getAllGameLanguages(
  primaryLang: LanguageCode,
  additionalLanguages: CustomGameLanguage[] = [],
): CustomGameLanguage[] {
  const primary = getPrimaryLanguageOption(primaryLang);
  const seen = new Set<string>([primary.code]);
  const list: CustomGameLanguage[] = [primary];

  for (const item of additionalLanguages) {
    const code = normalizeLangCode(item.code);
    if (!code || seen.has(code)) continue;
    seen.add(code);
    list.push({
      code,
      name: item.name.trim() || code.toUpperCase(),
    });
  }

  return list;
}

export interface ResolvedSceneText {
  speakerName: string;
  dialogueText: string;
  usedFallback: boolean;
}

export function resolveSceneText(
  scene: SceneItem | null | undefined,
  activeLangCode: string,
  primaryLangCode: LanguageCode,
): ResolvedSceneText {
  if (!scene) {
    return {
      speakerName: '',
      dialogueText: '',
      usedFallback: false,
    };
  }

  const normalizedPrimary = normalizeLangCode(primaryLangCode) || 'tr';
  const normalizedActive = normalizeLangCode(activeLangCode) || normalizedPrimary;
  if (normalizedActive === normalizedPrimary) {
    return {
      speakerName: scene.speakerName ?? '',
      dialogueText: scene.dialogueText ?? '',
      usedFallback: false,
    };
  }

  const entry = scene.translations?.[normalizedActive];
  const translatedDialogue = entry?.dialogueText ?? '';
  if (translatedDialogue.trim().length > 0) {
    const translatedSpeaker = entry?.speakerName ?? '';
    return {
      speakerName:
        translatedSpeaker.trim().length > 0 ? translatedSpeaker : (scene.speakerName ?? ''),
      dialogueText: translatedDialogue,
      usedFallback: false,
    };
  }

  return {
    speakerName: scene.speakerName ?? '',
    dialogueText: scene.dialogueText ?? '',
    usedFallback: true,
  };
}

export interface MenuDefaultLabels {
  startButtonText: string;
  settingsButtonText: string;
  creditsButtonText: string;
  creditsTitle: string;
  creditsAuthorLabel: string;
  creditsMediaLabel: string;
  creditsThanksLabel: string;
}

export const MAIN_MENU_FACTORY_DEFAULTS: Record<string, MenuDefaultLabels> = {
  tr: {
    startButtonText: 'Oyuna Başla',
    settingsButtonText: 'Ayarlar',
    creditsButtonText: 'Credits',
    creditsTitle: 'Credits',
    creditsAuthorLabel: 'Yapımcı & Yazar',
    creditsMediaLabel: 'Görsel & Ses',
    creditsThanksLabel: 'Teşekkürler',
  },
  az: {
    startButtonText: 'Oyuna Başla',
    settingsButtonText: 'Parametrlər',
    creditsButtonText: 'Müəlliflər',
    creditsTitle: 'Müəlliflər',
    creditsAuthorLabel: 'Yaradıcı və ssenari',
    creditsMediaLabel: 'Qrafika və səs',
    creditsThanksLabel: 'Təşəkkürlər',
  },
  en: {
    startButtonText: 'Start Game',
    settingsButtonText: 'Settings',
    creditsButtonText: 'Credits',
    creditsTitle: 'Credits',
    creditsAuthorLabel: 'Creator & Story',
    creditsMediaLabel: 'Art & Audio',
    creditsThanksLabel: 'Special Thanks',
  },
  es: {
    startButtonText: 'Comenzar juego',
    settingsButtonText: 'Ajustes',
    creditsButtonText: 'Créditos',
    creditsTitle: 'Créditos',
    creditsAuthorLabel: 'Creador e historia',
    creditsMediaLabel: 'Arte y audio',
    creditsThanksLabel: 'Agradecimientos',
  },
  fr: {
    startButtonText: 'Commencer',
    settingsButtonText: 'Paramètres',
    creditsButtonText: 'Crédits',
    creditsTitle: 'Crédits',
    creditsAuthorLabel: 'Création & Histoire',
    creditsMediaLabel: 'Art & Audio',
    creditsThanksLabel: 'Remerciements',
  },
  ja: {
    startButtonText: 'ゲームを始める',
    settingsButtonText: '設定',
    creditsButtonText: 'クレジット',
    creditsTitle: 'クレジット',
    creditsAuthorLabel: '制作・ストーリー',
    creditsMediaLabel: 'グラフィック・音楽',
    creditsThanksLabel: 'スペシャルサンクス',
  },
  ru: {
    startButtonText: 'Начать игру',
    settingsButtonText: 'Настройки',
    creditsButtonText: 'Титры',
    creditsTitle: 'Титры',
    creditsAuthorLabel: 'Автор и сюжет',
    creditsMediaLabel: 'Графика и звук',
    creditsThanksLabel: 'Благодарности',
  },
};

export function getLocalizedMenuDefaults(
  langCode: string,
  fallbackPrimaryLang: LanguageCode = 'tr',
): MenuDefaultLabels {
  const code = normalizeLangCode(langCode);
  if (MAIN_MENU_FACTORY_DEFAULTS[code]) {
    return MAIN_MENU_FACTORY_DEFAULTS[code];
  }
  return (
    MAIN_MENU_FACTORY_DEFAULTS[normalizeLangCode(fallbackPrimaryLang)] ??
    MAIN_MENU_FACTORY_DEFAULTS.tr
  );
}

const FACTORY_ALIASES: Record<keyof MenuDefaultLabels, Set<string>> = {
  startButtonText: new Set([
    ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.startButtonText),
    'Oyuna Basla',
  ]),
  settingsButtonText: new Set([
    ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.settingsButtonText),
  ]),
  creditsButtonText: new Set([
    ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsButtonText),
    'Künye',
  ]),
  creditsTitle: new Set([
    ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsTitle),
    'Künye',
  ]),
  creditsAuthorLabel: new Set([
    ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsAuthorLabel),
  ]),
  creditsMediaLabel: new Set([
    ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsMediaLabel),
  ]),
  creditsThanksLabel: new Set([
    ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsThanksLabel),
  ]),
};

export function isFactoryDefaultMenuLabel(
  field: keyof MenuDefaultLabels,
  value: string | undefined | null,
): boolean {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return true;
  return FACTORY_ALIASES[field].has(trimmed);
}

export interface ResolvedMainMenuTexts {
  gameTitle: string;
  gameSubtitle: string;
  startButtonText: string;
  continueButtonText: string;
  newGameButtonText: string;
  loadButtonText: string;
  saveButtonText: string;
  galleryButtonText: string;
  exitButtonText: string;
  settingsButtonText: string;
  creditsButtonText: string;
  creditsTitle: string;
  creditsAuthorLabel: string;
  creditsAuthorText: string;
  creditsMediaLabel: string;
  creditsMediaText: string;
  creditsThanksLabel: string;
  creditsThanksText: string;
  creditsExtraText: string;
}

export function resolveMainMenuTexts(
  mainMenu: Pick<
    import('../types/project').MainMenuSettings,
    | 'gameTitle'
    | 'gameSubtitle'
    | 'startButtonText'
    | 'continueButtonText'
    | 'newGameButtonText'
    | 'loadButtonText'
    | 'saveButtonText'
    | 'galleryButtonText'
    | 'exitButtonText'
    | 'settingsButtonText'
    | 'creditsButtonText'
    | 'creditsTitle'
    | 'creditsAuthorLabel'
    | 'creditsAuthorText'
    | 'creditsMediaLabel'
    | 'creditsMediaText'
    | 'creditsThanksLabel'
    | 'creditsThanksText'
    | 'creditsExtraText'
    | 'translations'
  >,
  activeLangCode: string,
  primaryLangCode: LanguageCode,
  fallbacks?: {gameTitle?: string; gameSubtitle?: string},
): ResolvedMainMenuTexts {
  const normalizedPrimary = normalizeLangCode(primaryLangCode) || 'tr';
  const active = normalizeLangCode(activeLangCode) || normalizedPrimary;
  const activeTr = active !== normalizedPrimary ? mainMenu.translations?.[active] : undefined;
  const runtimeDefaults = getLocalizedMenuDefaults(active, normalizedPrimary);

  const pickLabel = (field: keyof MenuDefaultLabels): string => {
    const trVal = activeTr?.[field];
    if (typeof trVal === 'string' && trVal.trim().length > 0) {
      return trVal;
    }
    const primaryVal = mainMenu[field];
    if (active !== normalizedPrimary) {
      if (
        typeof primaryVal === 'string' &&
        primaryVal.trim().length > 0 &&
        !isFactoryDefaultMenuLabel(field, primaryVal)
      ) {
        return primaryVal;
      }
      return runtimeDefaults[field];
    }
    if (typeof primaryVal === 'string' && primaryVal.trim().length > 0) {
      return primaryVal;
    }
    return runtimeDefaults[field];
  };

  const pickOptionalMenuBtn = (
    field:
      | 'continueButtonText'
      | 'newGameButtonText'
      | 'loadButtonText'
      | 'saveButtonText'
      | 'galleryButtonText'
      | 'exitButtonText',
  ): string => {
    const trVal = activeTr?.[field];
    if (typeof trVal === 'string' && trVal.trim().length > 0) {
      return trVal.trim();
    }
    const primaryVal = mainMenu[field];
    if (active === normalizedPrimary && typeof primaryVal === 'string' && primaryVal.trim().length > 0) {
      return primaryVal.trim();
    }
    if (active !== normalizedPrimary && typeof primaryVal === 'string' && primaryVal.trim().length > 0) {
      // Allow custom user override only if no active translation exists; runtime t('player.*') handles empty string.
      return '';
    }
    return '';
  };

  const pickContent = (
    field:
      | 'gameTitle'
      | 'gameSubtitle'
      | 'creditsAuthorText'
      | 'creditsMediaText'
      | 'creditsThanksText'
      | 'creditsExtraText',
    extraFallback = '',
  ): string => {
    const trVal = activeTr?.[field];
    if (typeof trVal === 'string' && trVal.trim().length > 0) {
      return trVal;
    }
    const primaryVal = mainMenu[field];
    if (typeof primaryVal === 'string' && primaryVal.trim().length > 0) {
      return primaryVal;
    }
    return extraFallback;
  };

  return {
    gameTitle: pickContent('gameTitle', fallbacks?.gameTitle ?? ''),
    gameSubtitle: pickContent('gameSubtitle', fallbacks?.gameSubtitle ?? ''),
    startButtonText: pickLabel('startButtonText'),
    continueButtonText: pickOptionalMenuBtn('continueButtonText'),
    newGameButtonText: pickOptionalMenuBtn('newGameButtonText'),
    loadButtonText: pickOptionalMenuBtn('loadButtonText'),
    saveButtonText: pickOptionalMenuBtn('saveButtonText'),
    galleryButtonText: pickOptionalMenuBtn('galleryButtonText'),
    exitButtonText: pickOptionalMenuBtn('exitButtonText'),
    settingsButtonText: pickLabel('settingsButtonText'),
    creditsButtonText: pickLabel('creditsButtonText'),
    creditsTitle: pickLabel('creditsTitle'),
    creditsAuthorLabel: pickLabel('creditsAuthorLabel'),
    creditsAuthorText: pickContent('creditsAuthorText'),
    creditsMediaLabel: pickLabel('creditsMediaLabel'),
    creditsMediaText: pickContent('creditsMediaText'),
    creditsThanksLabel: pickLabel('creditsThanksLabel'),
    creditsThanksText: pickContent('creditsThanksText'),
    creditsExtraText: pickContent('creditsExtraText'),
  };
}
