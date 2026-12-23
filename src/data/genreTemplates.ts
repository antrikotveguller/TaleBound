import {
  GenreId,
  SceneCharacter,
  SceneItem,
  TaleboundProject,
  ThemeSettings,
  TypewriterSoundId,
  UiLanguageCode,
  UiThemeId,
} from '../types/project';
import {DEFAULT_RESOLUTION_ID} from '../utils/resolution';
import {
  DEFAULT_DIALOGUE_BORDER_STYLE,
  DEFAULT_GAME_FONT_FAMILY,
} from '../utils/dialogueBoxStyle';
import {
  DEFAULT_MENU_BUTTON_ALIGN,
  DEFAULT_MENU_BUTTON_BORDER_RADIUS,
  DEFAULT_MENU_BUTTON_BORDER_STYLE,
  DEFAULT_MENU_BUTTON_BORDER_WIDTH,
} from '../utils/menuButtonStyle';
import {DEFAULT_DEV_INTRO_DURATION_SEC} from '../utils/introSequence';
import {createDefaultAboutProfile} from './aboutDefaults';

export interface TypewriterSpeedPreset {
  id: 'slow' | 'medium' | 'fast';
  ms: number;
}

export const TYPEWRITER_SPEED_PRESETS: TypewriterSpeedPreset[] = [
  {id: 'slow', ms: 60},
  {id: 'medium', ms: 34},
  {id: 'fast', ms: 16},
];

export const TYPEWRITER_SOUND_IDS: TypewriterSoundId[] = [
  'none',
  'classic-typewriter',
  'soft-keyboard',
  'retro-8bit',
];

export interface GenreTemplate {
  id: GenreId;
  name: string;
  shortTag: string;
  description: string;
  theme: ThemeSettings;
}

export interface FontOption {
  value: string;
  label: string;
  categoryLabel: string;
}

export const AVAILABLE_FONTS: FontOption[] = [
  {
    value: 'Pixelify Sans',
    label: 'Pixelify Sans',
    categoryLabel: 'Piksel Art · Varsayılan',
  },
  {
    value: 'Silkscreen',
    label: 'Silkscreen',
    categoryLabel: 'Retro 8-Bit Piksel',
  },
  {
    value: 'Courier Prime',
    label: 'Courier Prime',
    categoryLabel: 'Daktilo · Gerilim',
  },
  {
    value: 'Cormorant Garamond',
    label: 'Cormorant Garamond',
    categoryLabel: 'Gotik & Klasik Serif',
  },
  {
    value: 'Lora',
    label: 'Lora',
    categoryLabel: 'Edebi Serif',
  },
  {
    value: 'Bricolage Grotesque',
    label: 'Bricolage Grotesque',
    categoryLabel: 'Oyuncu & Karakterli',
  },
  {
    value: 'Nunito',
    label: 'Nunito',
    categoryLabel: 'Yumuşak & Okunaklı',
  },
  {
    value: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans',
    categoryLabel: 'Modern Sans',
  },
  {
    value: 'JetBrains Mono',
    label: 'JetBrains Mono',
    categoryLabel: 'Monospace · Teknik',
  },
  {
    value: 'Chakra Petch',
    label: 'Chakra Petch',
    categoryLabel: 'Fütüristik · Bilim Kurgu',
  },
  {
    value: 'Noto Sans',
    label: 'Noto Sans',
    categoryLabel: 'Çoklu Alfabe · Kiril & Latin',
  },
];

export const GENRE_TEMPLATES: GenreTemplate[] = [
  {
    id: 'korku',
    name: 'Korku',
    shortTag: 'Gerilim ve Gizem',
    description: 'Daktilo dokusu, koyu gölgeli diyalog kutusu ve keskin kan kırmızısı vurgu.',
    theme: {
      genreId: 'korku',
      fontFamily: DEFAULT_GAME_FONT_FAMILY,
      dialogueBorderStyle: DEFAULT_DIALOGUE_BORDER_STYLE,
      dialogueBgColor: '#12090C',
      dialogueOpacity: 0.92,
      borderColor: '#7F1D1D',
      textColor: '#F3EAE8',
      accentColor: '#DC2626',
      typewriterSound: 'classic-typewriter',
      typewriterSpeedMs: 44,
    },
  },
  {
    id: 'komedi',
    name: 'Komedi',
    shortTag: 'Neşeli ve Akıcı',
    description: 'Oyuncu ve okunaklı tipografi, sıcak gece laciverti zemin ve canlı amber vurgu.',
    theme: {
      genreId: 'komedi',
      fontFamily: DEFAULT_GAME_FONT_FAMILY,
      dialogueBorderStyle: DEFAULT_DIALOGUE_BORDER_STYLE,
      dialogueBgColor: '#1B2238',
      dialogueOpacity: 0.94,
      borderColor: '#F59E0B',
      textColor: '#FFFBEB',
      accentColor: '#FBBF24',
      typewriterSound: 'soft-keyboard',
      typewriterSpeedMs: 22,
    },
  },
  {
    id: 'dram',
    name: 'Dram',
    shortTag: 'Duygusal ve Edebi',
    description: 'Zarif edebî serif yazı tipi, dengeli arduvaz zemin ve sıcak bakır vurgu.',
    theme: {
      genreId: 'dram',
      fontFamily: DEFAULT_GAME_FONT_FAMILY,
      dialogueBorderStyle: DEFAULT_DIALOGUE_BORDER_STYLE,
      dialogueBgColor: '#121622',
      dialogueOpacity: 0.88,
      borderColor: '#64748B',
      textColor: '#F1F5F9',
      accentColor: '#E2A86B',
      typewriterSound: 'soft-keyboard',
      typewriterSpeedMs: 36,
    },
  },
  {
    id: 'bilim-kurgu',
    name: 'Bilim Kurgu',
    shortTag: 'Fütüristik ve Keşif',
    description: 'Teknik monospace tipografi, derin uzay paneli ve parlak gök mavisi vurgu.',
    theme: {
      genreId: 'bilim-kurgu',
      fontFamily: DEFAULT_GAME_FONT_FAMILY,
      dialogueBorderStyle: DEFAULT_DIALOGUE_BORDER_STYLE,
      dialogueBgColor: '#091521',
      dialogueOpacity: 0.88,
      borderColor: '#0284C7',
      textColor: '#E0F2FE',
      accentColor: '#38BDF8',
      typewriterSound: 'retro-8bit',
      typewriterSpeedMs: 20,
    },
  },
];

export const ACTIVE_PROJECT_ID = 'active-project';

export function getGenreTemplate(genreId: GenreId): GenreTemplate {
  return GENRE_TEMPLATES.find((item) => item.id === genreId) ?? GENRE_TEMPLATES[2];
}

export function createLocalId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createDefaultCharacter(_index = 1, _lang: UiLanguageCode = 'tr'): SceneCharacter {
  return {
    id: createLocalId('char'),
    name: '',
    assetId: null,
    scale: 100,
    startX: 25,
    startY: 56,
    endX: 62,
    endY: 56,
    durationMs: 1200,
    timingMode: 'with-scene',
    flipMode: 'auto',
  };
}

export function createDefaultScene(_index = 1, _lang: UiLanguageCode = 'tr'): SceneItem {
  return {
    id: createLocalId('scene'),
    title: '',
    speakerName: '',
    dialogueText: '',
    backgroundAssetId: null,
    musicMode: 'continue',
    musicAssetId: null,
    typewriterMode: 'default',
    characters: [],
  };
}

export function createDefaultProject(
  uiLanguage: UiLanguageCode = 'en',
  uiTheme: UiThemeId = 'dark',
): TaleboundProject {
  const now = Date.now();
  const initialTemplate = getGenreTemplate('dram');
  const starterScene = createDefaultScene(1, uiLanguage);
  const isTr = uiLanguage === 'tr';
  const isAz = uiLanguage === 'az';
  const defaultGameLang = isTr ? 'tr' : isAz ? 'az' : 'en';
  return {
    schemaVersion: 2,
    revision: 1,
    projectId: ACTIVE_PROJECT_ID,
    storyUid: createLocalId('story'),
    uiLanguage,
    uiTheme,
    gameLanguage: defaultGameLang,
    additionalLanguages: [],
    languageSwitcherLayout: 'buttons',
    audioSettings: {
      muted: false,
      volume: 80,
    },
    resolution: DEFAULT_RESOLUTION_ID,
    currentStep: 1,
    theme: {...initialTemplate.theme},
    mainMenu: {
      gameTitle: '',
      gameSubtitle: '',
      backgroundAssetId: null,
      introAssetId: null,
      introDurationSec: DEFAULT_DEV_INTRO_DURATION_SEC,
      musicAssetId: null,
      startButtonText: '',
      buttonAlign: DEFAULT_MENU_BUTTON_ALIGN,
      buttonBorderStyle: DEFAULT_MENU_BUTTON_BORDER_STYLE,
      buttonBorderWidth: DEFAULT_MENU_BUTTON_BORDER_WIDTH,
      buttonBorderRadius: DEFAULT_MENU_BUTTON_BORDER_RADIUS,
      buttonBgColor: '',
      buttonTextColor: '',
      buttonBorderColor: '',
      buttonHoverBgColor: '',
      buttonHoverTextColor: '',
      buttonHoverBorderColor: '',
      showSettingsButton: true,
      settingsButtonText: isTr ? 'Ayarlar' : isAz ? 'Parametrlər' : 'Settings',
      showCreditsButton: true,
      creditsButtonText: isAz ? 'Müəlliflər' : 'Credits',
      creditsTitle: isAz ? 'Müəlliflər' : 'Credits',
      creditsAuthorLabel: isTr ? 'Yapımcı & Yazar' : isAz ? 'Müəllif və Ssenari' : 'Creator & Story',
      creditsAuthorText: '',
      creditsMediaLabel: isTr ? 'Görsel & Ses' : isAz ? 'Təsvir və Səs' : 'Art & Audio',
      creditsMediaText: '',
      creditsThanksLabel: isTr ? 'Teşekkürler' : isAz ? 'Təşəkkürlər' : 'Special Thanks',
      creditsThanksText: '',
      creditsExtraText: '',
    },
    scenes: [starterScene],
    selectedSceneId: starterScene.id,
    mediaSettings: {
      safeOptimizeLargeImages: false,
      maxDimensionPx: 1920,
    },
    mediaFolders: ['backgrounds', 'characters', 'audio', 'misc'],
    assetFolders: {},
    locations: [],
    aboutProfile: createDefaultAboutProfile(uiLanguage),
    stage2Prepared: true,
    stage3Prepared: true,
    createdAt: now,
    updatedAt: now,
  };
}
