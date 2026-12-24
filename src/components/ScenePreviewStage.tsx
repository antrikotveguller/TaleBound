import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent, Ref} from 'react';
import {Play, RotateCcw} from 'lucide-react';
import {
  isDraggingKind,
  readDraggedAsset,
  useDragAsset,
} from '../context/DragAssetContext';
import {usePointerDrag} from '../hooks/usePointerDrag';
import {useProcessedVisual} from '../hooks/useProcessedVisual';
import {useSplitDrag} from '../hooks/useSplitDrag';
import {useTypewriter} from '../hooks/useTypewriter';
import {getLanguageDirection} from '../utils/gameLanguages';
import {useI18n} from '../i18n/I18nContext';
import {
  AssetMeta,
  GameResolutionSpec,
  GenreId,
  LanguageCode,
  SceneCharacter,
  SceneItem,
  StageLocation,
  ThemeSettings,
} from '../types/project';
import {isVisualEffectActive} from '../utils/ditherCatalog';
import {hexToRgba} from '../utils/formatters';
import {resolveSceneText} from '../utils/gameLanguages';
import {getStageTypographyMetrics} from '../utils/resolution';
import {resolveSceneTypewriter, unlockTypewriterAudio} from '../utils/typewriterAudio';
import {getDialogueBoxCss, getGameFontStack} from '../utils/dialogueBoxStyle';
import {filterPlayableChoices} from '../utils/vnPlayerEngine';
import {EffectCompareState} from './DitherLabPanel';
import {ScaledStageFrame} from './ScaledStageFrame';
import {PointPickTarget} from './steps/StepSceneEditor';

interface ScenePreviewStageProps {
  scene: SceneItem | null;
  theme: ThemeSettings;
  resolutionSpec: GameResolutionSpec;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  locations?: StageLocation[];
  activeCharacterId: string | null;
  pointPickTarget: PointPickTarget;
  isMotionTesting: boolean;
  motionTestRunId: number;
  activeGameLanguage?: string;
  primaryGameLanguage?: LanguageCode;
  audioMuted?: boolean;
  audioVolume?: number;
  compareState?: EffectCompareState;
  onChangeCompareState?: (patch: Partial<EffectCompareState>) => void;
  onSetPoint: (characterId: string, target: 'A' | 'B', x: number, y: number) => void;
  onClearPickTarget: () => void;
  onTriggerMotionTest: () => void;
  onStopMotionTest: () => void;
  onAssignSceneBackground?: (sceneId: string, assetId: string, fileName?: string) => void;
  onAssignCharacterSprite?: (
    sceneId: string,
    characterId: string,
    assetId: string,
    fileName?: string,
  ) => void;
  onUploadDroppedImageToScene?: (
    sceneId: string,
    file: File,
    target: 'bg' | 'char',
    characterId?: string,
  ) => void;
}

export function GenreStageBackdrop({
  genreId,
  accentColor,
}: {
  genreId: GenreId;
  accentColor: string;
}) {
  if (genreId === 'korku') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,#2B1218_0%,#110A0E_55%,#070508_100%)]"
      >
        <div
          className="absolute inset-x-0 bottom-0 h-1/2 opacity-30"
          style={{
            background: `linear-gradient(to top, ${accentColor}22, transparent)`,
          }}
        />
      </div>
    );
  }
  if (genreId === 'komedi') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,#2B3759_0%,#182036_55%,#0E1322_100%)]"
      >
        <div
          className="absolute top-10 right-16 h-40 w-40 rounded-full blur-3xl opacity-25"
          style={{backgroundColor: accentColor}}
        />
      </div>
    );
  }
  if (genreId === 'bilim-kurgu') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,#0D2B45_0%,#081726_55%,#040B14_100%)]"
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56,189,248,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.16) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,#242A3D_0%,#131724_58%,#0A0D15_100%)]"
    >
      <div
        className="absolute inset-x-0 bottom-0 h-2/5 opacity-25"
        style={{
          background: `linear-gradient(to top, ${accentColor}28, transparent)`,
        }}
      />
    </div>
  );
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function resolveFlipScale(ch: SceneCharacter): number {
  if (ch.flipMode === 'flipped') return -1;
  if (ch.flipMode === 'normal') return 1;
  return ch.endX < ch.startX ? -1 : 1;
}

function SceneCharacterSprite({
  character,
  theme,
  spriteMeta,
  spriteUrl,
  posX,
  posY,
  flipScale,
  scaleFactor,
  spriteMaxHeightPx,
  unit,
  forceOriginal = false,
  spriteRef,
}: {
  character: SceneCharacter;
  theme: ThemeSettings;
  spriteMeta?: AssetMeta;
  spriteUrl?: string;
  posX: number;
  posY: number;
  flipScale: number;
  scaleFactor: number;
  spriteMaxHeightPx: number;
  unit: number;
  forceOriginal?: boolean;
  spriteRef?: Ref<HTMLDivElement>;
}) {
  const [failedSpriteUrl, setFailedSpriteUrl] = useState<string | null>(null);
  const {resolvedUrl, isCrispPixels} = useProcessedVisual({
    assetId: character.assetId,
    rawUrl: spriteUrl,
    pixelArt: spriteMeta?.pixelArt,
    effect: character.effect,
    bypass: forceOriginal,
  });
  const canShowSprite = Boolean(resolvedUrl && resolvedUrl !== failedSpriteUrl);

  return (
    <div
      ref={spriteRef}
      style={{
        left: `${posX}%`,
        top: `${posY}%`,
        transform: `translate(-50%, -50%) scale(${scaleFactor * flipScale}, ${scaleFactor})`,
      }}
      className="pointer-events-none absolute z-10 flex items-center justify-center"
    >
      {canShowSprite ? (
        <img
          src={resolvedUrl}
          alt={character.name}
          referrerPolicy="no-referrer"
          onError={() => setFailedSpriteUrl(resolvedUrl ?? null)}
          style={{
            imageRendering: isCrispPixels ? 'pixelated' : 'auto',
            maxHeight: `${spriteMaxHeightPx}px`,
          }}
          className="w-auto object-contain drop-shadow-md"
        />
      ) : (
        <div className="flex flex-col items-center">
          <svg
            width={Math.round(115 * unit)}
            height={Math.round(172 * unit)}
            viewBox="0 0 80 120"
            fill="none"
            className="drop-shadow"
          >
            <circle cx="40" cy="28" r="16" fill={theme.textColor} fillOpacity="0.82" />
            <path
              d="M14 114C14 82 26 60 40 60C54 60 66 82 66 114H14Z"
              fill={theme.textColor}
              fillOpacity="0.72"
            />
          </svg>
          <span
            className="mt-1 rounded bg-black/65 px-2 py-0.5 font-medium"
            style={{
              color: theme.textColor,
              fontSize: `${Math.round(14 * unit)}px`,
              transform: `scaleX(${flipScale})`,
            }}
          >
            {character.name}
          </span>
        </div>
      )}
    </div>
  );
}

export function ScenePreviewStage({
  scene,
  theme,
  resolutionSpec,
  assetMetas,
  assetUrls,
  locations = [],
  activeCharacterId,
  pointPickTarget,
  isMotionTesting,
  motionTestRunId,
  activeGameLanguage,
  primaryGameLanguage = 'tr',
  audioMuted = false,
  audioVolume = 1,
  compareState,
  onChangeCompareState,
  onSetPoint,
  onClearPickTarget,
  onTriggerMotionTest,
  onStopMotionTest,
  onAssignSceneBackground,
  onAssignCharacterSprite,
  onUploadDroppedImageToScene,
}: ScenePreviewStageProps) {
  const {t} = useI18n();
  const {draggingAsset, endAssetDrag} = useDragAsset();
  const {startPointerDrag} = usePointerDrag();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pinARef = useRef<HTMLButtonElement | null>(null);
  const pinALocRef = useRef<HTMLDivElement | null>(null);
  const pinBRef = useRef<HTMLButtonElement | null>(null);
  const pinBLocRef = useRef<HTMLDivElement | null>(null);
  const trajectoryLineRef = useRef<SVGLineElement | null>(null);
  const activeMainSpriteRef = useRef<HTMLDivElement | null>(null);
  const activeOrigSpriteRef = useRef<HTMLDivElement | null>(null);
  const mainSpriteRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());
  const origSpriteRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());
  const [isDialogueReady, setIsDialogueReady] = useState(true);
  const [isTestCompleted, setIsTestCompleted] = useState(false);
  const [stageDropMode, setStageDropMode] = useState<'none' | 'bg' | 'char'>('none');
  const [failedSceneBgUrl, setFailedSceneBgUrl] = useState<string | null>(null);
  const [failedOrigBgUrl, setFailedOrigBgUrl] = useState<string | null>(null);

  const metrics = getStageTypographyMetrics(resolutionSpec);
  const unit = metrics.unit;

  const assetMetaMap = useMemo(
    () => new Map(assetMetas.map((m) => [m.assetId, m])),
    [assetMetas],
  );

  const maxDurationMs =
    scene && scene.characters.length > 0
      ? Math.max(...scene.characters.map((c) => c.durationMs))
      : 0;

  const maxBeforeDialogueMs =
    scene && scene.characters.some((c) => c.timingMode === 'before-dialogue')
      ? Math.max(
          ...scene.characters
            .filter((c) => c.timingMode === 'before-dialogue')
            .map((c) => c.durationMs),
        )
      : 0;

  const sceneCharactersRef = useRef(scene?.characters ?? []);
  useLayoutEffect(() => {
    sceneCharactersRef.current = scene?.characters ?? [];
  }, [scene?.characters]);
  const motionConfigKey = (scene?.characters ?? [])
    .map((c) => `${c.id}:${c.startX}:${c.startY}:${c.endX}:${c.endY}:${c.durationMs}:${c.timingMode}`)
    .join('|');
  const activeSceneId = scene?.id ?? '';

  // Drive character motion directly through DOM refs inside rAF to avoid 60Hz React re-renders.
  useEffect(() => {
    const characters = sceneCharactersRef.current;
    if (!isMotionTesting) {
      setIsDialogueReady(true);
      setIsTestCompleted(false);
      for (const ch of characters) {
        const mainEl = mainSpriteRefs.current.get(ch.id);
        if (mainEl) {
          mainEl.style.left = `${ch.startX}%`;
          mainEl.style.top = `${ch.startY}%`;
        }
        const origEl = origSpriteRefs.current.get(ch.id);
        if (origEl) {
          origEl.style.left = `${ch.startX}%`;
          origEl.style.top = `${ch.startY}%`;
        }
      }
      return;
    }

    let dialogueFlipped = maxBeforeDialogueMs <= 0;
    let completedFlipped = maxDurationMs <= 0;
    setIsDialogueReady(dialogueFlipped);
    setIsTestCompleted(completedFlipped);

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const nextElapsed = now - startTime;
      const liveCharacters = sceneCharactersRef.current;
      for (const ch of liveCharacters) {
        const progress = easeOutCubic(Math.min(1, nextElapsed / Math.max(1, ch.durationMs)));
        const posX = ch.startX + (ch.endX - ch.startX) * progress;
        const posY = ch.startY + (ch.endY - ch.startY) * progress;
        const mainEl = mainSpriteRefs.current.get(ch.id);
        if (mainEl) {
          mainEl.style.left = `${posX}%`;
          mainEl.style.top = `${posY}%`;
        }
        const origEl = origSpriteRefs.current.get(ch.id);
        if (origEl) {
          origEl.style.left = `${posX}%`;
          origEl.style.top = `${posY}%`;
        }
      }

      if (!dialogueFlipped && nextElapsed >= maxBeforeDialogueMs) {
        dialogueFlipped = true;
        setIsDialogueReady(true);
      }
      if (!completedFlipped && nextElapsed >= maxDurationMs) {
        completedFlipped = true;
        setIsTestCompleted(true);
      }

      if (nextElapsed < maxDurationMs + 100) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isMotionTesting, motionTestRunId, maxDurationMs, maxBeforeDialogueMs, activeSceneId, motionConfigKey]);

  const computeStageCoordsFloat = useCallback(
    (clientX: number, clientY: number): {x: number; y: number} | null => {
      const el = stageRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const rawX = ((clientX - rect.left) / rect.width) * 100;
      const rawY = ((clientY - rect.top) / rect.height) * 100;
      return {
        x: Math.max(0, Math.min(100, rawX)),
        y: Math.max(0, Math.min(100, rawY)),
      };
    },
    [],
  );

  const computeStageCoords = useCallback(
    (clientX: number, clientY: number): {x: number; y: number} | null => {
      const coords = computeStageCoordsFloat(clientX, clientY);
      if (!coords) return null;
      return {
        x: Math.round(coords.x),
        y: Math.round(coords.y),
      };
    },
    [computeStageCoordsFloat],
  );

  const applyPinDomPosition = useCallback((target: 'A' | 'B', x: number, y: number) => {
    const leftPct = `${x}%`;
    const topPct = `${y}%`;

    if (target === 'A') {
      if (pinARef.current) {
        pinARef.current.style.left = leftPct;
        pinARef.current.style.top = topPct;
      }
      if (pinALocRef.current) {
        pinALocRef.current.style.left = leftPct;
        pinALocRef.current.style.top = topPct;
      }
      if (trajectoryLineRef.current) {
        trajectoryLineRef.current.setAttribute('x1', String(x));
        trajectoryLineRef.current.setAttribute('y1', String(y));
      }
      if (activeMainSpriteRef.current) {
        activeMainSpriteRef.current.style.left = leftPct;
        activeMainSpriteRef.current.style.top = topPct;
      }
      if (activeOrigSpriteRef.current) {
        activeOrigSpriteRef.current.style.left = leftPct;
        activeOrigSpriteRef.current.style.top = topPct;
      }
      return;
    }

    if (pinBRef.current) {
      pinBRef.current.style.left = leftPct;
      pinBRef.current.style.top = topPct;
    }
    if (pinBLocRef.current) {
      pinBLocRef.current.style.left = leftPct;
      pinBLocRef.current.style.top = topPct;
    }
    if (trajectoryLineRef.current) {
      trajectoryLineRef.current.setAttribute('x2', String(x));
      trajectoryLineRef.current.setAttribute('y2', String(y));
    }
  }, []);

  const handlePinPointerDown = useCallback(
    (
      e: ReactPointerEvent<HTMLButtonElement>,
      characterId: string,
      target: 'A' | 'B',
      initialX: number,
      initialY: number,
    ) => {
      let latestCoords: {x: number; y: number} = {x: initialX, y: initialY};
      const pinEl = e.currentTarget;
      pinEl.style.willChange = 'left, top';

      startPointerDrag({
        event: e,
        onMove: ({clientX, clientY}) => {
          const coords = computeStageCoordsFloat(clientX, clientY);
          if (!coords) return;
          latestCoords = coords;
          applyPinDomPosition(target, coords.x, coords.y);
        },
        onEnd: ({hasMoved}) => {
          pinEl.style.willChange = '';
          if (hasMoved) {
            const committedX = Math.round(latestCoords.x);
            const committedY = Math.round(latestCoords.y);
            applyPinDomPosition(target, committedX, committedY);
            onSetPoint(characterId, target, committedX, committedY);
          }
        },
      });
    },
    [startPointerDrag, computeStageCoordsFloat, applyPinDomPosition, onSetPoint],
  );

  const splitPercent = compareState?.splitPercent ?? 50;
  const {
    curtainRef: splitCurtainRef,
    dividerRef: splitDividerRef,
    labelRef: splitLabelRef,
    handleDividerPointerDown: handleSplitPointerDown,
  } = useSplitDrag({
    splitPercent,
    containerRef: stageRef,
    onCommit: onChangeCompareState
      ? (nextPercent) => onChangeCompareState({splitPercent: nextPercent})
      : undefined,
  });

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isMotionTesting || !pointPickTarget || !activeCharacterId) return;
    const coords = computeStageCoords(e.clientX, e.clientY);
    if (!coords) return;
    onSetPoint(activeCharacterId, pointPickTarget, coords.x, coords.y);
    onClearPickTarget();
  };

  const dialogueBackground = hexToRgba(theme.dialogueBgColor, theme.dialogueOpacity);
  const showDialogueBox = !isMotionTesting || isDialogueReady;
  const testCompleted = isMotionTesting && isTestCompleted;
  const effectiveTypewriter = resolveSceneTypewriter(theme, scene);
  const resolvedLang = activeGameLanguage ?? primaryGameLanguage;
  const hasChoices =
    filterPlayableChoices(scene?.choices, resolvedLang, primaryGameLanguage, {}).length > 0;
  const resolvedSceneText = resolveSceneText(scene, resolvedLang, primaryGameLanguage);
  const fullSceneDialogue =
    resolvedSceneText.dialogueText.trim() || t('preview.defaultDialoguePlaceholder');

  const {
    visibleText: sceneTypedText,
    isTyping: isSceneTyping,
    completeNow: completeSceneTyping,
  } = useTypewriter({
    text: fullSceneDialogue,
    enabled: Boolean(scene) && isMotionTesting,
    active: showDialogueBox,
    speedMs: effectiveTypewriter.speedMs,
    soundId: effectiveTypewriter.sound,
    muted: audioMuted,
    volume: audioVolume,
    runKey: `${scene?.id ?? 'none'}-${resolvedLang}-${motionTestRunId}-${isMotionTesting ? 'test' : 'edit'}`,
  });

  const bgMeta = scene?.backgroundAssetId
    ? assetMetaMap.get(scene.backgroundAssetId)
    : undefined;
  const bgUrl = scene?.backgroundAssetId ? assetUrls[scene.backgroundAssetId] : undefined;
  const holdOriginal = Boolean(compareState?.holdOriginal);

  const {
    resolvedUrl: processedSceneBgUrl,
    isCrispPixels: isBgCrisp,
  } = useProcessedVisual({
    assetId: scene?.backgroundAssetId,
    rawUrl: bgUrl,
    pixelArt: bgMeta?.pixelArt,
    effect: scene?.backgroundEffect,
    fallbackBackdrop: scene
      ? {
          genreId: theme.genreId,
          accentColor: theme.accentColor,
          width: Math.min(resolutionSpec.width, 960),
          height: Math.min(resolutionSpec.height, 960),
        }
      : undefined,
    bypass: holdOriginal,
  });

  if (!scene) {
    return (
      <ScaledStageFrame resolutionSpec={resolutionSpec}>
        <div
          className="flex h-full w-full items-center justify-center bg-[#090B11] p-10 text-center text-slate-400"
          style={{fontSize: `${Math.round(20 * unit)}px`}}
        >
          {t('preview.stageEmpty')}
        </div>
      </ScaledStageFrame>
    );
  }

  const activeCharacter =
    scene.characters.find((c) => c.id === activeCharacterId) ?? scene.characters[0] ?? null;

  const hasAnySceneEffect =
    isVisualEffectActive(scene.backgroundEffect) ||
    scene.characters.some((c) => isVisualEffectActive(c.effect));
  const showSplitOverlay = Boolean(compareState?.splitEnabled) && !holdOriginal && hasAnySceneEffect;

  const pinSizePx = Math.max(26, Math.round(34 * unit));
  const pinFontPx = Math.max(12, Math.round(15 * unit));
  const overlayPadY = Math.round(8 * unit);
  const overlayPadX = Math.round(14 * unit);
  const overlayFontPx = Math.max(13, Math.round(16 * unit));

  const startLocMeta = activeCharacter?.startLocationId
    ? locations.find((l) => l.id === activeCharacter.startLocationId)
    : undefined;
  const endLocMeta = activeCharacter?.endLocationId
    ? locations.find((l) => l.id === activeCharacter.endLocationId)
    : undefined;

  const canDropStageImage = !isMotionTesting && Boolean(onAssignSceneBackground);

  return (
    <ScaledStageFrame
      resolutionSpec={resolutionSpec}
      stageStyle={{fontFamily: getGameFontStack(theme.fontFamily)}}
    >
      <div
        ref={stageRef}
        onClick={handleStageClick}
        onDragOver={(e) => {
          if (!canDropStageImage) return;
          if (isDraggingKind(e.dataTransfer, draggingAsset, 'image')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            if (stageDropMode === 'none') setStageDropMode('bg');
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setStageDropMode('none');
          }
        }}
        onDrop={(e) => {
          if (!canDropStageImage) return;
          e.preventDefault();
          const targetMode = stageDropMode === 'char' && activeCharacter ? 'char' : 'bg';
          setStageDropMode('none');
          const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
          if (payload && payload.kind === 'image') {
            if (targetMode === 'char' && activeCharacter && onAssignCharacterSprite) {
              onAssignCharacterSprite(scene.id, activeCharacter.id, payload.assetId, payload.fileName);
            } else {
              onAssignSceneBackground?.(scene.id, payload.assetId, payload.fileName);
            }
            endAssetDrag();
            return;
          }
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('image/') && onUploadDroppedImageToScene) {
            onUploadDroppedImageToScene(
              scene.id,
              file,
              targetMode,
              activeCharacter?.id,
            );
          }
        }}
        className={`relative h-full w-full overflow-hidden bg-[#090B11] select-none ${
          pointPickTarget && !isMotionTesting ? 'cursor-crosshair' : ''
        } ${stageDropMode !== 'none' ? 'ring-2 ring-inset ring-[#F5B041]' : ''}`}
      >
        {/* Background (Processed or Original) */}
        {processedSceneBgUrl && processedSceneBgUrl !== failedSceneBgUrl ? (
          <img
            src={processedSceneBgUrl}
            alt={scene.title}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailedSceneBgUrl(processedSceneBgUrl ?? null)}
            style={{imageRendering: isBgCrisp ? 'pixelated' : 'auto'}}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <GenreStageBackdrop genreId={theme.genreId} accentColor={theme.accentColor} />
        )}

        {/* Drag-Drop Cue Overlay when dragging an image */}
        {!isMotionTesting && (draggingAsset?.kind === 'image' || stageDropMode !== 'none') && (
          <div className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between p-4">
            <div
              className="self-start rounded-lg border border-[#F5B041]/70 bg-black/80 font-semibold text-[#FDE68A]"
              style={{
                padding: `${overlayPadY}px ${overlayPadX}px`,
                fontSize: `${overlayFontPx}px`,
              }}
            >
              {t('dragDrop.dropStageBgHint')}
            </div>

            {activeCharacter && onAssignCharacterSprite && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setStageDropMode('char');
                }}
                onDragLeave={(e) => {
                  if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
                  setStageDropMode('bg');
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setStageDropMode('none');
                  const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
                  if (payload && payload.kind === 'image') {
                    onAssignCharacterSprite(
                      scene.id,
                      activeCharacter.id,
                      payload.assetId,
                      payload.fileName,
                    );
                    endAssetDrag();
                    return;
                  }
                  const file = e.dataTransfer.files?.[0];
                  if (file && file.type.startsWith('image/') && onUploadDroppedImageToScene) {
                    onUploadDroppedImageToScene(scene.id, file, 'char', activeCharacter.id);
                  }
                }}
                className={`pointer-events-auto self-end rounded-xl border-2 border-dashed font-semibold transition-colors ${
                  stageDropMode === 'char'
                    ? 'border-[#34D399] bg-emerald-950/90 text-emerald-200'
                    : 'border-white/50 bg-black/80 text-white'
                }`}
                style={{
                  padding: `${Math.round(12 * unit)}px ${Math.round(18 * unit)}px`,
                  fontSize: `${overlayFontPx}px`,
                }}
              >
                {t('dragDrop.dropStageCharHint', {
                  name: activeCharacter.name || t('stepScene.charFallbackName', {index: 1}),
                })}
              </div>
            )}
          </div>
        )}

        {/* Point-picking instruction bar */}
        {pointPickTarget && !isMotionTesting && (
          <div
            className="absolute left-1/2 z-30 -translate-x-1/2 rounded-lg border border-[#F5B041]/60 bg-black/85 text-center font-medium text-[#FDE68A] shadow-lg whitespace-nowrap"
            style={{
              top: `${Math.round(18 * unit)}px`,
              padding: `${overlayPadY}px ${overlayPadX}px`,
              fontSize: `${overlayFontPx}px`,
            }}
          >
            {pointPickTarget === 'A' ? t('preview.pickHintA') : t('preview.pickHintB')}
          </div>
        )}

        {/* Active character A -> B trajectory line in edit mode */}
        {!isMotionTesting && activeCharacter && (
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          >
            <line
              ref={trajectoryLineRef}
              x1={activeCharacter.startX}
              y1={activeCharacter.startY}
              x2={activeCharacter.endX}
              y2={activeCharacter.endY}
              stroke={theme.accentColor}
              strokeWidth="0.6"
              strokeDasharray="1.8 1.4"
              strokeOpacity="0.85"
            />
          </svg>
        )}

        {/* Characters Layer */}
        {scene.characters.map((ch) => {
          const spriteMeta = ch.assetId ? assetMetaMap.get(ch.assetId) : undefined;
          const spriteUrl = ch.assetId ? assetUrls[ch.assetId] : undefined;
          const flipScale = resolveFlipScale(ch);
          const scaleFactor = (ch.scale || 100) / 100;
          const isActiveEditChar = !isMotionTesting && ch.id === activeCharacter?.id;

          return (
            <SceneCharacterSprite
              key={ch.id}
              character={ch}
              theme={theme}
              spriteMeta={spriteMeta}
              spriteUrl={spriteUrl}
              posX={ch.startX}
              posY={ch.startY}
              flipScale={flipScale}
              scaleFactor={scaleFactor}
              spriteMaxHeightPx={metrics.spriteMaxHeightPx}
              unit={unit}
              forceOriginal={holdOriginal}
              spriteRef={(el) => {
                if (el) {
                  mainSpriteRefs.current.set(ch.id, el);
                } else {
                  mainSpriteRefs.current.delete(ch.id);
                }
                if (isActiveEditChar) {
                  activeMainSpriteRef.current = el;
                }
              }}
            />
          );
        })}

        {/* Before/After Split-View Original Left Curtain */}
        {showSplitOverlay && (
          <>
            <div
              ref={splitCurtainRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              style={{
                clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                willChange: 'clip-path',
              }}
            >
              {bgUrl && bgUrl !== failedOrigBgUrl ? (
                <img
                  src={bgUrl}
                  alt=""
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setFailedOrigBgUrl(bgUrl ?? null)}
                  style={{imageRendering: bgMeta?.pixelArt ? 'pixelated' : 'auto'}}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <GenreStageBackdrop genreId={theme.genreId} accentColor={theme.accentColor} />
              )}

              {scene.characters.map((ch) => {
                const spriteMeta = ch.assetId ? assetMetaMap.get(ch.assetId) : undefined;
                const spriteUrl = ch.assetId ? assetUrls[ch.assetId] : undefined;
                const flipScale = resolveFlipScale(ch);
                const scaleFactor = (ch.scale || 100) / 100;
                const isActiveEditChar = !isMotionTesting && ch.id === activeCharacter?.id;

                return (
                  <SceneCharacterSprite
                    key={`orig-${ch.id}`}
                    character={ch}
                    theme={theme}
                    spriteMeta={spriteMeta}
                    spriteUrl={spriteUrl}
                    posX={ch.startX}
                    posY={ch.startY}
                    flipScale={flipScale}
                    scaleFactor={scaleFactor}
                    spriteMaxHeightPx={metrics.spriteMaxHeightPx}
                    unit={unit}
                    forceOriginal
                    spriteRef={(el) => {
                      if (el) {
                        origSpriteRefs.current.set(ch.id, el);
                      } else {
                        origSpriteRefs.current.delete(ch.id);
                      }
                      if (isActiveEditChar) {
                        activeOrigSpriteRef.current = el;
                      }
                    }}
                  />
                );
              })}
            </div>

            {/* Split Divider Handle (44px transparent hit target with centered 2px line) */}
            <div
              ref={splitDividerRef}
              role="separator"
              aria-orientation="vertical"
              aria-valuemin={5}
              aria-valuemax={95}
              aria-valuenow={splitPercent}
              aria-label={t('dither.splitPosition')}
              onPointerDown={handleSplitPointerDown}
              onClick={(e) => e.stopPropagation()}
              style={{
                left: `${splitPercent}%`,
                willChange: 'left',
                touchAction: 'none',
                userSelect: 'none',
              }}
              className="touch-none select-none absolute inset-y-0 z-20 flex w-11 -translate-x-1/2 cursor-ew-resize items-center justify-center bg-transparent"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none h-full w-0.5 bg-[#F5B041] shadow-[0_0_8px_rgba(0,0,0,0.9)]"
              />
              <div
                ref={splitLabelRef}
                style={{
                  top: '44%',
                  padding: `${Math.round(5 * unit)}px ${Math.round(8 * unit)}px`,
                  fontSize: `${Math.max(11, Math.round(13 * unit))}px`,
                }}
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F5B041] bg-[#0B0D14]/90 font-semibold text-[#FDE68A] shadow whitespace-nowrap"
              >
                {`↔ ${splitPercent}%`}
              </div>
            </div>

            <div
              className="pointer-events-none absolute z-20 rounded bg-black/75 font-medium text-slate-200"
              style={{
                top: `${Math.round(18 * unit)}px`,
                left: `${Math.round(18 * unit)}px`,
                padding: `${Math.round(4 * unit)}px ${Math.round(10 * unit)}px`,
                fontSize: `${Math.max(11, Math.round(13 * unit))}px`,
              }}
            >
              {t('dither.beforeLabel')}
            </div>
          </>
        )}

        {/* Hold-to-Compare Indicator */}
        {holdOriginal && hasAnySceneEffect && (
          <div
            className="pointer-events-none absolute z-20 rounded border border-[#F5B041]/60 bg-black/80 font-semibold text-[#FDE68A]"
            style={{
              top: `${Math.round(18 * unit)}px`,
              left: `${Math.round(18 * unit)}px`,
              padding: `${Math.round(5 * unit)}px ${Math.round(12 * unit)}px`,
              fontSize: `${Math.max(12, Math.round(14 * unit))}px`,
            }}
          >
            {t('dither.showingOriginal')}
          </div>
        )}

        {/* Draggable A and B Coordinate Pins for active character (Edit mode) */}
        {!isMotionTesting && activeCharacter && (
          <>
            <button
              ref={pinARef}
              type="button"
              onPointerDown={(e) =>
                handlePinPointerDown(
                  e,
                  activeCharacter.id,
                  'A',
                  activeCharacter.startX,
                  activeCharacter.startY,
                )
              }
              onClick={(e) => e.stopPropagation()}
              style={{
                left: `${activeCharacter.startX}%`,
                top: `${activeCharacter.startY}%`,
                touchAction: 'none',
                userSelect: 'none',
              }}
              aria-label={t('preview.pinAAria')}
              className="touch-none select-none absolute z-20 flex min-h-10 min-w-10 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full bg-transparent active:cursor-grabbing"
            >
              <span
                aria-hidden="true"
                style={{
                  width: `${pinSizePx}px`,
                  height: `${pinSizePx}px`,
                  fontSize: `${pinFontPx}px`,
                }}
                className="pointer-events-none flex items-center justify-center rounded-full border-2 border-white bg-emerald-500 font-bold text-[#0B0D14] shadow-md"
              >
                A
              </span>
            </button>
            {startLocMeta && (
              <div
                ref={pinALocRef}
                style={{
                  left: `${activeCharacter.startX}%`,
                  top: `${activeCharacter.startY}%`,
                  transform: `translate(-50%, ${Math.round(pinSizePx * 0.72)}px)`,
                  fontSize: `${Math.max(10, Math.round(11 * unit))}px`,
                  padding: `${Math.round(2 * unit)}px ${Math.round(6 * unit)}px`,
                }}
                className="font-studio-mono pointer-events-none absolute z-20 rounded bg-black/80 text-emerald-300 whitespace-nowrap"
              >
                {startLocMeta.path}
              </div>
            )}

            <button
              ref={pinBRef}
              type="button"
              onPointerDown={(e) =>
                handlePinPointerDown(
                  e,
                  activeCharacter.id,
                  'B',
                  activeCharacter.endX,
                  activeCharacter.endY,
                )
              }
              onClick={(e) => e.stopPropagation()}
              style={{
                left: `${activeCharacter.endX}%`,
                top: `${activeCharacter.endY}%`,
                touchAction: 'none',
                userSelect: 'none',
              }}
              aria-label={t('preview.pinBAria')}
              className="touch-none select-none absolute z-20 flex min-h-10 min-w-10 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full bg-transparent active:cursor-grabbing"
            >
              <span
                aria-hidden="true"
                style={{
                  width: `${pinSizePx}px`,
                  height: `${pinSizePx}px`,
                  fontSize: `${pinFontPx}px`,
                }}
                className="pointer-events-none flex items-center justify-center rounded-full border-2 border-white bg-[#F5B041] font-bold text-[#0B0D14] shadow-md"
              >
                B
              </span>
            </button>
            {endLocMeta && (
              <div
                ref={pinBLocRef}
                style={{
                  left: `${activeCharacter.endX}%`,
                  top: `${activeCharacter.endY}%`,
                  transform: `translate(-50%, ${Math.round(pinSizePx * 0.72)}px)`,
                  fontSize: `${Math.max(10, Math.round(11 * unit))}px`,
                  padding: `${Math.round(2 * unit)}px ${Math.round(6 * unit)}px`,
                }}
                className="font-studio-mono pointer-events-none absolute z-20 rounded bg-black/80 text-[#FDE68A] whitespace-nowrap"
              >
                {endLocMeta.path}
              </div>
            )}
          </>
        )}

        {/* Motion / Typewriter test overlay controls */}
        {isMotionTesting ? (
          <div
            dir={getLanguageDirection(resolvedLang)}
            className="pointer-events-none absolute inset-0 z-30"
          >
            <div
              className="pointer-events-auto absolute flex items-center gap-2.5"
              style={{
                top: `${Math.round(18 * unit)}px`,
                insetInlineEnd: `${Math.round(20 * unit)}px`,
              }}
            >
            {testCompleted && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  unlockTypewriterAudio();
                  onTriggerMotionTest();
                }}
                style={{
                  padding: `${overlayPadY}px ${overlayPadX}px`,
                  fontSize: `${overlayFontPx}px`,
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 font-medium text-white hover:bg-black/90"
              >
                <Play className="h-4 w-4 text-[#F5B041]" />
                <span>{t('preview.replayMotion')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStopMotionTest();
              }}
              style={{
                padding: `${overlayPadY}px ${overlayPadX}px`,
                fontSize: `${overlayFontPx}px`,
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 font-medium text-slate-200 hover:bg-black/90"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t('preview.returnToEdit')}</span>
            </button>
            </div>
          </div>
        ) : (
          !pointPickTarget && (
            <div
              dir={getLanguageDirection(resolvedLang)}
              className="pointer-events-none absolute inset-0 z-30"
            >
              <div
                className="pointer-events-auto absolute"
                style={{
                  top: `${Math.round(18 * unit)}px`,
                  insetInlineEnd: `${Math.round(20 * unit)}px`,
                }}
              >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  unlockTypewriterAudio();
                  onTriggerMotionTest();
                }}
                style={{
                  padding: `${overlayPadY}px ${overlayPadX}px`,
                  fontSize: `${overlayFontPx}px`,
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/70 font-medium text-white backdrop-blur-xs hover:border-[#F5B041]/60 hover:bg-black/90"
              >
                <Play className="h-4 w-4 text-[#F5B041]" />
                <span>{t('preview.replayTypewriter')}</span>
              </button>
              </div>
            </div>
          )
        )}

        {/* Scene Dialogue Box */}
        <div
          className={`absolute z-20 transition-opacity duration-300 ${
            showDialogueBox ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
          style={{
            left: `${metrics.dialogueMarginX}px`,
            right: `${metrics.dialogueMarginX}px`,
            bottom: `${metrics.dialogueMarginBottom}px`,
          }}
        >
          <div
            dir={getLanguageDirection(resolvedLang)}
            onClick={(e) => {
              if (!isMotionTesting) return;
              e.stopPropagation();
              if (isSceneTyping) {
                unlockTypewriterAudio();
                completeSceneTyping();
              } else if (testCompleted && !hasChoices) {
                onStopMotionTest();
              }
            }}
            className={
              isMotionTesting && (isSceneTyping || (testCompleted && !hasChoices))
                ? 'cursor-pointer'
                : ''
            }
            style={{
              ...getDialogueBoxCss({
                borderStyle: theme.dialogueBorderStyle,
                borderColor: theme.borderColor,
                backgroundColor: dialogueBackground,
                unit,
                variant: 'dialogue',
              }),
              color: theme.textColor,
              padding: `${metrics.dialoguePadY}px ${metrics.dialoguePadX}px`,
            }}
          >
            {resolvedSceneText.speakerName.trim() && (
              <div className="mb-2 flex items-center justify-between gap-3">
                <div
                  className="font-bold tracking-wide"
                  style={{color: theme.accentColor, fontSize: `${metrics.speakerFontPx}px`}}
                >
                  {resolvedSceneText.speakerName}
                </div>
              </div>
            )}
            <p
              className="leading-relaxed"
              style={{
                fontSize: `${metrics.dialogueFontPx}px`,
                minHeight: '2.6em',
              }}
            >
              {sceneTypedText}
              {isMotionTesting && isSceneTyping && (
                <span
                  aria-hidden="true"
                  className="ms-0.5 inline-block animate-pulse font-bold"
                  style={{color: theme.accentColor}}
                >
                  ▍
                </span>
              )}
              {isMotionTesting && !isSceneTyping && testCompleted && !hasChoices && (
                <span
                  aria-hidden="true"
                  className="ms-1.5 inline-block align-baseline text-[0.8em] opacity-85 animate-bounce motion-reduce:animate-none"
                  style={{color: theme.accentColor}}
                >
                  ▾
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Waiting for character movement badge */}
        {isMotionTesting && !showDialogueBox && (
          <div
            className="absolute left-1/2 z-20 -translate-x-1/2 rounded-lg bg-black/75 font-medium text-slate-200 whitespace-nowrap"
            style={{
              bottom: `${metrics.dialogueMarginBottom}px`,
              padding: `${overlayPadY}px ${overlayPadX}px`,
              fontSize: `${overlayFontPx}px`,
            }}
          >
            {t('preview.waitingForMotion')}
          </div>
        )}
      </div>
    </ScaledStageFrame>
  );
}
