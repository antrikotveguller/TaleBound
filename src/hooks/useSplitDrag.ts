import {useCallback, useEffect, useLayoutEffect, useRef} from 'react';
import type {PointerEvent as ReactPointerEvent, RefObject} from 'react';

interface UseSplitDragOptions {
  splitPercent: number;
  containerRef?: RefObject<HTMLDivElement | null>;
  min?: number;
  max?: number;
  onCommit?: (nextPercent: number) => void;
}

export function useSplitDrag({
  splitPercent,
  containerRef: externalContainerRef,
  min = 5,
  max = 95,
  onCommit,
}: UseSplitDragOptions) {
  const internalContainerRef = useRef<HTMLDivElement | null>(null);
  const containerRef = externalContainerRef ?? internalContainerRef;

  const curtainRef = useRef<HTMLDivElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);

  const clampFloat = useCallback(
    (value: number) => Math.max(min, Math.min(max, value)),
    [min, max],
  );

  const pctRef = useRef<number>(clampFloat(splitPercent));
  const isDraggingRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);
  const pendingClientXRef = useRef<number | null>(null);
  const abortCleanupRef = useRef<(() => void) | null>(null);
  const onCommitRef = useRef(onCommit);
  useLayoutEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  const applySplitToDom = useCallback((pct: number) => {
    const rounded = Math.round(pct);
    if (curtainRef.current) {
      curtainRef.current.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    }
    if (dividerRef.current) {
      dividerRef.current.style.left = `${pct}%`;
      dividerRef.current.setAttribute('aria-valuenow', String(rounded));
    }
    if (labelRef.current) {
      labelRef.current.textContent = `↔ ${rounded}%`;
    }
  }, []);

  // Keep DOM refs synced when splitPercent updates externally (e.g. range slider or tab switch)
  useEffect(() => {
    if (isDraggingRef.current) return;
    const clamped = clampFloat(splitPercent);
    pctRef.current = clamped;
    applySplitToDom(clamped);
  }, [splitPercent, clampFloat, applySplitToDom]);

  // Ensure any active pointer listeners or rAF callbacks are cleaned up on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      pendingClientXRef.current = null;
      isDraggingRef.current = false;
      abortCleanupRef.current?.();
      abortCleanupRef.current = null;
    };
  }, []);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width) return;
      const rawPct = ((clientX - rect.left) / rect.width) * 100;
      const nextPct = clampFloat(rawPct);
      pctRef.current = nextPct;
      applySplitToDom(nextPct);
    },
    [containerRef, clampFloat, applySplitToDom],
  );

  const handleDividerPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      e.preventDefault();
      e.stopPropagation();

      // Clean up any stale drag listeners and pending frames before starting a fresh session
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      pendingClientXRef.current = null;
      if (abortCleanupRef.current) {
        abortCleanupRef.current();
        abortCleanupRef.current = null;
      }

      const separatorEl = e.currentTarget;
      const pointerId = e.pointerId;
      isDraggingRef.current = true;
      const startPct = clampFloat(pctRef.current);
      pctRef.current = startPct;
      let hasMoved = false;

      let hasCapture = false;
      try {
        if (typeof separatorEl.setPointerCapture === 'function') {
          separatorEl.setPointerCapture(pointerId);
          hasCapture =
            typeof separatorEl.hasPointerCapture === 'function'
              ? separatorEl.hasPointerCapture(pointerId)
              : true;
        }
      } catch {
        hasCapture = false;
      }

      const flushPendingMove = () => {
        rafIdRef.current = null;
        if (!isDraggingRef.current || pendingClientXRef.current === null) return;
        const clientX = pendingClientXRef.current;
        pendingClientXRef.current = null;
        updateFromClientX(clientX);
      };

      const scheduleMove = (clientX: number) => {
        pendingClientXRef.current = clientX;
        if (rafIdRef.current === null) {
          rafIdRef.current = requestAnimationFrame(flushPendingMove);
        }
      };

      let cleaned = false;
      const cleanupListeners = () => {
        if (cleaned) return;
        cleaned = true;

        if (hasCapture) {
          separatorEl.removeEventListener('pointermove', onPointerMove);
          separatorEl.removeEventListener('pointerup', onPointerEnd);
          separatorEl.removeEventListener('pointercancel', onPointerEnd);
          separatorEl.removeEventListener('lostpointercapture', onLostPointerCapture);
        } else {
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerEnd);
          window.removeEventListener('pointercancel', onPointerEnd);
        }

        try {
          if (
            hasCapture &&
            typeof separatorEl.hasPointerCapture === 'function' &&
            separatorEl.hasPointerCapture(pointerId)
          ) {
            separatorEl.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore if capture was already released by the browser
        }

        if (abortCleanupRef.current === cleanupListeners) {
          abortCleanupRef.current = null;
        }
      };

      let committed = false;
      const finishDrag = (shouldCommit: boolean) => {
        if (committed) return;
        committed = true;

        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        if (shouldCommit && pendingClientXRef.current !== null) {
          const lastX = pendingClientXRef.current;
          pendingClientXRef.current = null;
          updateFromClientX(lastX);
        } else {
          pendingClientXRef.current = null;
        }

        isDraggingRef.current = false;
        cleanupListeners();

        if (!shouldCommit) {
          pctRef.current = startPct;
          applySplitToDom(startPct);
          return;
        }

        const committedPercent = Math.round(pctRef.current);
        pctRef.current = committedPercent;
        applySplitToDom(committedPercent);
        onCommitRef.current?.(committedPercent);
      };

      const onPointerMove = (moveEvent: PointerEvent) => {
        if (moveEvent.pointerId !== pointerId) return;
        hasMoved = true;
        scheduleMove(moveEvent.clientX);
      };

      const onPointerEnd = (endEvent: PointerEvent) => {
        if (endEvent.pointerId !== pointerId) return;
        const isCancel = endEvent.type === 'pointercancel';
        if (!isCancel && hasMoved && Number.isFinite(endEvent.clientX)) {
          pendingClientXRef.current = endEvent.clientX;
        }
        finishDrag(!isCancel && hasMoved);
      };

      const onLostPointerCapture = (captureEvent: PointerEvent) => {
        if (captureEvent.pointerId !== pointerId) return;
        finishDrag(hasMoved);
      };

      abortCleanupRef.current = cleanupListeners;

      if (hasCapture) {
        separatorEl.addEventListener('pointermove', onPointerMove);
        separatorEl.addEventListener('pointerup', onPointerEnd);
        separatorEl.addEventListener('pointercancel', onPointerEnd);
        separatorEl.addEventListener('lostpointercapture', onLostPointerCapture);
      } else {
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerEnd);
        window.addEventListener('pointercancel', onPointerEnd);
      }
    },
    [clampFloat, updateFromClientX, applySplitToDom],
  );

  return {
    containerRef,
    curtainRef,
    dividerRef,
    labelRef,
    handleDividerPointerDown,
  };
}
