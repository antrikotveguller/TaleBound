import {useEffect, useRef, useState} from 'react';
import {GenreId, VisualEffectConfig} from '../types/project';
import {getOrComputeProcessedVisualUrl, peekProcessedVisualUrl} from '../utils/ditherCache';
import {isVisualEffectActive, serializeVisualEffect} from '../utils/ditherCatalog';

interface UseProcessedVisualParams {
  assetId?: string | null;
  rawUrl?: string;
  pixelArt?: boolean;
  effect?: VisualEffectConfig;
  fallbackBackdrop?: {
    genreId: GenreId;
    accentColor: string;
    width: number;
    height: number;
  };
  bypass?: boolean;
}

export function useProcessedVisual({
  assetId,
  rawUrl,
  pixelArt,
  effect,
  fallbackBackdrop,
  bypass = false,
}: UseProcessedVisualParams): {
  resolvedUrl: string | undefined;
  isProcessing: boolean;
  isCrispPixels: boolean;
} {
  const active = !bypass && isVisualEffectActive(effect);
  const effectKey = effect ? serializeVisualEffect(effect) : '';
  const sourceKey = assetId
    ? assetId
    : fallbackBackdrop
      ? `backdrop_${fallbackBackdrop.genreId}_${fallbackBackdrop.accentColor}_${fallbackBackdrop.width}x${fallbackBackdrop.height}`
      : 'none';

  const requestKey = `${sourceKey}::${rawUrl ?? ''}::${effectKey}::${pixelArt ? 'px' : 'sm'}`;
  const latestEffectRef = useRef(effect);
  latestEffectRef.current = effect;
  const fallbackRef = useRef(fallbackBackdrop);
  fallbackRef.current = fallbackBackdrop;

  const syncCachedUrl =
    active && effect && (rawUrl || fallbackBackdrop)
      ? peekProcessedVisualUrl({
          sourceKey,
          effect,
          pixelArt,
        })
      : undefined;

  const [processedState, setProcessedState] = useState<{key: string; url: string | undefined}>({
    key: '',
    url: undefined,
  });
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const activeEffect = latestEffectRef.current;
    const activeFallback = fallbackRef.current;
    if (!active || !activeEffect || (!rawUrl && !activeFallback)) {
      setIsProcessing(false);
      return;
    }

    const hitUrl = peekProcessedVisualUrl({
      sourceKey,
      effect: activeEffect,
      pixelArt,
    });
    if (hitUrl) {
      setIsProcessing(false);
      return;
    }

    const controller = new AbortController();
    setIsProcessing(true);

    getOrComputeProcessedVisualUrl({
      sourceKey,
      sourceUrl: rawUrl,
      fallbackBackdrop: activeFallback,
      effect: activeEffect,
      pixelArt,
      signal: controller.signal,
    })
      .then((url) => {
        if (!controller.signal.aborted) {
          setProcessedState({key: requestKey, url});
          setIsProcessing(false);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
          return;
        }
        setProcessedState({key: requestKey, url: rawUrl});
        setIsProcessing(false);
      });

    return () => {
      controller.abort();
    };
  }, [
    active,
    requestKey,
    rawUrl,
    sourceKey,
    pixelArt,
    fallbackBackdrop?.genreId,
    fallbackBackdrop?.accentColor,
    fallbackBackdrop?.width,
    fallbackBackdrop?.height,
  ]);

  const matchedProcessedUrl =
    processedState.key === requestKey ? processedState.url : undefined;

  const isCrispPixels = Boolean(
    pixelArt ||
      (active &&
        effect &&
        (effect.pixelSize > 1 ||
          effect.algorithm !== 'none' ||
          effect.paletteId !== 'original-rgb')),
  );

  return {
    resolvedUrl: active ? syncCachedUrl ?? matchedProcessedUrl ?? rawUrl : rawUrl,
    isProcessing: active && !syncCachedUrl && isProcessing,
    isCrispPixels,
  };
}
