import taleboundIntroLogoUrl from '../assets/talebound-intro-logo.png';

export const ENGINE_INTRO_DURATION_MS = 3500;
export const ENGINE_INTRO_FADE_START_MS = 2700;
export const ENGINE_INTRO_LOGO_REL_PATH = 'assets/talebound-intro-logo.png';
export const ENGINE_INTRO_LOGO_SRC = taleboundIntroLogoUrl;

export function getEngineIntroLogoCandidates(): string[] {
  return taleboundIntroLogoUrl ? [taleboundIntroLogoUrl] : [];
}

export const DEFAULT_DEV_INTRO_DURATION_SEC = 3;
export const MIN_DEV_INTRO_DURATION_SEC = 0.5;
export const MAX_DEV_INTRO_DURATION_SEC = 120;

export function clampEngineIntroDurationMs(ms: number): number {
  if (typeof ms !== 'number' || Number.isNaN(ms)) return ENGINE_INTRO_DURATION_MS;
  return Math.max(1000, Math.min(ENGINE_INTRO_DURATION_MS, Math.round(ms)));
}

export function clampDevIntroDurationSec(
  val: unknown,
  fallback = DEFAULT_DEV_INTRO_DURATION_SEC,
): number {
  if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) {
    return fallback;
  }
  const clamped = Math.max(
    MIN_DEV_INTRO_DURATION_SEC,
    Math.min(MAX_DEV_INTRO_DURATION_SEC, val),
  );
  return Math.round(clamped * 10) / 10;
}
