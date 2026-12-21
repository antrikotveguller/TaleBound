import type {CSSProperties} from 'react';
import {DialogueBorderStyle} from '../types/project';
import {sanitizeCssColor, sanitizeGameFontFamily} from './exportSecurity';

export const DEFAULT_GAME_FONT_FAMILY = 'Pixelify Sans';
export const DEFAULT_DIALOGUE_BORDER_STYLE: DialogueBorderStyle = 'pixel-stepped';

export const DIALOGUE_BORDER_STYLES: DialogueBorderStyle[] = [
  'pixel-stepped',
  'double-frame',
  'thin-solid',
  'rounded-soft',
  'minimal-flat',
];

export function isValidDialogueBorderStyle(value: unknown): value is DialogueBorderStyle {
  return (
    value === 'pixel-stepped' ||
    value === 'double-frame' ||
    value === 'thin-solid' ||
    value === 'rounded-soft' ||
    value === 'minimal-flat'
  );
}

export function getGameFontStack(fontFamily: string): string {
  const clean = sanitizeGameFontFamily(fontFamily, DEFAULT_GAME_FONT_FAMILY);
  const multiScriptSuffix = '"Noto Sans"';
  if (clean === 'Noto Sans') {
    return `"Noto Sans", sans-serif`;
  }
  if (clean === 'Pixelify Sans' || clean === 'Silkscreen') {
    return `"${clean}", "Silkscreen", ${multiScriptSuffix}, ui-monospace, monospace`;
  }
  if (clean === 'JetBrains Mono' || clean === 'Courier Prime') {
    return `"${clean}", ${multiScriptSuffix}, ui-monospace, monospace`;
  }
  if (clean === 'Cormorant Garamond' || clean === 'Lora') {
    return `"${clean}", Georgia, ${multiScriptSuffix}, serif`;
  }
  if (clean === 'ui-monospace' || clean === 'monospace' || clean === 'sans-serif' || clean === 'serif') {
    return clean;
  }
  return `"${clean}", ${multiScriptSuffix}, sans-serif`;
}

export type BoxStyleVariant = 'dialogue' | 'button' | 'card';

export function getDialogueBoxCss({
  borderStyle,
  borderColor,
  backgroundColor,
  unit = 1,
  variant = 'dialogue',
  isAccentOverride = false,
}: {
  borderStyle?: DialogueBorderStyle;
  borderColor: string;
  backgroundColor: string;
  unit?: number;
  variant?: BoxStyleVariant;
  isAccentOverride?: boolean;
}): CSSProperties {
  const styleId: DialogueBorderStyle = isValidDialogueBorderStyle(borderStyle)
    ? borderStyle
    : DEFAULT_DIALOGUE_BORDER_STYLE;
  const strokeColor = sanitizeCssColor(borderColor, '#64748B');
  const safeBgColor = sanitizeCssColor(backgroundColor, 'rgba(18, 22, 34, 0.88)');

  if (styleId === 'pixel-stepped') {
    const px =
      variant === 'button'
        ? Math.max(2, Math.round(2 * unit))
        : Math.max(2, Math.round(3 * unit));
    const shadowOffset = px * 2;
    return {
      backgroundColor: safeBgColor,
      backgroundClip: 'padding-box',
      borderRadius: '0px',
      borderStyle: 'solid',
      borderWidth: `${px}px`,
      borderColor: strokeColor,
      boxShadow: [
        `inset 0 0 0 ${Math.max(1, Math.round(px * 0.65))}px rgba(255, 255, 255, 0.12)`,
        `0 ${px}px 0 0 ${strokeColor}`,
        `0 -${px}px 0 0 ${strokeColor}`,
        `${px}px 0 0 0 ${strokeColor}`,
        `-${px}px 0 0 0 ${strokeColor}`,
        `${shadowOffset}px ${shadowOffset}px 0 0 rgba(0, 0, 0, 0.55)`,
      ].join(', '),
    };
  }

  if (styleId === 'double-frame') {
    const outerPx = variant === 'button' ? Math.max(1, Math.round(1.5 * unit)) : Math.max(2, Math.round(2 * unit));
    const gapPx = variant === 'button' ? Math.max(2, Math.round(2 * unit)) : Math.max(2, Math.round(3 * unit));
    const innerPx = variant === 'button' ? 1 : Math.max(1, Math.round(1.5 * unit));
    return {
      backgroundColor: safeBgColor,
      backgroundClip: 'padding-box',
      borderRadius: variant === 'button' ? '2px' : '3px',
      borderStyle: 'solid',
      borderWidth: `${outerPx}px`,
      borderColor: strokeColor,
      boxShadow: [
        `inset 0 0 0 ${gapPx}px rgba(7, 10, 20, 0.85)`,
        `inset 0 0 0 ${gapPx + innerPx}px ${strokeColor}`,
      ].join(', '),
    };
  }

  if (styleId === 'thin-solid') {
    const px = Math.max(1, Math.round(1.5 * unit));
    return {
      backgroundColor: safeBgColor,
      borderRadius: variant === 'button' ? '4px' : '4px',
      borderStyle: 'solid',
      borderWidth: `${px}px`,
      borderColor: strokeColor,
      boxShadow: 'none',
    };
  }

  if (styleId === 'rounded-soft') {
    const px = Math.max(1, Math.round(1.5 * unit));
    const radius =
      variant === 'button'
        ? Math.max(8, Math.round(10 * unit))
        : Math.max(10, Math.round(14 * unit));
    return {
      backgroundColor: safeBgColor,
      borderRadius: `${radius}px`,
      borderStyle: 'solid',
      borderWidth: `${px}px`,
      borderColor: strokeColor,
      boxShadow: '0 12px 28px rgba(0, 0, 0, 0.4)',
    };
  }

  // minimal-flat
  const radius =
    variant === 'button'
      ? Math.max(4, Math.round(6 * unit))
      : Math.max(4, Math.round(8 * unit));
  return {
    backgroundColor: safeBgColor,
    borderRadius: `${radius}px`,
    borderStyle: 'solid',
    borderWidth: '1px',
    borderColor: isAccentOverride ? strokeColor : 'transparent',
    boxShadow: 'none',
  };
}
