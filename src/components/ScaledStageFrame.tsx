import {CSSProperties, ReactNode, useEffect, useRef, useState} from 'react';
import {GameResolutionSpec} from '../types/project';

interface ScaledStageFrameProps {
  resolutionSpec: GameResolutionSpec;
  className?: string;
  stageFrameClassName?: string;
  stageStyle?: CSSProperties;
  children: ReactNode;
}

export function ScaledStageFrame({
  resolutionSpec,
  className = '',
  stageFrameClassName = 'rounded-lg border border-white/10 bg-[#090B11] shadow-2xl',
  stageStyle,
  children,
}: ScaledStageFrameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState<{width: number; height: number}>({
    width: 0,
    height: 0,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setContainerSize((prev) =>
        prev.width === rect.width && prev.height === rect.height
          ? prev
          : {width: rect.width, height: rect.height},
      );
    };

    const scheduleUpdate = () => {
      if (typeof requestAnimationFrame !== 'function') {
        updateSize();
        return;
      }
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateSize();
      });
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        scheduleUpdate();
      });
      observer.observe(el);
      return () => {
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
        }
        observer.disconnect();
      };
    }

    window.addEventListener('resize', scheduleUpdate);
    return () => {
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  const scale =
    containerSize.width > 0 && containerSize.height > 0
      ? Math.min(
          containerSize.width / resolutionSpec.width,
          containerSize.height / resolutionSpec.height,
        )
      : 0;

  const displayWidth = Math.max(1, Math.round(resolutionSpec.width * scale));
  const displayHeight = Math.max(1, Math.round(resolutionSpec.height * scale));

  return (
    <div
      ref={containerRef}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
    >
      <div
        className={`relative shrink-0 overflow-hidden ${stageFrameClassName}`}
        style={{
          width: scale > 0 ? `${displayWidth}px` : '100%',
          height: scale > 0 ? `${displayHeight}px` : '100%',
        }}
      >
        <div
          style={{
            width: `${resolutionSpec.width}px`,
            height: `${resolutionSpec.height}px`,
            transform: `scale(${scale || 0.01})`,
            transformOrigin: 'top left',
            opacity: scale > 0 ? 1 : 0,
            position: 'relative',
            ...stageStyle,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
