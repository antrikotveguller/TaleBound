import {GameResolutionId, GameResolutionSpec} from '../types/project';

export const DEFAULT_RESOLUTION_ID: GameResolutionId = '1280x720';

export const GAME_RESOLUTIONS: GameResolutionSpec[] = [
  {
    id: '1280x720',
    width: 1280,
    height: 720,
    aspectRatioLabel: '16:9',
  },
  {
    id: '1600x900',
    width: 1600,
    height: 900,
    aspectRatioLabel: '16:9',
  },
  {
    id: '1920x1080',
    width: 1920,
    height: 1080,
    aspectRatioLabel: '16:9',
  },
  {
    id: '1080x1920',
    width: 1080,
    height: 1920,
    aspectRatioLabel: '9:16',
  },
  {
    id: '1024x768',
    width: 1024,
    height: 768,
    aspectRatioLabel: '4:3',
  },
];

export function isValidResolutionId(val: unknown): val is GameResolutionId {
  return GAME_RESOLUTIONS.some((r) => r.id === val);
}

export function getResolutionSpec(id?: GameResolutionId | null): GameResolutionSpec {
  return GAME_RESOLUTIONS.find((r) => r.id === id) ?? GAME_RESOLUTIONS[0];
}

export interface StageTypographyMetrics {
  unit: number;
  menuTitlePx: number;
  menuSubtitlePx: number;
  menuBtnFontPx: number;
  menuBtnPadX: number;
  menuBtnPadY: number;
  speakerFontPx: number;
  dialogueFontPx: number;
  dialoguePadX: number;
  dialoguePadY: number;
  dialogueMarginX: number;
  dialogueMarginBottom: number;
  spriteMaxHeightPx: number;
  choiceFontPx: number;
  choicePadX: number;
  choicePadY: number;
}

export function getStageTypographyMetrics(spec: GameResolutionSpec): StageTypographyMetrics {
  const shortSide = Math.min(spec.width, spec.height);
  const unit = shortSide / 720;
  return {
    unit,
    menuTitlePx: Math.round(52 * unit),
    menuSubtitlePx: Math.round(21 * unit),
    menuBtnFontPx: Math.round(19 * unit),
    menuBtnPadX: Math.round(32 * unit),
    menuBtnPadY: Math.round(13 * unit),
    speakerFontPx: Math.round(18 * unit),
    dialogueFontPx: Math.round(22 * unit),
    dialoguePadX: Math.round(22 * unit),
    dialoguePadY: Math.round(18 * unit),
    dialogueMarginX: Math.max(18, Math.round(spec.width * 0.03)),
    dialogueMarginBottom: Math.max(16, Math.round(spec.height * 0.028)),
    spriteMaxHeightPx: Math.round(spec.height * 0.43),
    choiceFontPx: Math.round(16 * unit),
    choicePadX: Math.round(16 * unit),
    choicePadY: Math.round(9 * unit),
  };
}
