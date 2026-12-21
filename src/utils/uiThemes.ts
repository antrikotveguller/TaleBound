import {UiThemeId} from '../types/project';

export interface UiThemeMeta {
  id: UiThemeId;
  category: 'classic' | 'pastel';
  isDark: boolean;
  swatches: {
    bg: string;
    surface: string;
    border: string;
    text: string;
    accent: string;
  };
}

// NOT: Yeni bir UI teması eklendiğinde veya isDark değeri değiştirildiğinde public/theme-init.js içindeki `darkMap` nesnesini de birebir güncelleyin.
export const UI_THEMES: UiThemeMeta[] = [
  {
    id: 'dark',
    category: 'classic',
    isDark: true,
    swatches: {
      bg: '#111317',
      surface: '#181b20',
      border: '#2c313a',
      text: '#eceff4',
      accent: '#d99b26',
    },
  },
  {
    id: 'light',
    category: 'classic',
    isDark: false,
    swatches: {
      bg: '#f3f4f6',
      surface: '#ffffff',
      border: '#d5d9e2',
      text: '#161a22',
      accent: '#2563eb',
    },
  },
  {
    id: 'warm-earth',
    category: 'classic',
    isDark: true,
    swatches: {
      bg: '#18120e',
      surface: '#231b16',
      border: '#3f3128',
      text: '#f4ead8',
      accent: '#dba05c',
    },
  },
  {
    id: 'ghibli-meadow',
    category: 'pastel',
    isDark: false,
    swatches: {
      bg: '#edf3e8',
      surface: '#f8fbf3',
      border: '#c5d5b6',
      text: '#223123',
      accent: '#4e8255',
    },
  },
  {
    id: 'sakura-breeze',
    category: 'pastel',
    isDark: false,
    swatches: {
      bg: '#f8eef1',
      surface: '#fdf8f9',
      border: '#e0c3cd',
      text: '#37232c',
      accent: '#b85a77',
    },
  },
  {
    id: 'moonlit-lavender',
    category: 'pastel',
    isDark: false,
    swatches: {
      bg: '#eeeaf6',
      surface: '#f9f7fc',
      border: '#cac3de',
      text: '#27263b',
      accent: '#6b65a3',
    },
  },
  {
    id: 'sunlit-apricot',
    category: 'pastel',
    isDark: false,
    swatches: {
      bg: '#faf0e6',
      surface: '#fffbf6',
      border: '#e3cbb3',
      text: '#3b281b',
      accent: '#c46f43',
    },
  },
  {
    id: 'seafoam-harbor',
    category: 'pastel',
    isDark: false,
    swatches: {
      bg: '#e9f3f0',
      surface: '#f7fbf9',
      border: '#bdd3cc',
      text: '#1d3236',
      accent: '#2f7a82',
    },
  },
];

export const CLASSIC_UI_THEMES = UI_THEMES.filter((t) => t.category === 'classic');
export const PASTEL_UI_THEMES = UI_THEMES.filter((t) => t.category === 'pastel');

const VALID_THEME_IDS = new Set<string>(UI_THEMES.map((t) => t.id));
export const UI_THEME_STORAGE_KEY = 'talebound_ui_theme';

export function isValidUiThemeId(val: unknown): val is UiThemeId {
  return typeof val === 'string' && VALID_THEME_IDS.has(val);
}

export function isDarkUiTheme(themeId: UiThemeId): boolean {
  const found = UI_THEMES.find((t) => t.id === themeId);
  return found ? found.isDark : true;
}

export function getSavedUiThemeFromStorage(): UiThemeId | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const saved = window.localStorage.getItem(UI_THEME_STORAGE_KEY);
    return isValidUiThemeId(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveUiThemeToStorage(themeId: UiThemeId): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(UI_THEME_STORAGE_KEY, themeId);
    }
  } catch {
    // Ignore storage restriction errors in sandboxed iframes
  }
}
