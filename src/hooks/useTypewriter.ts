import {useCallback, useEffect, useRef, useState} from 'react';
import {TypewriterSoundId} from '../types/project';
import {getTypewriterCharDelay, playTypewriterKeySound} from '../utils/typewriterAudio';

interface UseTypewriterOptions {
  text: string;
  enabled: boolean;
  active: boolean;
  speedMs: number;
  soundId: TypewriterSoundId;
  muted?: boolean;
  volume?: number;
  runKey: string | number;
}

export function useTypewriter({
  text,
  enabled,
  active,
  speedMs,
  soundId,
  muted = false,
  volume = 1,
  runKey,
}: UseTypewriterOptions) {
  const [revealedCount, setRevealedCount] = useState<number>(() =>
    enabled ? 0 : text.length,
  );

  const resetSig = `${runKey}\u0000${enabled ? '1' : '0'}\u0000${active ? '1' : '0'}\u0000${text}`;
  const [prevResetSig, setPrevResetSig] = useState(resetSig);
  let effectiveRevealedCount = revealedCount;

  if (resetSig !== prevResetSig) {
    setPrevResetSig(resetSig);
    effectiveRevealedCount = enabled ? 0 : text.length;
    setRevealedCount(effectiveRevealedCount);
  }

  const timerRef = useRef<number | null>(null);
  const soundRef = useRef(soundId);
  const speedRef = useRef(speedMs);
  const mutedRef = useRef(muted);
  const volumeRef = useRef(volume);

  soundRef.current = soundId;
  speedRef.current = speedMs;
  mutedRef.current = muted;
  volumeRef.current = volume;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Clear pending timer when reset signature changes
  useEffect(() => {
    clearTimer();
  }, [resetSig, clearTimer]);

  // Step through characters using punctuation-aware delays
  useEffect(() => {
    if (!enabled || !active) return;
    if (effectiveRevealedCount >= text.length) return;

    const currentIdx = effectiveRevealedCount;
    const prevDelay =
      currentIdx === 0
        ? Math.min(35, speedRef.current)
        : getTypewriterCharDelay(text, currentIdx - 1, speedRef.current);

    timerRef.current = window.setTimeout(() => {
      const ch = text[currentIdx];
      if (ch && !/\s/.test(ch)) {
        playTypewriterKeySound(soundRef.current, mutedRef.current, volumeRef.current);
      }
      setRevealedCount((prev) => Math.min(text.length, prev + 1));
    }, prevDelay);

    return clearTimer;
  }, [enabled, active, effectiveRevealedCount, text, clearTimer]);

  const completeNow = useCallback(() => {
    clearTimer();
    setRevealedCount(text.length);
  }, [clearTimer, text.length]);

  const safeCount = enabled ? (active ? Math.min(effectiveRevealedCount, text.length) : 0) : text.length;
  const visibleText = text.slice(0, safeCount);
  const isComplete = safeCount >= text.length;
  const isTyping = enabled && active && !isComplete;

  return {
    visibleText,
    isTyping,
    isComplete,
    completeNow,
  };
}
