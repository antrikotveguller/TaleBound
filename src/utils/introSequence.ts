export const ENGINE_INTRO_DURATION_MS = 3500;
export const ENGINE_INTRO_FADE_START_MS = 2700;
export const ENGINE_INTRO_LOGO_REL_PATH =
  'assets/aistudio/file_00000000613081f4b608b01e3164ad37_19996972.png';
const SAFE_BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.BASE_URL
    : '/';
export const ENGINE_INTRO_LOGO_SRC = `${SAFE_BASE_URL}${ENGINE_INTRO_LOGO_REL_PATH}`;

export function getEngineIntroLogoCandidates(): string[] {
  const baseCandidates = [
    ENGINE_INTRO_LOGO_SRC,
    `./${ENGINE_INTRO_LOGO_REL_PATH}`,
    `/${ENGINE_INTRO_LOGO_REL_PATH}`,
  ];
  return Array.from(new Set(baseCandidates.filter(Boolean)));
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
