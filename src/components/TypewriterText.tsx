import {forwardRef, memo, useEffect, useImperativeHandle, useRef} from 'react';
import {TypewriterSoundId} from '../types/project';
import {useTypewriter} from '../hooks/useTypewriter';

export interface TypewriterTextHandle {
  completeNow: () => void;
  isTyping: () => boolean;
}

interface TypewriterTextProps {
  text: string;
  enabled: boolean;
  active: boolean;
  speedMs: number;
  soundId: TypewriterSoundId;
  muted?: boolean;
  volume?: number;
  runKey: string | number;
  cursorColor?: string;
  showCursor?: boolean;
  onTypingChange?: (isTyping: boolean) => void;
}

/**
 * Leaf typewriter renderer: keeps per-character timer state isolated so parent
 * stage/player trees do not re-render at 20-40 Hz while text is typing.
 */
export const TypewriterText = memo(
  forwardRef<TypewriterTextHandle, TypewriterTextProps>(function TypewriterText(
    {
      text,
      enabled,
      active,
      speedMs,
      soundId,
      muted = false,
      volume = 1,
      runKey,
      cursorColor,
      showCursor = true,
      onTypingChange,
    },
    ref,
  ) {
    const {visibleText, isTyping, completeNow} = useTypewriter({
      text,
      enabled,
      active,
      speedMs,
      soundId,
      muted,
      volume,
      runKey,
    });

    const isTypingRef = useRef(isTyping);
    isTypingRef.current = isTyping;

    const prevReportedRef = useRef<boolean | null>(null);
    useEffect(() => {
      if (prevReportedRef.current !== isTyping) {
        prevReportedRef.current = isTyping;
        onTypingChange?.(isTyping);
      }
    }, [isTyping, onTypingChange]);

    useImperativeHandle(
      ref,
      () => ({
        completeNow,
        isTyping: () => isTypingRef.current,
      }),
      [completeNow],
    );

    return (
      <>
        {visibleText}
        {showCursor && isTyping && (
          <span
            aria-hidden="true"
            className="ms-0.5 inline-block animate-pulse font-bold"
            style={cursorColor ? {color: cursorColor} : undefined}
          >
            ▍
          </span>
        )}
      </>
    );
  }),
);
