import {describe, expect, it} from 'vitest';
import {
  computeCharacterPositionAtTime,
  easeOutCubic,
  getSceneMotionTiming,
  resolveCharacterFlipScale,
} from './sceneMotion';

describe('sceneMotion', () => {
  it('easeOutCubic clamps inputs and eases monotonically from 0 to 1', () => {
    expect(easeOutCubic(-0.5)).toBe(0);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 6);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(1.5)).toBe(1);
  });

  it('resolveCharacterFlipScale respects explicit flipMode and auto direction', () => {
    expect(resolveCharacterFlipScale({flipMode: 'flipped', startX: 10, endX: 90})).toBe(-1);
    expect(resolveCharacterFlipScale({flipMode: 'normal', startX: 90, endX: 10})).toBe(1);
    expect(resolveCharacterFlipScale({flipMode: 'auto', startX: 80, endX: 20})).toBe(-1);
    expect(resolveCharacterFlipScale({flipMode: 'auto', startX: 20, endX: 80})).toBe(1);
    expect(resolveCharacterFlipScale({flipMode: 'auto', startX: 50, endX: 50})).toBe(1);
  });

  it('getSceneMotionTiming computes maxDurationMs, maxBeforeDialogueMs, and moving detection', () => {
    expect(getSceneMotionTiming([])).toEqual({
      maxDurationMs: 0,
      maxBeforeDialogueMs: 0,
      hasMovingCharacters: false,
    });

    expect(
      getSceneMotionTiming([
        {startX: 50, startY: 50, endX: 50, endY: 50, durationMs: 800, timingMode: 'with-scene'},
      ]),
    ).toEqual({
      maxDurationMs: 800,
      maxBeforeDialogueMs: 0,
      hasMovingCharacters: false,
    });

    expect(
      getSceneMotionTiming([
        {startX: 20, startY: 50, endX: 60, endY: 50, durationMs: 1200, timingMode: 'before-dialogue'},
        {startX: 80, startY: 50, endX: 40, endY: 55, durationMs: 1800, timingMode: 'with-scene'},
      ]),
    ).toEqual({
      maxDurationMs: 1800,
      maxBeforeDialogueMs: 1200,
      hasMovingCharacters: true,
    });
  });

  it('computeCharacterPositionAtTime interpolates start to end with easeOutCubic', () => {
    const ch = {startX: 10, startY: 80, endX: 90, endY: 40, durationMs: 1000};
    expect(computeCharacterPositionAtTime(ch, 0)).toEqual({x: 10, y: 80, progress: 0});
    const mid = computeCharacterPositionAtTime(ch, 500);
    expect(mid.progress).toBeCloseTo(0.875, 6);
    expect(mid.x).toBeCloseTo(80, 6);
    expect(mid.y).toBeCloseTo(45, 6);
    expect(computeCharacterPositionAtTime(ch, 1500)).toEqual({x: 90, y: 40, progress: 1});
  });
});
