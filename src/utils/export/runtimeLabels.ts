import {MAIN_MENU_FACTORY_DEFAULTS} from '../gameLanguages';

export interface ExportRuntimeLabels {
  defaultTitle: string;
  defaultStartBtn: string;
  defaultSettingsBtn: string;
  defaultCreditsBtn: string;
  settingsTitle: string;
  creditsTitleFallback: string;
  creditsAuthorLabel: string;
  creditsMediaLabel: string;
  creditsThanksLabel: string;
  volumeLabel: string;
  soundLabel: string;
  soundOn: string;
  soundOff: string;
  languageLabel: string;
  noCreditsEntered: string;
  unmute: string;
  mute: string;
  fullscreen: string;
  exitFullscreen: string;
  homeBtn: string;
  endedTitle: string;
  replayBtn: string;
  backToMenu: string;
  waitingMotion: string;
  prevScene: string;
  nextScene: string;
  finishStory: string;
  completeText: string;
  clickToComplete: string;
  clickToContinue: string;
  introSkipHint: string;
}

export const EXPORT_RUNTIME_LABELS: Record<string, ExportRuntimeLabels> = {
  tr: {
    defaultTitle: 'TaleBound Oyunu',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.tr.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.tr.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsButtonText,
    settingsTitle: 'Ayarlar',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.tr.creditsThanksLabel,
    volumeLabel: 'Ses Düzeyi',
    soundLabel: 'Ses Durumu',
    soundOn: 'Açık',
    soundOff: 'Sessiz',
    languageLabel: 'Oyun Dili',
    noCreditsEntered: 'Credits bilgisi henüz girilmedi.',
    unmute: 'Sesi Aç',
    mute: 'Sesi Kapat',
    fullscreen: 'Tam Ekran',
    exitFullscreen: 'Tam Ekrandan Çık',
    homeBtn: 'Ana Menü',
    endedTitle: 'Hikâye Tamamlandı',
    replayBtn: 'Baştan Oyna',
    backToMenu: 'Ana Menüye Dön',
    waitingMotion: 'Karakter hareketi tamamlanıyor...',
    prevScene: 'Önceki Sahne',
    nextScene: 'Sonraki Sahne',
    finishStory: 'Hikâyeyi Bitir',
    completeText: 'Metni Tamamla',
    clickToComplete: 'Tamamlamak için tıklayın',
    clickToContinue: 'İlerlemek için tıklayın',
    introSkipHint: 'Atlamak için tıklayın veya Esc tuşuna basın',
  },
  az: {
    defaultTitle: 'TaleBound Oyunu',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.az.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.az.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.az.creditsButtonText,
    settingsTitle: 'Parametrlər',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.az.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.az.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.az.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.az.creditsThanksLabel,
    volumeLabel: 'Səs Səviyyəsi',
    soundLabel: 'Səs',
    soundOn: 'Açıq',
    soundOff: 'Səssiz',
    languageLabel: 'Oyun Dili',
    noCreditsEntered: 'Müəlliflər barədə məlumat hələ daxil edilməyib.',
    unmute: 'Səsi Aç',
    mute: 'Səsi Bağla',
    fullscreen: 'Tam Ekran',
    exitFullscreen: 'Tam Ekrandan Çıx',
    homeBtn: 'Əsas Menyu',
    endedTitle: 'Hekayə Tamamlandı',
    replayBtn: 'Başdan Oyna',
    backToMenu: 'Əsas Menyuya Qayıt',
    waitingMotion: 'Personaj hərəkəti tamamlanır...',
    prevScene: 'Əvvəlki Səhnə',
    nextScene: 'Növbəti Səhnə',
    finishStory: 'Hekayəni Bitir',
    completeText: 'Mətni Tamamla',
    clickToComplete: 'Tamamlamaq üçün klikləyin',
    clickToContinue: 'Davam etmək üçün klikləyin',
    introSkipHint: 'Keçmək üçün klikləyin və ya ESC düyməsini basın',
  },
  en: {
    defaultTitle: 'TaleBound Game',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.en.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.en.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.en.creditsButtonText,
    settingsTitle: 'Settings',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.en.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.en.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.en.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.en.creditsThanksLabel,
    volumeLabel: 'Volume',
    soundLabel: 'Sound',
    soundOn: 'On',
    soundOff: 'Muted',
    languageLabel: 'Game Language',
    noCreditsEntered: 'No credits entered yet.',
    unmute: 'Unmute',
    mute: 'Mute',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    homeBtn: 'Main Menu',
    endedTitle: 'Story Complete',
    replayBtn: 'Play Again',
    backToMenu: 'Back to Main Menu',
    waitingMotion: 'Character movement in progress...',
    prevScene: 'Previous Scene',
    nextScene: 'Next Scene',
    finishStory: 'Finish Story',
    completeText: 'Complete Text',
    clickToComplete: 'Click to complete',
    clickToContinue: 'Click to continue',
    introSkipHint: 'Click anywhere or press Esc to skip',
  },
  es: {
    defaultTitle: 'Juego TaleBound',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.es.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.es.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.es.creditsButtonText,
    settingsTitle: 'Ajustes',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.es.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.es.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.es.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.es.creditsThanksLabel,
    volumeLabel: 'Volumen',
    soundLabel: 'Sonido',
    soundOn: 'Activado',
    soundOff: 'Silenciado',
    languageLabel: 'Idioma del juego',
    noCreditsEntered: 'Aún no se han ingresado créditos.',
    unmute: 'Activar sonido',
    mute: 'Silenciar',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    homeBtn: 'Menú principal',
    endedTitle: 'Historia completada',
    replayBtn: 'Jugar de nuevo',
    backToMenu: 'Volver al menú principal',
    waitingMotion: 'Movimiento del personaje en curso...',
    prevScene: 'Escena anterior',
    nextScene: 'Siguiente escena',
    finishStory: 'Finalizar historia',
    completeText: 'Completar texto',
    clickToComplete: 'Haz clic para completar',
    clickToContinue: 'Haz clic para continuar',
    introSkipHint: 'Haz clic o pulsa Esc para omitir',
  },
  fr: {
    defaultTitle: 'Jeu TaleBound',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.fr.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.fr.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsButtonText,
    settingsTitle: 'Paramètres',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.fr.creditsThanksLabel,
    volumeLabel: 'Volume',
    soundLabel: 'Son',
    soundOn: 'Activé',
    soundOff: 'Muet',
    languageLabel: 'Langue du jeu',
    noCreditsEntered: 'Aucun crédit saisi pour le moment.',
    unmute: 'Activer le son',
    mute: 'Couper le son',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    homeBtn: 'Menu principal',
    endedTitle: 'Histoire terminée',
    replayBtn: 'Rejouer',
    backToMenu: 'Retour au menu principal',
    waitingMotion: 'Déplacement du personnage en cours...',
    prevScene: 'Scène précédente',
    nextScene: 'Scène suivante',
    finishStory: 'Terminer l’histoire',
    completeText: 'Compléter le texte',
    clickToComplete: 'Cliquer pour compléter',
    clickToContinue: 'Cliquer pour continuer',
    introSkipHint: 'Cliquez ou appuyez sur Échap pour passer',
  },
  ja: {
    defaultTitle: 'TaleBound ゲーム',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.ja.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.ja.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsButtonText,
    settingsTitle: '設定',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.ja.creditsThanksLabel,
    volumeLabel: '音量',
    soundLabel: 'サウンド',
    soundOn: 'オン',
    soundOff: 'ミュート',
    languageLabel: 'ゲーム言語',
    noCreditsEntered: 'クレジットはまだ入力されていません。',
    unmute: 'ミュート解除',
    mute: 'ミュート',
    fullscreen: '全画面表示',
    exitFullscreen: '全画面解除',
    homeBtn: 'メインメニュー',
    endedTitle: 'ストーリー完了',
    replayBtn: '最初からやり直す',
    backToMenu: 'メインメニューへ',
    waitingMotion: 'キャラクター移動中...',
    prevScene: '前のシーン',
    nextScene: '次のシーン',
    finishStory: 'ストーリーを終える',
    completeText: 'テキストを完了',
    clickToComplete: 'クリックして全文表示',
    clickToContinue: 'クリックして進む',
    introSkipHint: 'クリックまたは Esc キーでスキップ',
  },
  ru: {
    defaultTitle: 'Игра TaleBound',
    defaultStartBtn: MAIN_MENU_FACTORY_DEFAULTS.ru.startButtonText,
    defaultSettingsBtn: MAIN_MENU_FACTORY_DEFAULTS.ru.settingsButtonText,
    defaultCreditsBtn: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsButtonText,
    settingsTitle: 'Настройки',
    creditsTitleFallback: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsTitle,
    creditsAuthorLabel: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsAuthorLabel,
    creditsMediaLabel: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsMediaLabel,
    creditsThanksLabel: MAIN_MENU_FACTORY_DEFAULTS.ru.creditsThanksLabel,
    volumeLabel: 'Громкость',
    soundLabel: 'Звук',
    soundOn: 'Вкл.',
    soundOff: 'Выкл.',
    languageLabel: 'Язык игры',
    noCreditsEntered: 'Титры ещё не заполнены.',
    unmute: 'Включить звук',
    mute: 'Без звука',
    fullscreen: 'Полный экран',
    exitFullscreen: 'Выйти из полного экрана',
    homeBtn: 'Главное меню',
    endedTitle: 'История завершена',
    replayBtn: 'Играть снова',
    backToMenu: 'В главное меню',
    waitingMotion: 'Движение персонажа...',
    prevScene: 'Предыдущая сцена',
    nextScene: 'Следующая сцена',
    finishStory: 'Завершить историю',
    completeText: 'Показать весь текст',
    clickToComplete: 'Нажмите, чтобы завершить текст',
    clickToContinue: 'Нажмите, чтобы продолжить',
    introSkipHint: 'Нажмите или клавишу Esc для пропуска',
  },
};

let cachedFactoryAliases: Record<string, string[]> | null = null;

export function buildFactoryMenuAliasesMap(): Record<string, string[]> {
  if (cachedFactoryAliases) return cachedFactoryAliases;
  cachedFactoryAliases = {
    startButtonText: Array.from(
      new Set([
        ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.startButtonText),
        'Oyuna Basla',
      ]),
    ),
    settingsButtonText: Array.from(
      new Set(Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.settingsButtonText)),
    ),
    creditsButtonText: Array.from(
      new Set([
        ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsButtonText),
        'Künye',
      ]),
    ),
    creditsTitle: Array.from(
      new Set([
        ...Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsTitle),
        'Künye',
      ]),
    ),
    creditsAuthorLabel: Array.from(
      new Set(Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsAuthorLabel)),
    ),
    creditsMediaLabel: Array.from(
      new Set(Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsMediaLabel)),
    ),
    creditsThanksLabel: Array.from(
      new Set(Object.values(MAIN_MENU_FACTORY_DEFAULTS).map((d) => d.creditsThanksLabel)),
    ),
  };
  return cachedFactoryAliases;
}

export function resolveExportRuntimeLabels(code: string | undefined): ExportRuntimeLabels {
  const clean = typeof code === 'string' ? code.trim().toLowerCase() : '';
  if (clean && Object.prototype.hasOwnProperty.call(EXPORT_RUNTIME_LABELS, clean)) {
    return EXPORT_RUNTIME_LABELS[clean];
  }
  // Controlled Turkish fallback for unknown or legacy removed language codes.
  return EXPORT_RUNTIME_LABELS.tr;
}

export function resolveExportGameLanguage(
  rawLang: unknown,
  additionalLanguages?: readonly {code: string}[],
): string {
  const candidate = typeof rawLang === 'string' ? rawLang.trim().toLowerCase() : '';
  if (
    !candidate ||
    candidate === '__proto__' ||
    candidate === 'constructor' ||
    candidate === 'prototype'
  ) {
    return 'tr';
  }
  if (Object.prototype.hasOwnProperty.call(EXPORT_RUNTIME_LABELS, candidate)) {
    return candidate;
  }
  if (Array.isArray(additionalLanguages)) {
    for (const item of additionalLanguages) {
      if (item && typeof item.code === 'string' && item.code.trim().toLowerCase() === candidate) {
        return candidate;
      }
    }
  }
  return 'tr';
}

export function getFallbackExportSlug(rawLang: unknown): string {
  const lang = resolveExportGameLanguage(rawLang);
  if (lang === 'tr' || lang === 'az') return 'talebound-oyunu';
  if (lang === 'es') return 'juego-talebound';
  if (lang === 'fr') return 'jeu-talebound';
  return 'talebound-game';
}
