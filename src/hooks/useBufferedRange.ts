import {useCallback, useEffect, useRef, useState} from 'react';
import type {ChangeEvent} from 'react';

interface UseBufferedRangeOptions {
  value: number;
  onCommit: (nextValue: number) => void;
  /**
   * Minimum interval in ms between commits during active pointer dragging.
   * Default 0 uses 1-per-frame requestAnimationFrame coalescing (~16ms).
   * Higher values (e.g. 60ms) prevent expensive canvas dithering from stalling drag frames.
   */
  throttleMs?: number;
}

/**
 * Keeps `<input type="range">` thumb and label updates instantaneous at 60fps
 * while coalescing expensive upstream commits (autosave / dither recalculation)
 * and flushing the final value immediately on pointer release or blur.
 */
export function useBufferedRange({
  value,
  onCommit,
  throttleMs = 0,
}: UseBufferedRangeOptions) {
  const [draftValue, setDraftValue] = useState<number>(value);
  const isPointerDraggingRef = useRef(false);
  const pendingValueRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const timerIdRef = useRef<number | null>(null);
  const lastCommitAtRef = useRef<number>(0);
  const onCommitRef = useRef(onCommit);
  useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  useEffect(() => {
    if (!isPointerDraggingRef.current && pendingValueRef.current === null) {
      setDraftValue(value);
    }
  }, [value]);

  const clearScheduled = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (timerIdRef.current !== null) {
      window.clearTimeout(timerIdRef.current);
      timerIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearScheduled();
    };
  }, [clearScheduled]);

  const flushCommit = useCallback(() => {
    clearScheduled();
    const next = pendingValueRef.current;
    pendingValueRef.current = null;
    if (next !== null) {
      lastCommitAtRef.current = performance.now();
      onCommitRef.current(next);
    }
  }, [clearScheduled]);

  const scheduleCommit = useCallback(
    (nextValue: number) => {
      pendingValueRef.current = nextValue;
      if (throttleMs > 0) {
        const elapsed = performance.now() - lastCommitAtRef.current;
        if (elapsed >= throttleMs && timerIdRef.current === null && rafIdRef.current === null) {
          rafIdRef.current = requestAnimationFrame(() => {
            rafIdRef.current = null;
            flushCommit();
          });
          return;
        }
        if (timerIdRef.current === null) {
          const waitMs = Math.max(16, throttleMs - elapsed);
          timerIdRef.current = window.setTimeout(() => {
            timerIdRef.current = null;
            if (rafIdRef.current === null) {
              rafIdRef.current = requestAnimationFrame(() => {
                rafIdRef.current = null;
                flushCommit();
              });
            }
          }, waitMs);
        }
        return;
      }

      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(() => {
          rafIdRef.current = null;
          flushCommit();
        });
      }
    },
    [throttleMs, flushCommit],
  );

  const onPointerDown = useCallback(() => {
    isPointerDraggingRef.current = true;
  }, []);

  const endInteraction = useCallback(() => {
    isPointerDraggingRef.current = false;
    flushCommit();
  }, [flushCommit]);

  const onChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const nextValue = parseFloat(e.target.value);
      if (Number.isNaN(nextValue)) return;
      setDraftValue(nextValue);

      if (isPointerDraggingRef.current) {
        scheduleCommit(nextValue);
      } else {
        clearScheduled();
        pendingValueRef.current = null;
        lastCommitAtRef.current = performance.now();
        onCommitRef.current(nextValue);
      }
    },
    [scheduleCommit, clearScheduled],
  );

  return {
    displayValue: draftValue,
    inputProps: {
      value: draftValue,
      onChange,
      onPointerDown,
      onPointerUp: endInteraction,
      onPointerCancel: endInteraction,
      onLostPointerCapture: endInteraction,
      onBlur: endInteraction,
    },
  };
}
