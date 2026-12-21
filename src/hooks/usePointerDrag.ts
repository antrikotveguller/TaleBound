import {useCallback, useEffect, useRef} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';

export interface PointerDragMovePayload {
  clientX: number;
  clientY: number;
}

export interface PointerDragEndPayload {
  reason: 'pointerup' | 'pointercancel' | 'lostpointercapture' | 'unmount';
  clientX: number;
  clientY: number;
  hasMoved: boolean;
}

export interface StartPointerDragOptions<T extends HTMLElement = HTMLElement> {
  event: ReactPointerEvent<T>;
  onMove: (payload: PointerDragMovePayload) => void;
  onEnd?: (payload: PointerDragEndPayload) => void;
}

/**
 * Shared 60fps pointer-drag hook supporting mouse and mobile touch:
 * - Uses setPointerCapture with automatic window listener fallback
 * - Coalesces pointermove updates into a single requestAnimationFrame per frame
 * - Handles pointerup, pointercancel, lostpointercapture, and unmount cleanup idempotently
 */
export function usePointerDrag() {
  const rafIdRef = useRef<number | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const startPointerDrag = useCallback(
    <T extends HTMLElement>({event, onMove, onEnd}: StartPointerDragOptions<T>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();

      // Abort any stale session before starting a new drag
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      cleanupRef.current?.();
      cleanupRef.current = null;

      const targetEl = event.currentTarget;
      const pointerId = event.pointerId;
      let lastClientX = event.clientX;
      let lastClientY = event.clientY;
      let pendingCoords: PointerDragMovePayload | null = null;
      let hasMoved = false;
      let finished = false;
      let cleaned = false;

      let hasCapture = false;
      try {
        if (typeof targetEl.setPointerCapture === 'function') {
          targetEl.setPointerCapture(pointerId);
          hasCapture =
            typeof targetEl.hasPointerCapture === 'function'
              ? targetEl.hasPointerCapture(pointerId)
              : true;
        }
      } catch {
        hasCapture = false;
      }

      const flushMove = () => {
        rafIdRef.current = null;
        if (finished || !pendingCoords) return;
        const coords = pendingCoords;
        pendingCoords = null;
        onMove(coords);
      };

      const scheduleMove = (clientX: number, clientY: number) => {
        lastClientX = clientX;
        lastClientY = clientY;
        pendingCoords = {clientX, clientY};
        if (rafIdRef.current === null) {
          rafIdRef.current = requestAnimationFrame(flushMove);
        }
      };

      const removeListeners = () => {
        if (cleaned) return;
        cleaned = true;

        if (hasCapture) {
          targetEl.removeEventListener('pointermove', handlePointerMove);
          targetEl.removeEventListener('pointerup', handlePointerEnd);
          targetEl.removeEventListener('pointercancel', handlePointerEnd);
          targetEl.removeEventListener('lostpointercapture', handleLostCapture);
        } else {
          window.removeEventListener('pointermove', handlePointerMove);
          window.removeEventListener('pointerup', handlePointerEnd);
          window.removeEventListener('pointercancel', handlePointerEnd);
        }

        try {
          if (
            hasCapture &&
            typeof targetEl.hasPointerCapture === 'function' &&
            targetEl.hasPointerCapture(pointerId)
          ) {
            targetEl.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore if capture was already released
        }

        if (cleanupRef.current === abortSession) {
          cleanupRef.current = null;
        }
      };

      const finish = (reason: PointerDragEndPayload['reason']) => {
        if (finished) return;
        finished = true;

        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }

        if (pendingCoords && (reason === 'pointerup' || reason === 'lostpointercapture')) {
          const finalCoords = pendingCoords;
          pendingCoords = null;
          onMove(finalCoords);
        } else {
          pendingCoords = null;
        }

        removeListeners();
        onEnd?.({
          reason,
          clientX: lastClientX,
          clientY: lastClientY,
          hasMoved,
        });
      };

      const abortSession = () => {
        finish('unmount');
      };

      const handlePointerMove = (moveEvent: PointerEvent) => {
        if (moveEvent.pointerId !== pointerId) return;
        hasMoved = true;
        scheduleMove(moveEvent.clientX, moveEvent.clientY);
      };

      const handlePointerEnd = (endEvent: PointerEvent) => {
        if (endEvent.pointerId !== pointerId) return;
        if (Number.isFinite(endEvent.clientX) && Number.isFinite(endEvent.clientY)) {
          lastClientX = endEvent.clientX;
          lastClientY = endEvent.clientY;
          if (hasMoved && endEvent.type === 'pointerup') {
            pendingCoords = {clientX: endEvent.clientX, clientY: endEvent.clientY};
          }
        }
        finish(endEvent.type === 'pointercancel' ? 'pointercancel' : 'pointerup');
      };

      const handleLostCapture = (captureEvent: PointerEvent) => {
        if (captureEvent.pointerId !== pointerId) return;
        finish('lostpointercapture');
      };

      cleanupRef.current = abortSession;

      if (hasCapture) {
        targetEl.addEventListener('pointermove', handlePointerMove);
        targetEl.addEventListener('pointerup', handlePointerEnd);
        targetEl.addEventListener('pointercancel', handlePointerEnd);
        targetEl.addEventListener('lostpointercapture', handleLostCapture);
      } else {
        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerEnd);
        window.addEventListener('pointercancel', handlePointerEnd);
      }
    },
    [],
  );

  return {startPointerDrag};
}
