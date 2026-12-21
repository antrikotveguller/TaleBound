import type {CSSProperties} from 'react';
import {
  MainMenuSettings,
  MenuButtonAlign,
  MenuButtonBorderStyle,
  ThemeSettings,
} from '../types/project';
import {hexToRgba} from './formatters';

export const DEFAULT_MENU_BUTTON_ALIGN: MenuButtonAlign = 'center';
export const DEFAULT_MENU_BUTTON_BORDER_STYLE: MenuButtonBorderStyle = 'pixel-stepped';
export const DEFAULT_MENU_BUTTON_BORDER_WIDTH = 2;
export const DEFAULT_MENU_BUTTON_BORDER_RADIUS = 0;

export const MENU_BUTTON_ALIGNS: MenuButtonAlign[] = ['left', 'center', 'right'];

export const MENU_BUTTON_BORDER_STYLES: MenuButtonBorderStyle[] = [
  'pixel-stepped',
  'sharp-line',
  'rounded',
  'borderless',
];

export function isValidMenuButtonAlign(val: unknown): val is MenuButtonAlign {
  return val === 'left' || val === 'center' || val === 'right';
}

export function isValidMenuButtonBorderStyle(val: unknown): val is MenuButtonBorderStyle {
  return (
    val === 'pixel-stepped' ||
    val === 'sharp-line' ||
    val === 'rounded' ||
    val === 'borderless'
  );
}

export function clampMenuButtonBorderWidth(val: unknown, fallback = DEFAULT_MENU_BUTTON_BORDER_WIDTH): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.max(1, Math.min(6, Math.round(val)));
}

export function clampMenuButtonBorderRadius(val: unknown, fallback = DEFAULT_MENU_BUTTON_BORDER_RADIUS): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.max(0, Math.min(24, Math.round(val)));
}

export function isHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim());
}

export function normalizeMenuHexColor(val: unknown): string {
  return isHexColor(val) ? val.trim() : '';
}

export function getMenuButtonGroupAlignItems(align?: MenuButtonAlign): 'flex-start' | 'center' | 'flex-end' {
  if (align === 'left') return 'flex-start';
  if (align === 'right') return 'flex-end';
  return 'center';
}

export interface ResolvedMenuButtonColors {
  bgHex: string;
  bgCss: string;
  textHex: string;
  borderHex: string;
  hoverBgHex: string;
  hoverTextHex: string;
  hoverBorderHex: string;
  hasCustomColors: boolean;
}

export function resolveMenuButtonColors(
  mainMenu: Pick<
    MainMenuSettings,
    | 'buttonBgColor'
    | 'buttonTextColor'
    | 'buttonBorderColor'
    | 'buttonHoverBgColor'
    | 'buttonHoverTextColor'
    | 'buttonHoverBorderColor'
  >,
  theme: Pick<
    ThemeSettings,
    'dialogueBgColor' | 'dialogueOpacity' | 'textColor' | 'borderColor' | 'accentColor'
  >,
  isPrimary = false,
): ResolvedMenuButtonColors {
  const bgHex = isHexColor(mainMenu.buttonBgColor)
    ? mainMenu.buttonBgColor
    : theme.dialogueBgColor;
  const bgCss = hexToRgba(bgHex, theme.dialogueOpacity);
  const textHex = isHexColor(mainMenu.buttonTextColor)
    ? mainMenu.buttonTextColor
    : theme.textColor;
  const borderHex = isHexColor(mainMenu.buttonBorderColor)
    ? mainMenu.buttonBorderColor
    : isPrimary
      ? theme.accentColor
      : theme.borderColor;
  const hoverBgHex = isHexColor(mainMenu.buttonHoverBgColor)
    ? mainMenu.buttonHoverBgColor
    : theme.accentColor;
  const hoverTextHex = isHexColor(mainMenu.buttonHoverTextColor)
    ? mainMenu.buttonHoverTextColor
    : '#070A14';
  const hoverBorderHex = isHexColor(mainMenu.buttonHoverBorderColor)
    ? mainMenu.buttonHoverBorderColor
    : theme.accentColor;

  const hasCustomColors =
    isHexColor(mainMenu.buttonBgColor) ||
    isHexColor(mainMenu.buttonTextColor) ||
    isHexColor(mainMenu.buttonBorderColor) ||
    isHexColor(mainMenu.buttonHoverBgColor) ||
    isHexColor(mainMenu.buttonHoverTextColor) ||
    isHexColor(mainMenu.buttonHoverBorderColor);

  return {
    bgHex,
    bgCss,
    textHex,
    borderHex,
    hoverBgHex,
    hoverTextHex,
    hoverBorderHex,
    hasCustomColors,
  };
}

export function getMenuButtonStyle({
  mainMenu,
  theme,
  unit = 1,
  isPrimary = false,
}: {
  mainMenu: Pick<
    MainMenuSettings,
    | 'buttonBorderStyle'
    | 'buttonBorderWidth'
    | 'buttonBorderRadius'
    | 'buttonBgColor'
    | 'buttonTextColor'
    | 'buttonBorderColor'
    | 'buttonHoverBgColor'
    | 'buttonHoverTextColor'
    | 'buttonHoverBorderColor'
  >;
  theme: Pick<
    ThemeSettings,
    'dialogueBgColor' | 'dialogueOpacity' | 'textColor' | 'borderColor' | 'accentColor'
  >;
  unit?: number;
  isPrimary?: boolean;
}): CSSProperties {
  const borderStyle = isValidMenuButtonBorderStyle(mainMenu.buttonBorderStyle)
    ? mainMenu.buttonBorderStyle
    : DEFAULT_MENU_BUTTON_BORDER_STYLE;
  const borderWidth = clampMenuButtonBorderWidth(mainMenu.buttonBorderWidth);
  const borderRadius = clampMenuButtonBorderRadius(mainMenu.buttonBorderRadius);
  const colors = resolveMenuButtonColors(mainMenu, theme, isPrimary);

  const px = Math.max(1, Math.round(borderWidth * unit));
  const rad = Math.max(0, Math.round(borderRadius * unit));

  const cssVars = {
    '--tb-btn-bg': colors.bgCss,
    '--tb-btn-fg': colors.textHex,
    '--tb-btn-stroke': colors.borderHex,
    '--tb-btn-hover-bg': colors.hoverBgHex,
    '--tb-btn-hover-fg': colors.hoverTextHex,
    '--tb-btn-hover-stroke': colors.hoverBorderHex,
  } as CSSProperties;

  if (borderStyle === 'pixel-stepped') {
    const shadowOffset = Math.max(2, px * 2);
    if (rad === 0) {
      return {
        ...cssVars,
        backgroundClip: 'padding-box',
        borderRadius: '0px',
        borderStyle: 'solid',
        borderWidth: `${px}px`,
        boxShadow: [
          `inset 0 0 0 ${Math.max(1, Math.round(px * 0.65))}px rgba(255, 255, 255, 0.12)`,
          `0 ${px}px 0 0 var(--tb-btn-active-stroke, var(--tb-btn-stroke))`,
          `0 -${px}px 0 0 var(--tb-btn-active-stroke, var(--tb-btn-stroke))`,
          `${px}px 0 0 0 var(--tb-btn-active-stroke, var(--tb-btn-stroke))`,
          `-${px}px 0 0 0 var(--tb-btn-active-stroke, var(--tb-btn-stroke))`,
          `${shadowOffset}px ${shadowOffset}px 0 0 rgba(0, 0, 0, 0.55)`,
        ].join(', '),
      };
    }
    return {
      ...cssVars,
      backgroundClip: 'padding-box',
      borderRadius: `${rad}px`,
      borderStyle: 'solid',
      borderWidth: `${px}px`,
      boxShadow: `${shadowOffset}px ${shadowOffset}px 0 0 rgba(0, 0, 0, 0.55)`,
    };
  }

  if (borderStyle === 'sharp-line') {
    return {
      ...cssVars,
      borderRadius: `${rad}px`,
      borderStyle: 'solid',
      borderWidth: `${px}px`,
      boxShadow: 'none',
    };
  }

  if (borderStyle === 'rounded') {
    return {
      ...cssVars,
      borderRadius: `${rad}px`,
      borderStyle: 'solid',
      borderWidth: `${px}px`,
      boxShadow: '0 8px 20px rgba(0, 0, 0, 0.35)',
    };
  }

  // borderless
  return {
    ...cssVars,
    borderRadius: `${rad}px`,
    borderStyle: 'solid',
    borderWidth: '0px',
    boxShadow: 'none',
  };
}
