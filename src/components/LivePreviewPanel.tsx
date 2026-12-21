import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Columns2,
  Eye,
  Languages,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  isDraggingKind,
  readDraggedAsset,
  useDragAsset,
} from '../context/DragAssetContext';
import {useFullscreen} from '../hooks/useFullscreen';
import {useProcessedVisual} from '../hooks/useProcessedVisual';
import {useSplitDrag} from '../hooks/useSplitDrag';
import {useTypewriter} from '../hooks/useTypewriter';
import {getLanguageDirection} from '../data/turkicLanguages';
import {useI18n} from '../i18n/I18nContext';
import {
  AssetMeta,
  GameResolutionId,
  PlayerAudioSettings,
  SceneItem,
  StageLocation,
  TaleboundProject,
  WizardStep,
} from '../types/project';
import {isVisualEffectActive} from '../utils/ditherCatalog';
import {hexToRgba} from '../utils/formatters';
import {getAllGameLanguages, resolveMainMenuTexts} from '../utils/gameLanguages';
import {
  GAME_RESOLUTIONS,
  getResolutionSpec,
  getStageTypographyMetrics,
} from '../utils/resolution';
import {unlockTypewriterAudio} from '../utils/typewriterAudio';
import {getDialogueBoxCss, getGameFontStack} from '../utils/dialogueBoxStyle';
import {getMenuButtonGroupAlignItems, getMenuButtonStyle} from '../utils/menuButtonStyle';
import {EffectCompareState} from './DitherLabPanel';
import {ScaledStageFrame} from './ScaledStageFrame';
import {GenreStageBackdrop, ScenePreviewStage} from './ScenePreviewStage';
import {PointPickTarget} from './steps/StepSceneEditor';

interface LivePreviewPanelProps {
  project: TaleboundProject;
  currentStep: WizardStep;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  locations?: StageLocation[];
  activeCharacterId: string | null;
  pointPickTarget: PointPickTarget;
  isMotionTesting: boolean;
  motionTestRunId: number;
  compareState?: EffectCompareState;
  onChangeCompareState?: (patch: Partial<EffectCompareState>) => void;
  onChangeResolution?: (resolution: GameResolutionId) => void;
  onUpdateAudioSettings?: (patch: Partial<PlayerAudioSettings>) => void;
  onSetScenePoint: (
    sceneId: string,
    characterId: string,
    target: 'A' | 'B',
    x: number,
    y: number,
  ) => void;
  onClearPickTarget: () => void;
  onTriggerMotionTest: () => void;
  onStopMotionTest: () => void;
  onAssignMenuBackground?: (assetId: string, fileName?: string) => void;
  onAssignMenuMusic?: (assetId: string, fileName?: string) => void;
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
  onUploadDroppedMediaToMenu?: (file: File, kind: 'image' | 'audio') => void;
  isSplashActive?: boolean;
}

type PreviewTab = 'theme' | 'menu' | 'scene';
type MenuPreviewSubScreen = 'menu' | 'settings' | 'credits';

function resolveSceneAudioAssetId(
  project: TaleboundProject,
  scene: SceneItem | null,
  t: (key: string, params?: Record<string, string | number>) => string,
): {
  assetId: string | null;
  sourceLabel: string;
} {
  if (!scene) {
    return {
      assetId: project.mainMenu.musicAssetId,
      sourceLabel: project.mainMenu.musicAssetId
        ? t('preview.audioMenuSource')
        : t('preview.audioNoSource'),
    };
  }

  if (scene.musicMode === 'mute') {
    return {assetId: null, sourceLabel: t('preview.audioSceneMuted')};
  }

  if (scene.musicMode === 'custom') {
    return {
      assetId: scene.musicAssetId,
      sourceLabel: scene.musicAssetId
        ? t('preview.audioSceneCustom')
        : t('preview.audioSceneCustomEmpty'),
    };
  }

  const idx = project.scenes.findIndex((s) => s.id === scene.id);
  for (let i = idx - 1; i >= 0; i -= 1) {
    const prev = project.scenes[i];
    if (prev.musicMode === 'mute') {
      return {assetId: null, sourceLabel: t('preview.audioMutedAt', {title: prev.title})};
    }
    if (prev.musicMode === 'custom' && prev.musicAssetId) {
      return {
        assetId: prev.musicAssetId,
        sourceLabel: t('preview.audioContinuedFrom', {title: prev.title}),
      };
    }
  }

  if (project.mainMenu.musicAssetId) {
    return {
      assetId: project.mainMenu.musicAssetId,
      sourceLabel: t('preview.audioContinuedFromMenu'),
    };
  }

  return {assetId: null, sourceLabel: t('preview.audioNoPrevious')};
}

export function LivePreviewPanel({
  project,
  currentStep,
  assetMetas,
  assetUrls,
  locations = [],
  activeCharacterId,
  pointPickTarget,
  isMotionTesting,
  motionTestRunId,
  compareState,
  onChangeCompareState,
  onChangeResolution,
  onUpdateAudioSettings,
  onSetScenePoint,
  onClearPickTarget,
  onTriggerMotionTest,
  onStopMotionTest,
  onAssignMenuBackground,
  onAssignMenuMusic,
  onAssignSceneBackground,
  onAssignCharacterSprite,
  onUploadDroppedImageToScene,
  onUploadDroppedMediaToMenu,
  isSplashActive = false,
}: LivePreviewPanelProps) {
  const {t, lang} = useI18n();
  const {draggingAsset, endAssetDrag} = useDragAsset();
  const {theme, mainMenu} = project;

  const resSpec = getResolutionSpec(project.resolution);
  const metrics = getStageTypographyMetrics(resSpec);
  const unit = metrics.unit;
  const isPortrait = resSpec.height > resSpec.width;

  const allGameLanguages = useMemo(
    () => getAllGameLanguages(project.gameLanguage, project.additionalLanguages),
    [project.gameLanguage, project.additionalLanguages],
  );

  const [previewMode, setPreviewMode] = useState<PreviewTab>(
    currentStep === 1 ? 'theme' : currentStep === 2 ? 'menu' : 'scene',
  );
  const [menuSubScreen, setMenuSubScreen] = useState<MenuPreviewSubScreen>('menu');
  const [previewGameLang, setPreviewGameLang] = useState<string>(project.gameLanguage);
  const [menuLangOpen, setMenuLangOpen] = useState(false);
  const [settingsLangOpen, setSettingsLangOpen] = useState(false);
  const menuLangContainerRef = useRef<HTMLDivElement | null>(null);
  const menuLangTriggerRef = useRef<HTMLButtonElement | null>(null);
  const menuLangListboxRef = useRef<HTMLDivElement | null>(null);
  const settingsLangContainerRef = useRef<HTMLDivElement | null>(null);
  const settingsLangTriggerRef = useRef<HTMLButtonElement | null>(null);
  const settingsLangListboxRef = useRef<HTMLDivElement | null>(null);
  const [menuClickHint, setMenuClickHint] = useState<string | null>(null);
  const menuClickHintTimerRef = useRef<number | null>(null);
  const [themeReplayCount, setThemeReplayCount] = useState(0);
  const [themeAudioArmed, setThemeAudioArmed] = useState(false);
  const [menuDropHover, setMenuDropHover] = useState(false);
  const [failedMenuBgUrl, setFailedMenuBgUrl] = useState<string | null>(null);
  const [failedOrigMenuBgUrl, setFailedOrigMenuBgUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!menuLangOpen && !settingsLangOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        menuLangOpen &&
        menuLangContainerRef.current &&
        !menuLangContainerRef.current.contains(target)
      ) {
        setMenuLangOpen(false);
      }
      if (
        settingsLangOpen &&
        settingsLangContainerRef.current &&
        !settingsLangContainerRef.current.contains(target)
      ) {
        setSettingsLangOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (menuLangOpen) {
        setMenuLangOpen(false);
        menuLangTriggerRef.current?.focus();
      }
      if (settingsLangOpen) {
        setSettingsLangOpen(false);
        settingsLangTriggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuLangOpen, settingsLangOpen]);

  useEffect(() => {
    if (!compareState?.holdOriginal || !onChangeCompareState) return;
    const releaseHold = () => onChangeCompareState({holdOriginal: false});
    window.addEventListener('blur', releaseHold);
    return () => window.removeEventListener('blur', releaseHold);
  }, [compareState?.holdOriginal, onChangeCompareState]);

  const handleLangListboxKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
    listboxEl: HTMLDivElement | null,
  ) => {
    if (
      event.key !== 'ArrowDown' &&
      event.key !== 'ArrowUp' &&
      event.key !== 'Home' &&
      event.key !== 'End'
    ) {
      return;
    }
    const items = Array.from(
      listboxEl?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [],
    );
    if (items.length === 0) return;
    event.preventDefault();
    const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIdx = 0;
    if (event.key === 'ArrowDown') {
      nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % items.length;
    } else if (event.key === 'ArrowUp') {
      nextIdx = currentIdx <= 0 ? items.length - 1 : currentIdx - 1;
    } else if (event.key === 'End') {
      nextIdx = items.length - 1;
    }
    items[nextIdx]?.focus();
  };

  // Fullscreen state
  const previewFsRef = useRef<HTMLDivElement | null>(null);
  const menuStageRef = useRef<HTMLDivElement | null>(null);
  const {isFullscreen, toggleFullscreen, exitFullscreen} = useFullscreen(previewFsRef);

  // Audio player state synced with project.audioSettings
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [localMuted, setLocalMuted] = useState(project.audioSettings.muted);
  const [localVolumePct, setLocalVolumePct] = useState(project.audioSettings.volume);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const isMuted = onUpdateAudioSettings ? project.audioSettings.muted : localMuted;
  const volumePct = onUpdateAudioSettings ? project.audioSettings.volume : localVolumePct;
  const volumeNormalized = Math.max(0, Math.min(1, volumePct / 100));

  useEffect(() => {
    if (!allGameLanguages.some((l) => l.code === previewGameLang)) {
      setPreviewGameLang(project.gameLanguage);
    }
  }, [allGameLanguages, previewGameLang, project.gameLanguage]);

  useEffect(() => {
    setMenuLangOpen(false);
    setSettingsLangOpen(false);
    if (previewMode !== 'menu') {
      setMenuSubScreen('menu');
    }
  }, [previewMode, menuSubScreen]);

  useEffect(() => {
    if (menuSubScreen === 'settings' && !mainMenu.showSettingsButton) {
      setMenuSubScreen('menu');
    }
    if (menuSubScreen === 'credits' && !mainMenu.showCreditsButton) {
      setMenuSubScreen('menu');
    }
  }, [menuSubScreen, mainMenu.showSettingsButton, mainMenu.showCreditsButton]);

  useEffect(() => {
    if (currentStep === 1) {
      setPreviewMode('theme');
    } else if (currentStep === 2) {
      setPreviewMode('menu');
    } else if (currentStep === 3) {
      setPreviewMode('scene');
    }
  }, [currentStep]);

  useEffect(() => {
    return () => {
      if (menuClickHintTimerRef.current !== null) {
        window.clearTimeout(menuClickHintTimerRef.current);
        menuClickHintTimerRef.current = null;
      }
    };
  }, []);

  const menuSplitPercent = compareState?.splitPercent ?? 50;
  const {
    curtainRef: menuSplitCurtainRef,
    dividerRef: menuSplitDividerRef,
    labelRef: menuSplitLabelRef,
    handleDividerPointerDown: handleMenuSplitPointerDown,
  } = useSplitDrag({
    splitPercent: menuSplitPercent,
    containerRef: menuStageRef,
    onCommit: onChangeCompareState
      ? (nextPercent) => onChangeCompareState({splitPercent: nextPercent})
      : undefined,
  });

  const selectedScene =
    project.scenes.find((s) => s.id === project.selectedSceneId) ?? project.scenes[0] ?? null;

  const resolvedMenu = useMemo(
    () => resolveMainMenuTexts(mainMenu, previewGameLang, project.gameLanguage),
    [mainMenu, previewGameLang, project.gameLanguage],
  );

  const menuBgMeta = mainMenu.backgroundAssetId
    ? assetMetas.find((m) => m.assetId === mainMenu.backgroundAssetId)
    : undefined;
  const menuBgUrl = mainMenu.backgroundAssetId
    ? assetUrls[mainMenu.backgroundAssetId]
    : undefined;

  const holdOriginal = Boolean(compareState?.holdOriginal);
  const {resolvedUrl: processedMenuBgUrl, isCrispPixels: isMenuBgCrisp} = useProcessedVisual({
    assetId: mainMenu.backgroundAssetId,
    rawUrl: menuBgUrl,
    pixelArt: menuBgMeta?.pixelArt,
    effect: mainMenu.backgroundEffect,
    fallbackBackdrop: {
      genreId: theme.genreId,
      accentColor: theme.accentColor,
      width: Math.min(resSpec.width, 960),
      height: Math.min(resSpec.height, 960),
    },
    bypass: holdOriginal,
  });

  const menuEffectActive = isVisualEffectActive(mainMenu.backgroundEffect);
  const sceneEffectActive = Boolean(
    selectedScene &&
      (isVisualEffectActive(selectedScene.backgroundEffect) ||
        selectedScene.characters.some((c) => isVisualEffectActive(c.effect))),
  );
  const activeTabHasVisualEffect =
    (previewMode === 'menu' && menuEffectActive) ||
    (previewMode === 'scene' && sceneEffectActive);

  const resolvedAudio = useMemo(() => {
    if (previewMode === 'scene') {
      return resolveSceneAudioAssetId(project, selectedScene, t);
    }
    return {
      assetId: mainMenu.musicAssetId,
      sourceLabel: mainMenu.musicAssetId
        ? `${t('preview.audioMenuSource')} · ${t('preview.loopActive')}`
        : '',
    };
  }, [previewMode, project, selectedScene, mainMenu.musicAssetId, t]);

  const activeMusicUrl = resolvedAudio.assetId ? assetUrls[resolvedAudio.assetId] : undefined;
  const activeMusicMeta = resolvedAudio.assetId
    ? assetMetas.find((m) => m.assetId === resolvedAudio.assetId)
    : undefined;

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioTime(0);
    setAudioDuration(0);
    setAudioError(null);
  }, [activeMusicUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
    audio.volume = volumeNormalized;
  }, [isMuted, volumeNormalized, activeMusicUrl]);

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
    };
  }, []);

  const setMutedState = (nextMuted: boolean) => {
    if (onUpdateAudioSettings) {
      onUpdateAudioSettings({muted: nextMuted});
    } else {
      setLocalMuted(nextMuted);
    }
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
    }
  };

  const setVolumeState = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
    if (onUpdateAudioSettings) {
      onUpdateAudioSettings({volume: clamped, muted: clamped === 0 ? true : false});
    } else {
      setLocalVolumePct(clamped);
      setLocalMuted(clamped === 0);
    }
    if (audioRef.current) {
      audioRef.current.volume = clamped / 100;
      audioRef.current.muted = clamped === 0;
    }
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !activeMusicUrl) return;

    setAudioError(null);
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      audio.muted = isMuted;
      audio.volume = volumeNormalized;
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setAudioError(t('preview.audioError'));
    }
  };

  const toggleMute = () => {
    setMutedState(!isMuted);
  };

  const formatAudioSec = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return '0:00';
    const mins = Math.floor(sec / 60);
    const rem = Math.floor(sec % 60);
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  const dialogueBackground = hexToRgba(theme.dialogueBgColor, theme.dialogueOpacity);
  const themeSampleText = t('preview.defaultDialoguePlaceholder');

  const {
    visibleText: themeTypedText,
    isTyping: isThemeTyping,
    completeNow: completeThemeTyping,
  } = useTypewriter({
    text: themeSampleText,
    enabled: previewMode === 'theme',
    active: !isSplashActive && previewMode === 'theme',
    speedMs: theme.typewriterSpeedMs,
    soundId: theme.typewriterSound,
    muted: isMuted || !themeAudioArmed,
    volume: volumeNormalized,
    runKey: `${theme.genreId}-${theme.typewriterSound}-${theme.typewriterSpeedMs}-${themeReplayCount}`,
  });

  const nonFullscreenBoxClass = isPortrait
    ? 'relative h-[min(64vh,520px)] w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-stage-backdrop)] p-2'
    : resSpec.aspectRatioLabel === '4:3'
      ? 'relative h-[min(54vh,460px)] w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-stage-backdrop)] p-1'
      : 'relative aspect-video w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-stage-backdrop)]';

  return (
    <aside
      aria-label={t('preview.ariaLabel')}
      style={{boxShadow: 'var(--ui-card-shadow)'}}
      className="flex min-w-0 flex-col rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 sm:p-5"
    >
      {/* Preview Top Bar */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-sm font-semibold text-[var(--ui-text)]">
              {t('preview.heading')}
            </h2>
            <span className="font-studio-mono rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ui-accent-fg)] tabular-nums">
              {resSpec.width}×{resSpec.height} · {resSpec.aspectRatioLabel}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--ui-text-muted)]">
            {previewMode === 'theme'
              ? t('preview.subtitleTheme', {genre: t(`genres.${theme.genreId}.name`)})
              : previewMode === 'menu'
                ? t('preview.subtitleMenu')
                : selectedScene
                  ? t('preview.subtitleScene', {
                      title: selectedScene.title || t('preview.tabScene'),
                    })
                  : t('preview.subtitleSceneFallback')}
          </p>
        </div>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          {onChangeResolution && (
            <select
              aria-label={t('resolution.quickLabel')}
              value={project.resolution}
              onChange={(e) => onChangeResolution(e.target.value as GameResolutionId)}
              className="min-w-0 max-w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1.5 text-[11px] font-medium text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
            >
              {GAME_RESOLUTIONS.map((res) => (
                <option key={res.id} value={res.id}>
                  {res.width}×{res.height} ({res.aspectRatioLabel})
                </option>
              ))}
            </select>
          )}

          <div
            role="tablist"
            aria-label={t('preview.modeAria')}
            className="flex min-w-0 max-w-full flex-wrap items-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={previewMode === 'theme'}
              onClick={() => setPreviewMode('theme')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                previewMode === 'theme'
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
              }`}
            >
              {t('preview.tabTheme')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={previewMode === 'menu'}
              onClick={() => setPreviewMode('menu')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                previewMode === 'menu'
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
              }`}
            >
              {t('preview.tabMenu')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={previewMode === 'scene'}
              onClick={() => setPreviewMode('scene')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                previewMode === 'scene'
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
              }`}
            >
              {t('preview.tabScene')}
            </button>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? t('resolution.exitFullscreen') : t('resolution.fullscreen')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                <span>{t('resolution.exitFullscreen')}</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                <span>{t('resolution.fullscreen')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Viewport (supports browser Fullscreen while preserving exact aspect ratio) */}
      <div
        ref={previewFsRef}
        className={
          isFullscreen
            ? 'relative flex h-screen w-screen flex-col items-center justify-center bg-[#090B11] p-4 sm:p-8'
            : nonFullscreenBoxClass
        }
      >
        {isFullscreen && (
          <div className="mb-3 flex w-full max-w-6xl items-center justify-between gap-3">
            <span className="text-xs text-slate-300">
              <strong className="font-studio-mono text-[#D99B26]">
                {resSpec.width} × {resSpec.height}
              </strong>{' '}
              · {t('resolution.fullscreenHint')}
            </span>
            <button
              type="button"
              onClick={exitFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#181B20] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#20242B]"
            >
              <Minimize2 className="h-3.5 w-3.5 text-[#D99B26]" />
              <span>{t('resolution.exitFullscreen')}</span>
            </button>
          </div>
        )}

        {/* Preview Game Language Bar (when extra languages exist & in Menu or Scene tab) */}
        {(previewMode === 'scene' || previewMode === 'menu') && allGameLanguages.length > 1 && (
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ui-text-muted)]">
              <Languages className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
              <span>{t('preview.previewLanguageLabel')}</span>
            </span>
            {project.languageSwitcherLayout === 'buttons' ? (
              <div className="flex flex-wrap items-center gap-1">
                {allGameLanguages.map((langItem) => (
                  <button
                    key={langItem.code}
                    type="button"
                    aria-pressed={previewGameLang === langItem.code}
                    onClick={() => setPreviewGameLang(langItem.code)}
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      previewGameLang === langItem.code
                        ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                        : 'border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                    }`}
                  >
                    {langItem.name}
                  </button>
                ))}
              </div>
            ) : (
              <select
                aria-label={t('preview.previewLanguageLabel')}
                value={previewGameLang}
                onChange={(e) => setPreviewGameLang(e.target.value)}
                className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                {allGameLanguages.map((langItem) => (
                  <option key={langItem.code} value={langItem.code}>
                    {langItem.name} ({langItem.code.toUpperCase()})
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className="min-h-0 w-full flex-1 h-full">
          {previewMode === 'scene' ? (
            <ScenePreviewStage
              scene={selectedScene}
              theme={theme}
              resolutionSpec={resSpec}
              assetMetas={assetMetas}
              assetUrls={assetUrls}
              locations={locations}
              activeCharacterId={activeCharacterId}
              pointPickTarget={pointPickTarget}
              isMotionTesting={isMotionTesting}
              motionTestRunId={motionTestRunId}
              activeGameLanguage={previewGameLang}
              primaryGameLanguage={project.gameLanguage}
              audioMuted={isMuted}
              audioVolume={volumeNormalized}
              compareState={compareState}
              onChangeCompareState={onChangeCompareState}
              onSetPoint={(charId, target, x, y) => {
                if (selectedScene) {
                  onSetScenePoint(selectedScene.id, charId, target, x, y);
                }
              }}
              onClearPickTarget={onClearPickTarget}
              onTriggerMotionTest={onTriggerMotionTest}
              onStopMotionTest={onStopMotionTest}
              onAssignSceneBackground={onAssignSceneBackground}
              onAssignCharacterSprite={onAssignCharacterSprite}
              onUploadDroppedImageToScene={onUploadDroppedImageToScene}
            />
          ) : (
            <ScaledStageFrame
              resolutionSpec={resSpec}
              stageStyle={{fontFamily: getGameFontStack(theme.fontFamily)}}
            >
              <div
                ref={menuStageRef}
                onDragOver={(e) => {
                  if (previewMode !== 'menu') return;
                  if (isDraggingKind(e.dataTransfer, draggingAsset)) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'copy';
                    setMenuDropHover(true);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setMenuDropHover(false);
                  }
                }}
                onDrop={(e) => {
                  if (previewMode !== 'menu') return;
                  e.preventDefault();
                  setMenuDropHover(false);
                  const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
                  if (payload) {
                    if (payload.kind === 'image') {
                      onAssignMenuBackground?.(payload.assetId, payload.fileName);
                    } else {
                      onAssignMenuMusic?.(payload.assetId, payload.fileName);
                    }
                    endAssetDrag();
                    return;
                  }
                  const file = e.dataTransfer.files?.[0];
                  if (file && onUploadDroppedMediaToMenu) {
                    if (file.type.startsWith('image/')) {
                      onUploadDroppedMediaToMenu(file, 'image');
                    } else if (file.type.startsWith('audio/')) {
                      onUploadDroppedMediaToMenu(file, 'audio');
                    }
                  }
                }}
                className={`relative h-full w-full overflow-hidden bg-[#090B11] ${
                  menuDropHover ? 'ring-2 ring-inset ring-[#F5B041]' : ''
                }`}
              >
                {previewMode === 'menu' ? (
                  <>
                    {processedMenuBgUrl && processedMenuBgUrl !== failedMenuBgUrl ? (
                      <img
                        src={processedMenuBgUrl}
                        alt={t('preview.subtitleMenu')}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => setFailedMenuBgUrl(processedMenuBgUrl ?? null)}
                        style={{imageRendering: isMenuBgCrisp ? 'pixelated' : 'auto'}}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : (
                      <GenreStageBackdrop genreId={theme.genreId} accentColor={theme.accentColor} />
                    )}

                    {(menuDropHover || draggingAsset !== null) && (
                      <div
                        className="pointer-events-none absolute z-40 rounded-lg border border-[#F5B041]/70 bg-black/80 font-semibold text-[#FDE68A]"
                        style={{
                          top: `${Math.round(18 * unit)}px`,
                          left: `${Math.round(18 * unit)}px`,
                          padding: `${Math.round(8 * unit)}px ${Math.round(14 * unit)}px`,
                          fontSize: `${Math.max(13, Math.round(16 * unit))}px`,
                        }}
                      >
                        {draggingAsset?.kind === 'audio'
                          ? t('dragDrop.dropMenuAudio')
                          : t('dragDrop.dropMenuBg')}
                      </div>
                    )}

                    {/* Before/After Split Curtain in Menu Preview */}
                    {Boolean(compareState?.splitEnabled) && !holdOriginal && menuEffectActive && (
                      <>
                        <div
                          ref={menuSplitCurtainRef}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 overflow-hidden"
                          style={{
                            clipPath: `inset(0 ${100 - menuSplitPercent}% 0 0)`,
                            willChange: 'clip-path',
                          }}
                        >
                          {menuBgUrl && menuBgUrl !== failedOrigMenuBgUrl ? (
                            <img
                              src={menuBgUrl}
                              alt=""
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() => setFailedOrigMenuBgUrl(menuBgUrl ?? null)}
                              style={{imageRendering: menuBgMeta?.pixelArt ? 'pixelated' : 'auto'}}
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                          ) : (
                            <GenreStageBackdrop
                              genreId={theme.genreId}
                              accentColor={theme.accentColor}
                            />
                          )}
                        </div>
                        <div
                          ref={menuSplitDividerRef}
                          role="separator"
                          aria-orientation="vertical"
                          aria-valuemin={5}
                          aria-valuemax={95}
                          aria-valuenow={menuSplitPercent}
                          aria-label={t('dither.splitPosition')}
                          onPointerDown={handleMenuSplitPointerDown}
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            left: `${menuSplitPercent}%`,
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
                            ref={menuSplitLabelRef}
                            style={{
                              top: '22%',
                              padding: `${Math.round(5 * unit)}px ${Math.round(8 * unit)}px`,
                              fontSize: `${Math.max(11, Math.round(13 * unit))}px`,
                            }}
                            className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F5B041] bg-[#0B0D14]/90 font-semibold text-[#FDE68A] shadow whitespace-nowrap"
                          >
                            {`↔ ${menuSplitPercent}%`}
                          </div>
                        </div>
                      </>
                    )}

                    {holdOriginal && menuEffectActive && (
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

                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/35"
                    />

                    {/* In-stage Language Switcher when extra languages exist */}
                    {allGameLanguages.length > 1 && (
                      <div
                        dir={getLanguageDirection(previewGameLang)}
                        className="pointer-events-none absolute inset-0 z-30"
                      >
                        <div
                          className="pointer-events-auto absolute flex items-center gap-2"
                          style={{
                            top: `${Math.round(18 * unit)}px`,
                            insetInlineEnd: `${Math.round(20 * unit)}px`,
                          }}
                        >
                        {project.languageSwitcherLayout === 'buttons' ? (
                          <div
                            className="flex flex-wrap items-center gap-1.5 rounded-lg border bg-black/70 p-1"
                            style={{borderColor: `${theme.borderColor}88`}}
                          >
                            {allGameLanguages.map((langItem) => {
                              const active = previewGameLang === langItem.code;
                              return (
                                <button
                                  key={langItem.code}
                                  type="button"
                                  title={langItem.name}
                                  onClick={() => setPreviewGameLang(langItem.code)}
                                  className="rounded-md font-semibold transition-colors"
                                  style={{
                                    padding: `${Math.round(5 * unit)}px ${Math.round(10 * unit)}px`,
                                    fontSize: `${Math.max(11, Math.round(13 * unit))}px`,
                                    backgroundColor: active ? theme.accentColor : 'transparent',
                                    color: active ? '#070A14' : theme.textColor,
                                  }}
                                >
                                  {langItem.code.toUpperCase()}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div ref={menuLangContainerRef} className="relative">
                            <button
                              ref={menuLangTriggerRef}
                              type="button"
                              aria-haspopup="listbox"
                              aria-expanded={menuLangOpen}
                              aria-label={t('preview.languageLabel')}
                              onClick={() => setMenuLangOpen((open) => !open)}
                              onKeyDown={(e) => {
                                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                                  e.preventDefault();
                                  setMenuLangOpen(true);
                                  requestAnimationFrame(() => {
                                    menuLangListboxRef.current
                                      ?.querySelector<HTMLButtonElement>('[role="option"]')
                                      ?.focus();
                                  });
                                }
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg border bg-black/80 font-semibold transition-colors hover:bg-black/90"
                              style={{
                                borderColor: menuLangOpen ? theme.accentColor : theme.borderColor,
                                color: theme.textColor,
                                padding: `${Math.round(6 * unit)}px ${Math.round(12 * unit)}px`,
                                fontSize: `${Math.max(12, Math.round(14 * unit))}px`,
                              }}
                            >
                              <Languages
                                style={{
                                  width: `${Math.round(15 * unit)}px`,
                                  height: `${Math.round(15 * unit)}px`,
                                  color: theme.accentColor,
                                }}
                              />
                              <span>
                                {allGameLanguages.find((l) => l.code === previewGameLang)?.name ??
                                  previewGameLang.toUpperCase()}
                              </span>
                              <ChevronDown
                                className={`transition-transform ${menuLangOpen ? 'rotate-180' : ''}`}
                                style={{
                                  width: `${Math.round(14 * unit)}px`,
                                  height: `${Math.round(14 * unit)}px`,
                                }}
                              />
                            </button>

                            {menuLangOpen && (
                              <div
                                ref={menuLangListboxRef}
                                role="listbox"
                                aria-label={t('preview.languageLabel')}
                                onKeyDown={(e) =>
                                  handleLangListboxKeyDown(e, menuLangListboxRef.current)
                                }
                                className="absolute end-0 mt-1.5 min-w-full overflow-hidden rounded-lg border shadow-xl"
                                style={{
                                  backgroundColor: '#0B0F1A',
                                  borderColor: theme.borderColor,
                                }}
                              >
                                {allGameLanguages.map((langItem) => {
                                  const active = previewGameLang === langItem.code;
                                  return (
                                    <button
                                      key={langItem.code}
                                      type="button"
                                      role="option"
                                      aria-selected={active}
                                      onClick={() => {
                                        setPreviewGameLang(langItem.code);
                                        setMenuLangOpen(false);
                                        menuLangTriggerRef.current?.focus();
                                      }}
                                      className="flex w-full items-center justify-between gap-3 text-start font-medium transition-colors whitespace-nowrap hover:bg-white/10 focus:bg-white/15 focus:outline-none"
                                      style={{
                                        padding: `${Math.round(7 * unit)}px ${Math.round(12 * unit)}px`,
                                        fontSize: `${Math.max(12, Math.round(14 * unit))}px`,
                                        backgroundColor: active ? theme.accentColor : 'transparent',
                                        color: active ? '#070A14' : theme.textColor,
                                      }}
                                    >
                                      <span dir={getLanguageDirection(langItem.code)}>{langItem.name}</span>
                                      <span dir="ltr" className="text-[0.8em] opacity-75 bidi-isolate">
                                        {langItem.code.toUpperCase()}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                        </div>
                      </div>
                    )}

                    {menuSubScreen === 'menu' && (
                      <div
                        dir={getLanguageDirection(previewGameLang)}
                        className="relative z-10 flex h-full flex-col items-center justify-center text-center"
                        style={{padding: `0 ${Math.round(resSpec.width * 0.06)}px`}}
                      >
                        {resolvedMenu.gameTitle.trim() && (
                          <h3
                            className="max-w-[85%] font-bold tracking-tight"
                            style={{
                              color: theme.textColor,
                              textWrap: 'balance',
                              fontSize: `${metrics.menuTitlePx}px`,
                              lineHeight: 1.15,
                            }}
                          >
                            {resolvedMenu.gameTitle}
                          </h3>
                        )}

                        {resolvedMenu.gameSubtitle.trim() && (
                          <p
                            className="max-w-[78%] leading-relaxed opacity-85"
                            style={{
                              color: theme.textColor,
                              fontSize: `${metrics.menuSubtitlePx}px`,
                              marginTop: `${Math.round(14 * unit)}px`,
                            }}
                          >
                            {resolvedMenu.gameSubtitle}
                          </p>
                        )}

                        <div
                          className="flex w-full flex-col"
                          style={{
                            marginTop: `${Math.round(32 * unit)}px`,
                            alignItems: getMenuButtonGroupAlignItems(mainMenu.buttonAlign),
                          }}
                        >
                          <div
                            className="flex flex-col items-stretch"
                            style={{
                              gap: `${Math.round(12 * unit)}px`,
                              minWidth: `${Math.round(240 * unit)}px`,
                              maxWidth: `${Math.round(400 * unit)}px`,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (menuClickHintTimerRef.current !== null) {
                                  window.clearTimeout(menuClickHintTimerRef.current);
                                }
                                setMenuClickHint(t('preview.menuStartHint'));
                                menuClickHintTimerRef.current = window.setTimeout(() => {
                                  menuClickHintTimerRef.current = null;
                                  setMenuClickHint(null);
                                }, 2600);
                              }}
                              className="tb-menu-btn flex items-center justify-center whitespace-nowrap font-semibold active:scale-95"
                              style={{
                                ...getMenuButtonStyle({
                                  mainMenu,
                                  theme,
                                  unit,
                                  isPrimary: true,
                                }),
                                padding: `${metrics.menuBtnPadY}px ${metrics.menuBtnPadX}px`,
                                fontSize: `${metrics.menuBtnFontPx}px`,
                              }}
                            >
                              {resolvedMenu.startButtonText.trim() || t('preview.defaultStartBtn')}
                            </button>

                            {mainMenu.showSettingsButton && (
                              <button
                                type="button"
                                onClick={() => setMenuSubScreen('settings')}
                                className="tb-menu-btn flex items-center justify-center whitespace-nowrap font-medium active:scale-95"
                                style={{
                                  ...getMenuButtonStyle({
                                    mainMenu,
                                    theme,
                                    unit,
                                    isPrimary: false,
                                  }),
                                  padding: `${metrics.menuBtnPadY}px ${Math.round(22 * unit)}px`,
                                  fontSize: `${Math.round(metrics.menuBtnFontPx * 0.9)}px`,
                                }}
                              >
                                {resolvedMenu.settingsButtonText.trim() || t('preview.settingsTitle')}
                              </button>
                            )}

                            {mainMenu.showCreditsButton && (
                              <button
                                type="button"
                                onClick={() => setMenuSubScreen('credits')}
                                className="tb-menu-btn flex items-center justify-center whitespace-nowrap font-medium active:scale-95"
                                style={{
                                  ...getMenuButtonStyle({
                                    mainMenu,
                                    theme,
                                    unit,
                                    isPrimary: false,
                                  }),
                                  padding: `${metrics.menuBtnPadY}px ${Math.round(22 * unit)}px`,
                                  fontSize: `${Math.round(metrics.menuBtnFontPx * 0.9)}px`,
                                }}
                              >
                                {resolvedMenu.creditsButtonText.trim() || t('preview.creditsTitleFallback')}
                              </button>
                            )}
                          </div>
                        </div>

                        {menuClickHint && (
                          <div
                            role="status"
                            className="rounded-lg bg-black/70 text-slate-200"
                            style={{
                              marginTop: `${Math.round(16 * unit)}px`,
                              padding: `${Math.round(6 * unit)}px ${Math.round(14 * unit)}px`,
                              fontSize: `${Math.round(14 * unit)}px`,
                            }}
                          >
                            {menuClickHint}
                          </div>
                        )}
                      </div>
                    )}

                    {menuSubScreen === 'settings' && (
                      <div
                        className="relative z-10 flex h-full items-center justify-center"
                        style={{padding: `${Math.round(28 * unit)}px`}}
                      >
                        <div
                          dir={getLanguageDirection(previewGameLang)}
                          className="w-full text-start"
                          style={{
                            ...getDialogueBoxCss({
                              borderStyle: theme.dialogueBorderStyle,
                              borderColor: theme.borderColor,
                              backgroundColor: dialogueBackground,
                              unit,
                              variant: 'card',
                            }),
                            maxWidth: `${Math.round(560 * unit)}px`,
                            color: theme.textColor,
                            padding: `${Math.round(28 * unit)}px`,
                          }}
                        >
                          <h3
                            className="font-bold"
                            style={{
                              color: theme.accentColor,
                              fontSize: `${Math.round(28 * unit)}px`,
                            }}
                          >
                            {resolvedMenu.settingsButtonText.trim() || t('preview.settingsTitle')}
                          </h3>

                          <div
                            className="space-y-4"
                            style={{marginTop: `${Math.round(20 * unit)}px`}}
                          >
                            <div>
                              <div
                                className="flex items-center justify-between font-medium"
                                style={{fontSize: `${Math.round(16 * unit)}px`}}
                              >
                                <span>{t('preview.volumeLabel')}</span>
                                <span className="tabular-nums">
                                  {isMuted ? t('preview.mutedLabel') : `${volumePct}%`}
                                </span>
                              </div>
                              <div
                                className="flex items-center gap-3"
                                style={{marginTop: `${Math.round(8 * unit)}px`}}
                              >
                                <button
                                  type="button"
                                  onClick={toggleMute}
                                  className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                                  style={{
                                    borderColor: theme.borderColor,
                                    color: theme.textColor,
                                  }}
                                >
                                  {isMuted ? (
                                    <VolumeX className="h-4 w-4" />
                                  ) : (
                                    <Volume2 className="h-4 w-4" />
                                  )}
                                </button>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  step={1}
                                  aria-label={t('preview.volumeLabel')}
                                  value={isMuted ? 0 : volumePct}
                                  onChange={(e) => setVolumeState(Number(e.target.value))}
                                  className="touch-none h-2 flex-1 cursor-pointer"
                                  style={{accentColor: theme.accentColor}}
                                />
                              </div>
                            </div>

                            {allGameLanguages.length > 1 && (
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span style={{fontSize: `${Math.round(16 * unit)}px`}}>
                                  {t('preview.languageLabel')}
                                </span>
                                {project.languageSwitcherLayout === 'buttons' ? (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {allGameLanguages.map((langItem) => {
                                      const active = previewGameLang === langItem.code;
                                      return (
                                        <button
                                          key={langItem.code}
                                          type="button"
                                          onClick={() => setPreviewGameLang(langItem.code)}
                                          className="rounded-lg border font-semibold transition-colors"
                                          style={{
                                            borderColor: active
                                              ? theme.accentColor
                                              : `${theme.borderColor}88`,
                                            backgroundColor: active
                                              ? theme.accentColor
                                              : 'rgba(0,0,0,0.35)',
                                            color: active ? '#070A14' : theme.textColor,
                                            padding: `${Math.round(5 * unit)}px ${Math.round(10 * unit)}px`,
                                            fontSize: `${Math.round(14 * unit)}px`,
                                          }}
                                        >
                                          {langItem.name}
                                        </button>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <div ref={settingsLangContainerRef} className="relative">
                                    <button
                                      ref={settingsLangTriggerRef}
                                      type="button"
                                      aria-haspopup="listbox"
                                      aria-expanded={settingsLangOpen}
                                      onClick={() => setSettingsLangOpen((open) => !open)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                                          e.preventDefault();
                                          setSettingsLangOpen(true);
                                          requestAnimationFrame(() => {
                                            settingsLangListboxRef.current
                                              ?.querySelector<HTMLButtonElement>('[role="option"]')
                                              ?.focus();
                                          });
                                        }
                                      }}
                                      className="inline-flex items-center gap-2 rounded-lg border bg-black/50 font-semibold"
                                      style={{
                                        borderColor: settingsLangOpen
                                          ? theme.accentColor
                                          : theme.borderColor,
                                        color: theme.textColor,
                                        padding: `${Math.round(6 * unit)}px ${Math.round(12 * unit)}px`,
                                        fontSize: `${Math.round(14 * unit)}px`,
                                      }}
                                    >
                                      <span>
                                        {allGameLanguages.find((l) => l.code === previewGameLang)
                                          ?.name ?? previewGameLang.toUpperCase()}
                                      </span>
                                      <ChevronDown
                                        className={`transition-transform ${settingsLangOpen ? 'rotate-180' : ''}`}
                                        style={{
                                          width: `${Math.round(14 * unit)}px`,
                                          height: `${Math.round(14 * unit)}px`,
                                        }}
                                      />
                                    </button>
                                    {settingsLangOpen && (
                                      <div
                                        ref={settingsLangListboxRef}
                                        role="listbox"
                                        onKeyDown={(e) =>
                                          handleLangListboxKeyDown(
                                            e,
                                            settingsLangListboxRef.current,
                                          )
                                        }
                                        className="absolute end-0 z-30 mt-1.5 min-w-full overflow-hidden rounded-lg border shadow-xl"
                                        style={{
                                          backgroundColor: '#0B0F1A',
                                          borderColor: theme.borderColor,
                                        }}
                                      >
                                        {allGameLanguages.map((langItem) => {
                                          const active = previewGameLang === langItem.code;
                                          return (
                                            <button
                                              key={langItem.code}
                                              type="button"
                                              role="option"
                                              aria-selected={active}
                                              onClick={() => {
                                                setPreviewGameLang(langItem.code);
                                                setSettingsLangOpen(false);
                                                settingsLangTriggerRef.current?.focus();
                                              }}
                                              className="flex w-full items-center justify-between gap-3 text-start font-medium transition-colors whitespace-nowrap hover:bg-white/10 focus:bg-white/15 focus:outline-none"
                                              style={{
                                                padding: `${Math.round(7 * unit)}px ${Math.round(12 * unit)}px`,
                                                fontSize: `${Math.round(14 * unit)}px`,
                                                backgroundColor: active
                                                  ? theme.accentColor
                                                  : 'transparent',
                                                color: active ? '#070A14' : theme.textColor,
                                              }}
                                            >
                                              <span dir={getLanguageDirection(langItem.code)}>{langItem.name}</span>
                                              <span dir="ltr" className="text-[0.8em] opacity-75 bidi-isolate">
                                                {langItem.code.toUpperCase()}
                                              </span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                              <button
                                type="button"
                                onClick={toggleFullscreen}
                                className="rounded-lg border px-3 py-1.5 font-medium"
                                style={{
                                  borderColor: theme.borderColor,
                                  color: theme.textColor,
                                  fontSize: `${Math.round(14 * unit)}px`,
                                }}
                              >
                                {isFullscreen
                                  ? t('resolution.exitFullscreen')
                                  : t('preview.fullscreenLabel')}
                              </button>

                              <button
                                type="button"
                                onClick={() => setMenuSubScreen('menu')}
                                className="inline-flex items-center gap-1.5 rounded-lg font-semibold text-[#070A14]"
                                style={{
                                  backgroundColor: theme.accentColor,
                                  padding: `${Math.round(8 * unit)}px ${Math.round(18 * unit)}px`,
                                  fontSize: `${Math.round(15 * unit)}px`,
                                }}
                              >
                                <ArrowLeft className={`h-4 w-4 shrink-0 ${getLanguageDirection(previewGameLang) === 'rtl' ? 'rotate-180' : ''}`} />
                                <span>{t('preview.backToMenu')}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {menuSubScreen === 'credits' && (
                      <div
                        className="relative z-10 flex h-full items-center justify-center"
                        style={{padding: `${Math.round(28 * unit)}px`}}
                      >
                        <div
                          dir={getLanguageDirection(previewGameLang)}
                          className="w-full text-start"
                          style={{
                            ...getDialogueBoxCss({
                              borderStyle: theme.dialogueBorderStyle,
                              borderColor: theme.borderColor,
                              backgroundColor: dialogueBackground,
                              unit,
                              variant: 'card',
                            }),
                            maxWidth: `${Math.round(600 * unit)}px`,
                            color: theme.textColor,
                            padding: `${Math.round(28 * unit)}px`,
                          }}
                        >
                          <h3
                            className="font-bold"
                            style={{
                              color: theme.accentColor,
                              fontSize: `${Math.round(28 * unit)}px`,
                            }}
                          >
                            {resolvedMenu.creditsTitle.trim() ||
                              resolvedMenu.creditsButtonText.trim() ||
                              t('preview.creditsTitleFallback')}
                          </h3>

                          <div
                            className="space-y-2.5"
                            style={{
                              marginTop: `${Math.round(16 * unit)}px`,
                              fontSize: `${Math.round(16 * unit)}px`,
                            }}
                          >
                            {[
                              {
                                label: resolvedMenu.creditsAuthorLabel,
                                value: resolvedMenu.creditsAuthorText,
                              },
                              {
                                label: resolvedMenu.creditsMediaLabel,
                                value: resolvedMenu.creditsMediaText,
                              },
                              {
                                label: resolvedMenu.creditsThanksLabel,
                                value: resolvedMenu.creditsThanksText,
                              },
                            ]
                              .filter((row) => row.value.trim().length > 0)
                              .map((row, idx) => (
                                <div key={`${row.label}-${idx}`} className="flex flex-wrap gap-2">
                                  {row.label.trim() && (
                                    <span
                                      className="font-semibold"
                                      style={{color: theme.accentColor}}
                                    >
                                      {row.label}:
                                    </span>
                                  )}
                                  <span className="opacity-90">{row.value}</span>
                                </div>
                              ))}

                            {resolvedMenu.creditsExtraText.trim() && (
                              <p className="whitespace-pre-line border-t border-white/15 pt-2.5 opacity-85">
                                {resolvedMenu.creditsExtraText}
                              </p>
                            )}

                            {!resolvedMenu.creditsAuthorText.trim() &&
                              !resolvedMenu.creditsMediaText.trim() &&
                              !resolvedMenu.creditsThanksText.trim() &&
                              !resolvedMenu.creditsExtraText.trim() && (
                                <p className="opacity-70">{t('preview.noCreditsEntered')}</p>
                              )}
                          </div>

                          <div
                            className="flex justify-end"
                            style={{marginTop: `${Math.round(20 * unit)}px`}}
                          >
                            <button
                              type="button"
                              onClick={() => setMenuSubScreen('menu')}
                              className="inline-flex items-center gap-1.5 rounded-lg font-semibold text-[#070A14]"
                              style={{
                                backgroundColor: theme.accentColor,
                                padding: `${Math.round(8 * unit)}px ${Math.round(18 * unit)}px`,
                                fontSize: `${Math.round(15 * unit)}px`,
                              }}
                            >
                              <ArrowLeft className={`h-4 w-4 shrink-0 ${getLanguageDirection(previewGameLang) === 'rtl' ? 'rotate-180' : ''}`} />
                              <span>{t('preview.backToMenu')}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <GenreStageBackdrop genreId={theme.genreId} accentColor={theme.accentColor} />

                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-[34%] flex justify-center opacity-25"
                    >
                      <svg
                        width={Math.round(180 * unit)}
                        height={Math.round(225 * unit)}
                        viewBox="0 0 120 150"
                        fill="none"
                      >
                        <circle cx="60" cy="40" r="22" fill={theme.textColor} />
                        <path
                          d="M22 145C22 108 38 82 60 82C82 82 98 108 98 145H22Z"
                          fill={theme.textColor}
                        />
                      </svg>
                    </div>

                    <div
                      className="absolute z-10"
                      style={{
                        left: `${metrics.dialogueMarginX}px`,
                        right: `${metrics.dialogueMarginX}px`,
                        bottom: `${metrics.dialogueMarginBottom}px`,
                      }}
                    >
                      <div
                        dir={getLanguageDirection(lang)}
                        onClick={() => {
                          unlockTypewriterAudio();
                          setThemeAudioArmed(true);
                          if (isThemeTyping) {
                            completeThemeTyping();
                          } else {
                            setThemeReplayCount((c) => c + 1);
                          }
                        }}
                        className="cursor-pointer"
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
                        <div className="mb-2 flex items-center justify-end gap-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                unlockTypewriterAudio();
                                setThemeAudioArmed(true);
                                setThemeReplayCount((c) => c + 1);
                              }}
                              className="inline-flex items-center gap-1.5 opacity-75 hover:opacity-100"
                              style={{color: theme.textColor, fontSize: `${Math.round(14 * unit)}px`}}
                            >
                              <Play className="h-3.5 w-3.5" />
                              <span>{t('preview.replayTypewriter')}</span>
                            </button>
                          </div>
                        </div>
                        <p
                          className="leading-relaxed"
                          style={{fontSize: `${metrics.dialogueFontPx}px`, minHeight: '2.6em'}}
                        >
                          {themeTypedText}
                          {isThemeTyping && (
                            <span
                              aria-hidden="true"
                              className="ms-0.5 inline-block animate-pulse font-bold"
                              style={{color: theme.accentColor}}
                            >
                              ▍
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </ScaledStageFrame>
          )}
        </div>
      </div>

      {/* Quick Before/After Compare Bar when active visual effect exists on stage */}
      {activeTabHasVisualEffect && compareState && onChangeCompareState && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2">
          <span className="text-[11px] font-medium text-[var(--ui-accent-fg)]">
            {t('dither.activeBadge')}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={compareState.holdOriginal}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore if pointer capture is unavailable
                }
                onChangeCompareState({holdOriginal: true});
              }}
              onPointerUp={() => onChangeCompareState({holdOriginal: false})}
              onPointerCancel={() => onChangeCompareState({holdOriginal: false})}
              onLostPointerCapture={() => {
                if (compareState.holdOriginal) {
                  onChangeCompareState({holdOriginal: false});
                }
              }}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                  e.preventDefault();
                  onChangeCompareState({holdOriginal: true});
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  onChangeCompareState({holdOriginal: false});
                }
              }}
              onBlur={() => {
                if (compareState.holdOriginal) {
                  onChangeCompareState({holdOriginal: false});
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap select-none touch-none ${
                compareState.holdOriginal
                  ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                  : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>
                {compareState.holdOriginal
                  ? t('dither.showingOriginal')
                  : t('dither.holdBeforeAfter')}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={compareState.splitEnabled}
              onClick={() => onChangeCompareState({splitEnabled: !compareState.splitEnabled})}
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                compareState.splitEnabled
                  ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                  : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>{t('dither.splitCompare')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Explicit Audio Test Bar inside Preview Panel */}
      <div className="mt-3.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
        {activeMusicUrl && (
          <audio
            ref={audioRef}
            src={activeMusicUrl}
            preload="metadata"
            loop
            onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration)}
            onTimeUpdate={(e) => setAudioTime(e.currentTarget.currentTime)}
            onEnded={() => setIsPlaying(false)}
            onError={() => {
              setIsPlaying(false);
              setAudioError(t('preview.audioError'));
            }}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              disabled={!activeMusicUrl}
              onClick={togglePlay}
              aria-label={isPlaying ? t('preview.pauseMusicAria') : t('preview.playMusicAria')}
              className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] ${
                activeMusicUrl
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)] hover:bg-[var(--ui-accent-hover)]'
                  : 'cursor-not-allowed border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-subtle)]'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>{t('preview.pauseMusic')}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>{t('preview.playMusic')}</span>
                </>
              )}
            </button>

            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-[var(--ui-text)]">
                {activeMusicMeta
                  ? activeMusicMeta.fileName
                  : previewMode === 'scene'
                    ? resolvedAudio.sourceLabel
                    : t('preview.noMenuMusic')}
              </div>
              <div className="text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                {activeMusicUrl
                  ? `${formatAudioSec(audioTime)} / ${formatAudioSec(audioDuration)} · ${resolvedAudio.sourceLabel || t('preview.loopActive')}`
                  : previewMode === 'scene'
                    ? t('preview.sceneAudioHint')
                    : t('preview.menuAudioHint')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              aria-label={t('preview.volumeLabel')}
              value={isMuted ? 0 : volumePct}
              onChange={(e) => setVolumeState(Number(e.target.value))}
              className="touch-none hidden h-1.5 w-20 cursor-pointer accent-[var(--ui-accent)] sm:block"
            />
            <span className="font-studio-mono hidden text-[11px] text-[var(--ui-text-muted)] tabular-nums sm:inline">
              {isMuted ? '0%' : `${volumePct}%`}
            </span>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? t('preview.unmuteAria') : t('preview.muteAria')}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {audioError && <p className="mt-2 text-xs text-[var(--ui-danger-text)]">{audioError}</p>}
      </div>
    </aside>
  );
}
