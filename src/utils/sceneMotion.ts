import {SceneCharacter} from '../types/project';

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

export function resolveCharacterFlipScale(
  ch: Pick<SceneCharacter, 'flipMode' | 'startX' | 'endX'>,
): number {
  if (ch.flipMode === 'flipped') return -1;
  if (ch.flipMode === 'normal') return 1;
  return ch.endX < ch.startX ? -1 : 1;
}

export interface SceneMotionTiming {
  maxDurationMs: number;
  maxBeforeDialogueMs: number;
  hasMovingCharacters: boolean;
}

export function getSceneMotionTiming(
  characters: readonly Pick<SceneCharacter, 'durationMs' | 'timingMode' | 'startX' | 'startY' | 'endX' | 'endY'>[],
): SceneMotionTiming {
  let maxDurationMs = 0;
  let maxBeforeDialogueMs = 0;
  let hasMovingCharacters = false;

  for (const ch of characters) {
    const dur = Number.isFinite(ch.durationMs) ? Math.max(0, ch.durationMs) : 0;
    if (dur > maxDurationMs) {
      maxDurationMs = dur;
    }
    if (ch.timingMode === 'before-dialogue' && dur > maxBeforeDialogueMs) {
      maxBeforeDialogueMs = dur;
    }
    if (dur > 0 && (ch.startX !== ch.endX || ch.startY !== ch.endY)) {
      hasMovingCharacters = true;
    }
  }

  return {
    maxDurationMs,
    maxBeforeDialogueMs,
    hasMovingCharacters,
  };
}

export function computeCharacterPositionAtTime(
  ch: Pick<SceneCharacter, 'startX' | 'startY' | 'endX' | 'endY' | 'durationMs'>,
  elapsedMs: number,
): {x: number; y: number; progress: number} {
  const dur = Math.max(1, Number.isFinite(ch.durationMs) ? ch.durationMs : 1);
  const ratio = Math.max(0, Math.min(1, elapsedMs / dur));
  const progress = easeOutCubic(ratio);
  return {
    x: ch.startX + (ch.endX - ch.startX) * progress,
    y: ch.startY + (ch.endY - ch.startY) * progress,
    progress,
  };
}
