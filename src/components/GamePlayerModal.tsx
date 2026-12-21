import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useFullscreen} from '../hooks/useFullscreen';
import {useProcessedVisual} from '../hooks/useProcessedVisual';
import {useTypewriter} from '../hooks/useTypewriter';
import {useI18n} from '../i18n/I18nContext';
import {
  AssetMeta,
  PlayerAudioSettings,
  TaleboundProject,
} from '../types/project';
import {getGameFontStack} from '../utils/dialogueBoxStyle';
import {hexToRgba} from '../utils/formatters';
import {
  getAllGameLanguages,
  resolveMainMenuTexts,
  resolveSceneText,
} from '../utils/gameLanguages';
import {
  clampDevIntroDurationSec,
  ENGINE_INTRO_DURATION_MS,
  ENGINE_INTRO_FADE_START_MS,
} from '../utils/introSequence';
import {
  isArrowNavigationBlockedTarget,
  isInteractiveKeyboardTarget,
} from '../utils/playerInput';
import {getResolutionSpec, getStageTypographyMetrics} from '../utils/resolution';
import {resolveSceneTypewriter, unlockTypewriterAudio} from '../utils/typewriterAudio';
import {
  resolveNextSceneAudio,
  resolveNextSceneIndex,
} from '../utils/virtualFs';
import {ScaledStageFrame} from './ScaledStageFrame';
import {PlayerIntroScreens} from './player/PlayerIntroScreens';
import {PlayerMainMenu} from './player/PlayerMainMenu';
import {PlayerOverlayModals} from './player/PlayerOverlayModals';
import {PlayerSceneView} from './player/PlayerSceneView';
import {PlayerScreen, PlayerTopBar} from './player/PlayerTopBar';

interface GamePlayerModalProps {
  isOpen: boolean;
  project: TaleboundProject;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  onEnsureAssetUrls?: (assetIds: string[]) => void;
  onUpdateAudioSettings?: (patch: Partial<PlayerAudioSettings>) => void;
  onClose: () => void;
}

export function resolveEffectiveAudioForScene(
  project: TaleboundProject,
  sceneIndex: number,
): string | null {
  if (sceneIndex < 0 || sceneIndex >= project.scenes.length) {
    return project.mainMenu.musicAssetId;
  }

  const current = project.scenes[sceneIndex];
  if (current.musicMode === 'mute') return null;
  if (current.musicMode === 'custom') return current.musicAssetId;

  for (let i = sceneIndex - 1; i >= 0; i -= 1) {
    const prev = project.scenes[i];
    if (prev.musicMode === 'mute') return null;
    if (prev.musicMode === 'custom' && prev.musicAssetId) return prev.musicAssetId;
  }

  return project.mainMenu.musicAssetId;
}

export function GamePlayerModal({
  isOpen,
  project,
  assetMetas,
  assetUrls,
  onEnsureAssetUrls,
  onUpdateAudioSettings,
  onClose,
}: GamePlayerModalProps) {
  const {t} = useI18n();
  const [screen, setScreen] = useState<PlayerScreen>('engine-intro');
  const [introFadingOut, setIntroFadingOut] = useState(false);
  const [engineLogoError, setEngineLogoError] = useState(false);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [sceneHistory, setSceneHistory] = useState<
    {sceneIndex: number; audioAssetId: string | null}[]
  >([]);
  const [activeSceneAudioId, setActiveSceneAudioId] = useState<string | null>(
    project.mainMenu.musicAssetId,
  );
  const [sceneRunId, setSceneRunId] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);

  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const {isFullscreen, toggleFullscreen, exitFullscreen} = useFullscreen(playerContainerRef);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackAssetIdRef = useRef<string | null>(null);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(project.audioSettings?.muted ?? false);
  const [volumePct, setVolumePct] = useState<number>(project.audioSettings?.volume ?? 80);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioHint, setAudioHint] = useState<string | null>(null);

  const {theme, mainMenu, scenes} = project;
  const mainMenuMusicAssetIdRef = useRef<string | null>(mainMenu.musicAssetId);
  mainMenuMusicAssetIdRef.current = mainMenu.musicAssetId;
  const devIntroMeta = mainMenu.introAssetId
    ? assetMetas.find((m) => m.assetId === mainMenu.introAssetId)
    : undefined;
  const devIntroUrl = mainMenu.introAssetId ? assetUrls[mainMenu.introAssetId] : undefined;
  const devIntroDurationMs = Math.round(clampDevIntroDurationSec(mainMenu.introDurationSec) * 1000);
  const activeScene = screen === 'playing' ? scenes[sceneIndex] ?? null : null;

  useEffect(() => {
    if (!isOpen || !onEnsureAssetUrls) return;
    const ids: Array<string | null | undefined> = [
      mainMenu.backgroundAssetId,
      mainMenu.introAssetId,
      mainMenu.musicAssetId,
    ];
    if (activeScene) {
      ids.push(activeScene.backgroundAssetId, activeSceneAudioId);
      for (const ch of activeScene.characters) {
        ids.push(ch.assetId);
      }
      // Lookahead for likely next scenes so choices/next feel instant
      const nextIds = new Set<string>();
      if (activeScene.nextSceneId) nextIds.add(activeScene.nextSceneId);
      for (const ch of activeScene.choices ?? []) {
        if (ch.targetSceneId) nextIds.add(ch.targetSceneId);
      }
      for (const nextId of nextIds) {
        const target = scenes.find((s) => s.id === nextId);
        if (target) {
          ids.push(target.backgroundAssetId, target.musicAssetId);
          for (const char of target.characters) {
            ids.push(char.assetId);
          }
        }
      }
    } else if (scenes[0]) {
      ids.push(scenes[0].backgroundAssetId, scenes[0].musicAssetId);
      for (const ch of scenes[0].characters) {
        ids.push(ch.assetId);
      }
    }
    onEnsureAssetUrls(ids.filter((id): id is string => Boolean(id)));
  }, [isOpen, onEnsureAssetUrls, mainMenu, activeScene, activeSceneAudioId, scenes]);

  const allGameLanguages = useMemo(
    () => getAllGameLanguages(project.gameLanguage, project.additionalLanguages),
    [project.gameLanguage, project.additionalLanguages],
  );
  const [activePlayerLang, setActivePlayerLang] = useState<string>(project.gameLanguage);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  useEffect(() => {
    setLangMenuOpen(false);
  }, [screen, isOpen, project.languageSwitcherLayout]);

  useEffect(() => {
    if (!allGameLanguages.some((lang) => lang.code === activePlayerLang)) {
      setActivePlayerLang(project.gameLanguage);
    }
  }, [allGameLanguages, activePlayerLang, project.gameLanguage]);

  useEffect(() => {
    setIsMuted(project.audioSettings?.muted ?? false);
    setVolumePct(project.audioSettings?.volume ?? 80);
  }, [project.audioSettings?.muted, project.audioSettings?.volume]);

  const resSpec = getResolutionSpec(project.resolution);
  const metrics = getStageTypographyMetrics(resSpec);
  const unit = metrics.unit;

  const desiredAudioAssetId = useMemo(() => {
    if (!isOpen) return null;
    if (screen === 'menu' || screen === 'settings' || screen === 'credits') {
      return mainMenu.musicAssetId;
    }
    if (screen === 'playing') return activeSceneAudioId;
    return null;
  }, [isOpen, screen, mainMenu.musicAssetId, activeSceneAudioId]);

  const desiredAudioUrl = desiredAudioAssetId ? assetUrls[desiredAudioAssetId] : undefined;

  // Reset player state when modal opens/closes: always start with mandatory engine intro
  useEffect(() => {
    if (!isOpen) {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
      currentTrackAssetIdRef.current = null;
      setIsAudioPlaying(false);
      setAudioUnlocked(false);
      setAudioHint(null);
      setIntroFadingOut(false);
      setEngineLogoError(false);
      setScreen('engine-intro');
      setSceneIndex(0);
      setSceneHistory([]);
      setActiveSceneAudioId(mainMenuMusicAssetIdRef.current);
      exitFullscreen();
      return;
    }
    setIntroFadingOut(false);
    setEngineLogoError(false);
    setScreen('engine-intro');
    setSceneIndex(0);
    setSceneHistory([]);
    setActiveSceneAudioId(mainMenuMusicAssetIdRef.current);
    setSceneRunId((r) => r + 1);
  }, [isOpen, exitFullscreen]);

  // Sequence 1 & 2: Mandatory TaleBound Engine Intro (<= 3.5s) -> Optional Developer Photo/GIF Intro -> Main Menu
  useEffect(() => {
    if (!isOpen) return;

    if (screen === 'engine-intro') {
      setIntroFadingOut(false);
      const fadeStartMs = Math.min(ENGINE_INTRO_FADE_START_MS, ENGINE_INTRO_DURATION_MS - 400);
      const fadeTimer = window.setTimeout(() => {
        setIntroFadingOut(true);
      }, fadeStartMs);
      const doneTimer = window.setTimeout(() => {
        setIntroFadingOut(false);
        setScreen(devIntroUrl ? 'dev-intro' : 'menu');
      }, ENGINE_INTRO_DURATION_MS);

      return () => {
        window.clearTimeout(fadeTimer);
        window.clearTimeout(doneTimer);
      };
    }

    if (screen === 'dev-intro') {
      if (!devIntroUrl) {
        setScreen('menu');
        return;
      }
      setIntroFadingOut(false);
      const fadeLeadMs = Math.min(450, Math.round(devIntroDurationMs * 0.25));
      const fadeTimer = window.setTimeout(() => {
        setIntroFadingOut(true);
      }, Math.max(0, devIntroDurationMs - fadeLeadMs));
      const doneTimer = window.setTimeout(() => {
        setIntroFadingOut(false);
        setScreen('menu');
      }, devIntroDurationMs);

      return () => {
        window.clearTimeout(fadeTimer);
        window.clearTimeout(doneTimer);
      };
    }
  }, [isOpen, screen, devIntroUrl, devIntroDurationMs]);

  // Manage seamless audio transitions across menu and scenes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isOpen) return;

    audio.muted = isMuted;
    audio.volume = Math.max(0, Math.min(1, volumePct / 100));

    if (!desiredAudioAssetId || !desiredAudioUrl) {
      audio.pause();
      currentTrackAssetIdRef.current = null;
      setIsAudioPlaying(false);
      return;
    }

    const trackChanged = currentTrackAssetIdRef.current !== desiredAudioAssetId;
    if (trackChanged) {
      currentTrackAssetIdRef.current = desiredAudioAssetId;
      audio.src = desiredAudioUrl;
      audio.currentTime = 0;
    }

    if (audioUnlocked && !isMuted && volumePct > 0) {
      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
          setAudioHint(null);
        })
        .catch(() => {
          setIsAudioPlaying(false);
          setAudioHint(t('player.audioBlockedHint'));
        });
    }
  }, [desiredAudioAssetId, desiredAudioUrl, audioUnlocked, isMuted, volumePct, isOpen, t]);

  // Run character A->B animation loop whenever a scene enters
  const maxDurationMs =
    activeScene && activeScene.characters.length > 0
      ? Math.max(...activeScene.characters.map((c) => c.durationMs))
      : 0;

  const maxBeforeDialogueMs =
    activeScene && activeScene.characters.some((c) => c.timingMode === 'before-dialogue')
      ? Math.max(
          ...activeScene.characters
            .filter((c) => c.timingMode === 'before-dialogue')
            .map((c) => c.durationMs),
        )
      : 0;

  useEffect(() => {
    if (!isOpen || screen !== 'playing' || !activeScene) {
      setElapsedMs(0);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    setElapsedMs(0);

    const step = (now: number) => {
      const nextElapsed = now - startTime;
      setElapsedMs(nextElapsed);
      if (nextElapsed < maxDurationMs + 100) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, screen, sceneIndex, sceneRunId, activeScene, maxDurationMs]);

  const unlockAndPlayAudioIfAvailable = useCallback(
    (targetAssetId: string | null) => {
      setAudioUnlocked(true);
      const audio = audioRef.current;
      if (!audio || !targetAssetId) return;
      const url = assetUrls[targetAssetId];
      if (!url) return;

      if (currentTrackAssetIdRef.current !== targetAssetId) {
        currentTrackAssetIdRef.current = targetAssetId;
        audio.src = url;
        audio.currentTime = 0;
      }
      audio.muted = isMuted;
      audio.volume = Math.max(0, Math.min(1, volumePct / 100));
      if (!isMuted && volumePct > 0) {
        audio
          .play()
          .then(() => {
            setIsAudioPlaying(true);
            setAudioHint(null);
          })
          .catch(() => {
            setIsAudioPlaying(false);
            setAudioHint(t('player.audioBlockedHint'));
          });
      }
    },
    [assetUrls, isMuted, volumePct, t],
  );

  const showDialogueBox = screen !== 'playing' || elapsedMs >= maxBeforeDialogueMs;
  const effectiveTypewriter = resolveSceneTypewriter(theme, activeScene);
  const resolvedText = useMemo(
    () => resolveSceneText(activeScene, activePlayerLang, project.gameLanguage),
    [activeScene, activePlayerLang, project.gameLanguage],
  );
  const fullSceneDialogue = resolvedText.dialogueText.trim() || '...';
  const resolvedSpeaker = resolvedText.speakerName.trim();

  const {
    visibleText: typedDialogue,
    isTyping,
    completeNow,
  } = useTypewriter({
    text: fullSceneDialogue,
    enabled: isOpen && screen === 'playing' && Boolean(activeScene),
    active: showDialogueBox,
    speedMs: effectiveTypewriter.speedMs,
    soundId: effectiveTypewriter.sound,
    muted: isMuted,
    volume: volumePct / 100,
    runKey: `${sceneIndex}-${sceneRunId}-${activePlayerLang}`,
  });

  const activeChoices = useMemo(
    () =>
      (activeScene?.choices ?? []).filter(
        (c) => c.label.trim().length > 0 || Boolean(c.targetSceneId),
      ),
    [activeScene],
  );
  const hasChoices = activeChoices.length > 0;
  const linearNextResult = useMemo(
    () => resolveNextSceneIndex(scenes, sceneIndex),
    [scenes, sceneIndex],
  );

  const handleStartGame = useCallback(() => {
    unlockTypewriterAudio();
    if (scenes.length === 0) {
      setAudioHint(t('player.noScenesWarning'));
      return;
    }
    const firstSceneAudio = resolveNextSceneAudio(mainMenu.musicAssetId, scenes[0]);
    setActiveSceneAudioId(firstSceneAudio);
    unlockAndPlayAudioIfAvailable(firstSceneAudio);
    setSceneHistory([]);
    setSceneIndex(0);
    setSceneRunId((r) => r + 1);
    setScreen('playing');
  }, [scenes, mainMenu.musicAssetId, unlockAndPlayAudioIfAvailable, t]);

  const handleNextScene = useCallback(
    (targetSceneId?: string | null, isChoice = false) => {
      const nextIdx = resolveNextSceneIndex(scenes, sceneIndex, targetSceneId, {isChoice});
      if (nextIdx === 'ended') {
        setScreen('ended');
      } else {
        const nextAudio = resolveNextSceneAudio(activeSceneAudioId, scenes[nextIdx]);
        setSceneHistory((prev) => [
          ...prev,
          {sceneIndex, audioAssetId: activeSceneAudioId},
        ]);
        setActiveSceneAudioId(nextAudio);
        setSceneIndex(nextIdx);
        setSceneRunId((r) => r + 1);
      }
    },
    [sceneIndex, scenes, activeSceneAudioId],
  );

  const handleAdvanceOrComplete = useCallback(() => {
    unlockTypewriterAudio();
    if (!showDialogueBox) return;
    if (isTyping) {
      completeNow();
      return;
    }
    if (hasChoices) return;
    handleNextScene();
  }, [showDialogueBox, isTyping, completeNow, hasChoices, handleNextScene]);

  const handlePrevScene = useCallback(() => {
    unlockTypewriterAudio();
    if (sceneHistory.length > 0) {
      const prevEntry = sceneHistory[sceneHistory.length - 1];
      setSceneHistory((prev) => prev.slice(0, -1));
      setActiveSceneAudioId(prevEntry.audioAssetId);
      setSceneIndex(prevEntry.sceneIndex);
      setSceneRunId((r) => r + 1);
    } else if (sceneIndex > 0) {
      const targetIdx = sceneIndex - 1;
      setActiveSceneAudioId(resolveEffectiveAudioForScene(project, targetIdx));
      setSceneIndex(targetIdx);
      setSceneRunId((r) => r + 1);
    } else {
      setActiveSceneAudioId(mainMenu.musicAssetId);
      setScreen('menu');
    }
  }, [sceneHistory, sceneIndex, project, mainMenu.musicAssetId]);

  const handleReturnToMenu = useCallback(() => {
    setScreen('menu');
    setSceneIndex(0);
    setSceneHistory([]);
    setActiveSceneAudioId(mainMenu.musicAssetId);
  }, [mainMenu.musicAssetId]);

  const handleToggleMute = () => {
    unlockTypewriterAudio();
    const nextMuted = !isMuted;
    const nextVol = !nextMuted && volumePct === 0 ? 50 : volumePct;
    setIsMuted(nextMuted);
    if (nextVol !== volumePct) setVolumePct(nextVol);
    onUpdateAudioSettings?.({muted: nextMuted, volume: nextVol});
    setAudioUnlocked(true);
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = nextMuted;
    audio.volume = Math.max(0, Math.min(1, nextVol / 100));
    if (!nextMuted && desiredAudioUrl) {
      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
          setAudioHint(null);
        })
        .catch(() => {
          setIsAudioPlaying(false);
        });
    } else if (nextMuted) {
      audio.pause();
      setIsAudioPlaying(false);
    }
  };

  const handleChangeVolume = (rawVal: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(rawVal)));
    unlockTypewriterAudio();
    const nextMuted = clamped === 0 ? true : isMuted && clamped > 0 ? false : isMuted;
    setVolumePct(clamped);
    setIsMuted(nextMuted);
    onUpdateAudioSettings?.({volume: clamped, muted: nextMuted});
    setAudioUnlocked(true);
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = clamped / 100;
    audio.muted = nextMuted;
    if (!nextMuted && clamped > 0 && desiredAudioUrl && audio.paused) {
      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
          setAudioHint(null);
        })
        .catch(() => {
          setIsAudioPlaying(false);
        });
    } else if (nextMuted) {
      audio.pause();
      setIsAudioPlaying(false);
    }
  };

  const skipCurrentIntro = useCallback(() => {
    if (!isOpen) return;
    if (screen === 'engine-intro') {
      setIntroFadingOut(false);
      setScreen(devIntroUrl ? 'dev-intro' : 'menu');
    } else if (screen === 'dev-intro') {
      setIntroFadingOut(false);
      setScreen('menu');
    }
  }, [isOpen, screen, devIntroUrl]);

  // Keyboard navigation inside player
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (e.key === 'Escape') {
        if (screen === 'engine-intro' || screen === 'dev-intro') {
          e.preventDefault();
          skipCurrentIntro();
          return;
        }
        const doc = document as Document & {webkitFullscreenElement?: Element | null};
        if (doc.fullscreenElement || doc.webkitFullscreenElement) {
          return;
        }
        e.preventDefault();
        onClose();
        return;
      }

      if (screen === 'playing') {
        if (e.key === 'Enter' || e.key === ' ') {
          if (isInteractiveKeyboardTarget(e.target)) return;
          e.preventDefault();
          handleAdvanceOrComplete();
        } else if (e.key === 'ArrowRight') {
          if (isArrowNavigationBlockedTarget(e.target)) return;
          e.preventDefault();
          handleAdvanceOrComplete();
        } else if (e.key === 'ArrowLeft') {
          if (isArrowNavigationBlockedTarget(e.target)) return;
          e.preventDefault();
          handlePrevScene();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, screen, skipCurrentIntro, handleAdvanceOrComplete, handlePrevScene, onClose]);

  const menuBgMeta = mainMenu.backgroundAssetId
    ? assetMetas.find((m) => m.assetId === mainMenu.backgroundAssetId)
    : undefined;
  const menuBgUrl = mainMenu.backgroundAssetId
    ? assetUrls[mainMenu.backgroundAssetId]
    : undefined;

  const sceneBgMeta = activeScene?.backgroundAssetId
    ? assetMetas.find((m) => m.assetId === activeScene.backgroundAssetId)
    : undefined;
  const sceneBgUrl = activeScene?.backgroundAssetId
    ? assetUrls[activeScene.backgroundAssetId]
    : undefined;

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
    bypass: !isOpen,
  });

  const {resolvedUrl: processedSceneBgUrl, isCrispPixels: isSceneBgCrisp} = useProcessedVisual({
    assetId: activeScene?.backgroundAssetId,
    rawUrl: sceneBgUrl,
    pixelArt: sceneBgMeta?.pixelArt,
    effect: activeScene?.backgroundEffect,
    fallbackBackdrop: activeScene
      ? {
          genreId: theme.genreId,
          accentColor: theme.accentColor,
          width: Math.min(resSpec.width, 960),
          height: Math.min(resSpec.height, 960),
        }
      : undefined,
    bypass: !isOpen,
  });

  const resolvedMenu = useMemo(
    () => resolveMainMenuTexts(mainMenu, activePlayerLang, project.gameLanguage),
    [mainMenu, activePlayerLang, project.gameLanguage],
  );

  if (!isOpen) return null;

  const dialogueBackground = hexToRgba(theme.dialogueBgColor, theme.dialogueOpacity);

  const creditRows = [
    {
      label: resolvedMenu.creditsAuthorLabel.trim(),
      text: resolvedMenu.creditsAuthorText.trim(),
    },
    {
      label: resolvedMenu.creditsMediaLabel.trim(),
      text: resolvedMenu.creditsMediaText.trim(),
    },
    {
      label: resolvedMenu.creditsThanksLabel.trim(),
      text: resolvedMenu.creditsThanksText.trim(),
    },
  ].filter((row) => row.text.length > 0);
  const creditsExtra = resolvedMenu.creditsExtraText.trim();
  const hasCreditsContent = creditRows.length > 0 || creditsExtra.length > 0;

  return (
    <div
      ref={playerContainerRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('player.title')}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--ui-stage-backdrop)] text-[var(--ui-text)]"
    >
      <audio ref={audioRef} loop />

      <PlayerTopBar
        gameTitle={resolvedMenu.gameTitle.trim()}
        screen={screen}
        settingsButtonLabel={resolvedMenu.settingsButtonText.trim()}
        creditsTitleLabel={resolvedMenu.creditsTitle.trim()}
        sceneIndex={sceneIndex}
        totalScenes={scenes.length}
        resSpec={resSpec}
        allGameLanguages={allGameLanguages}
        activePlayerLang={activePlayerLang}
        onSelectLanguage={setActivePlayerLang}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onReturnToMenu={handleReturnToMenu}
        onClose={onClose}
      />

      {/* Proportionally Scaled Virtual Game Stage */}
      <div className="flex-1 min-h-0 w-full overflow-hidden p-3 sm:p-6">
        <ScaledStageFrame
          resolutionSpec={resSpec}
          stageFrameClassName="rounded-xl border border-[var(--ui-border)] bg-[#090B11] shadow-2xl"
          stageStyle={{fontFamily: getGameFontStack(theme.fontFamily)}}
        >
          <div className="relative h-full w-full overflow-hidden bg-[#090B11]">
            {(screen === 'engine-intro' || (screen === 'dev-intro' && devIntroUrl)) && (
              <PlayerIntroScreens
                screen={screen}
                introFadingOut={introFadingOut}
                engineLogoError={engineLogoError}
                onEngineLogoError={() => setEngineLogoError(true)}
                devIntroUrl={devIntroUrl}
                devIntroMeta={devIntroMeta}
                unit={unit}
                onSkipCurrentIntro={skipCurrentIntro}
              />
            )}

            {screen === 'menu' && (
              <PlayerMainMenu
                mainMenu={mainMenu}
                theme={theme}
                resSpec={resSpec}
                metrics={metrics}
                unit={unit}
                resolvedMenu={resolvedMenu}
                processedMenuBgUrl={processedMenuBgUrl}
                isMenuBgCrisp={isMenuBgCrisp}
                allGameLanguages={allGameLanguages}
                activePlayerLang={activePlayerLang}
                languageSwitcherLayout={project.languageSwitcherLayout}
                langMenuOpen={langMenuOpen}
                onSetLangMenuOpen={setLangMenuOpen}
                onSelectLanguage={setActivePlayerLang}
                isAudioPlaying={isAudioPlaying}
                isMuted={isMuted}
                audioHint={audioHint}
                onStartGame={handleStartGame}
                onOpenSettings={() => setScreen('settings')}
                onOpenCredits={() => setScreen('credits')}
                onUnlockMenuMusic={unlockAndPlayAudioIfAvailable}
              />
            )}

            {(screen === 'settings' || screen === 'credits' || screen === 'ended') && (
              <PlayerOverlayModals
                screen={screen}
                mainMenu={mainMenu}
                theme={theme}
                resSpec={resSpec}
                metrics={metrics}
                unit={unit}
                dialogueBackground={dialogueBackground}
                resolvedMenu={resolvedMenu}
                processedMenuBgUrl={processedMenuBgUrl}
                isMenuBgCrisp={isMenuBgCrisp}
                isMuted={isMuted}
                volumePct={volumePct}
                onToggleMute={handleToggleMute}
                onChangeVolume={handleChangeVolume}
                allGameLanguages={allGameLanguages}
                activePlayerLang={activePlayerLang}
                languageSwitcherLayout={project.languageSwitcherLayout}
                langMenuOpen={langMenuOpen}
                onSetLangMenuOpen={setLangMenuOpen}
                onSelectLanguage={setActivePlayerLang}
                isFullscreen={isFullscreen}
                onToggleFullscreen={toggleFullscreen}
                creditRows={creditRows}
                creditsExtra={creditsExtra}
                hasCreditsContent={hasCreditsContent}
                onReturnToMenu={handleReturnToMenu}
                onStartGame={handleStartGame}
              />
            )}

            {screen === 'playing' && activeScene && (
              <PlayerSceneView
                activeScene={activeScene}
                sceneIndex={sceneIndex}
                totalScenes={scenes.length}
                sceneHistoryLength={sceneHistory.length}
                theme={theme}
                metrics={metrics}
                unit={unit}
                dialogueBackground={dialogueBackground}
                assetMetas={assetMetas}
                assetUrls={assetUrls}
                processedSceneBgUrl={processedSceneBgUrl}
                isSceneBgCrisp={isSceneBgCrisp}
                elapsedMs={elapsedMs}
                showDialogueBox={showDialogueBox}
                typedDialogue={typedDialogue}
                isTyping={isTyping}
                resolvedSpeaker={resolvedSpeaker}
                activeChoices={activeChoices}
                hasChoices={hasChoices}
                linearNextResult={linearNextResult}
                allGameLanguages={allGameLanguages}
                activePlayerLang={activePlayerLang}
                primaryGameLanguage={project.gameLanguage}
                languageSwitcherLayout={project.languageSwitcherLayout}
                langMenuOpen={langMenuOpen}
                onSetLangMenuOpen={setLangMenuOpen}
                onSelectLanguage={setActivePlayerLang}
                onAdvanceOrComplete={handleAdvanceOrComplete}
                onPrevScene={handlePrevScene}
                onChooseOption={(targetSceneId) => handleNextScene(targetSceneId, true)}
              />
            )}
          </div>
        </ScaledStageFrame>
      </div>
    </div>
  );
}
