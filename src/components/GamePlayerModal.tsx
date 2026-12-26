import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FastForward,
  History,
  Play,
  RotateCw,
  X,
} from 'lucide-react';
import {useFullscreen} from '../hooks/useFullscreen';
import {useProcessedVisual} from '../hooks/useProcessedVisual';
import {useI18n} from '../i18n/I18nContext';
import {TypewriterTextHandle} from './TypewriterText';
import {
  AssetMeta,
  PlayerAudioSettings,
  SceneChoice,
  StoryVariableValue,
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
import {getSceneMotionTiming} from '../utils/sceneMotion';
import {
  resolveSceneTypewriter,
  suspendTypewriterAudio,
  unlockTypewriterAudio,
} from '../utils/typewriterAudio';
import {
  resolveChoiceLabel,
  resolveNextSceneAudio,
  resolveNextSceneIndex,
} from '../utils/virtualFs';
import {
  appendDialogueLog,
  applyVariableEffects,
  buildSaveFileEnvelope,
  buildSaveFileName,
  buildVnGameKey,
  buildVnPrefsStorageKey,
  buildVnReadStorageKey,
  buildVnSaveStorageKey,
  evaluateAdvanceInput,
  filterPlayableChoices,
  findAvailableImportSlot,
  getLatestSaveSlot,
  parseVnSaveSlots,
  resolveTextSpeedMs,
  resolveVnGameId,
  rewindDialogueLog,
  sanitizeVariablesRecord,
  validateAndParseSaveFile,
  VN_AUTO_SAVE_SLOT,
  VN_GAME_VERSION_DEFAULT,
  VN_MAX_SAVE_FILE_BYTES,
  VnDialogueLogEntry,
  VnHistorySnapshot,
  VnSaveSlotData,
  VnTextSpeedPreset,
} from '../utils/vnPlayerEngine';
import {mirrorSavesToIndexedDb, readSavesFromIndexedDb} from '../utils/vnSaveStorage';
import {ScaledStageFrame} from './ScaledStageFrame';
import {PlayerIntroScreens} from './player/PlayerIntroScreens';
import {PlayerMainMenu} from './player/PlayerMainMenu';
import {PlayerOverlayModals} from './player/PlayerOverlayModals';
import {PlayerSceneView} from './player/PlayerSceneView';
import {PlayerScreen, PlayerTopBar} from './player/PlayerTopBar';
import {PlayerVnModals, VnActiveModal} from './player/PlayerVnModals';

interface GamePlayerModalProps {
  isOpen: boolean;
  project: TaleboundProject;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  onEnsureAssetUrls?: (assetIds: string[]) => void;
  onUpdateAudioSettings?: (patch: Partial<PlayerAudioSettings>) => void;
  onClose: () => void;
}

function safeReadStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore quota or blocked storage errors
  }
}

function loadReadScenesMap(readKey: string): Record<string, true> {
  const out: Record<string, true> = {};
  const raw = safeReadStorage(readKey);
  if (!raw) return out;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const id of parsed) {
        if (typeof id === 'string' && id) out[id] = true;
      }
    }
  } catch {
    return out;
  }
  return out;
}

function loadSavedSpeedPreset(prefsKey: string): VnTextSpeedPreset {
  const raw = safeReadStorage(prefsKey);
  if (!raw) return 'scene';
  try {
    const parsed = JSON.parse(raw) as {textSpeedPreset?: unknown};
    const p = parsed?.textSpeedPreset;
    if (p === 'scene' || p === 'slow' || p === 'medium' || p === 'fast' || p === 'instant') {
      return p;
    }
  } catch {
    return 'scene';
  }
  return 'scene';
}

function resolveEffectiveAudioForScene(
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
  const [sceneHistory, setSceneHistory] = useState<VnHistorySnapshot[]>([]);
  const [variables, setVariables] = useState<Record<string, StoryVariableValue>>({});
  const [dialogueLog, setDialogueLog] = useState<VnDialogueLogEntry[]>([]);
  const [activeSceneAudioId, setActiveSceneAudioId] = useState<string | null>(
    project.mainMenu.musicAssetId,
  );
  const [sceneRunId, setSceneRunId] = useState(0);
  const [isDialogueReady, setIsDialogueReady] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [startCompletedRunId, setStartCompletedRunId] = useState<number | null>(null);

  const [activeModal, setActiveModal] = useState<VnActiveModal>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImportSave, setPendingImportSave] = useState<VnSaveSlotData | null>(null);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [isSkipRead, setIsSkipRead] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastCompletedAtRef = useRef<number>(0);
  const typewriterRef = useRef<TypewriterTextHandle | null>(null);

  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const {isFullscreen, toggleFullscreen, exitFullscreen} = useFullscreen(playerContainerRef);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackAssetIdRef = useRef<string | null>(null);
  const pausedByVisibilityRef = useRef(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(project.audioSettings?.muted ?? false);
  const [volumePct, setVolumePct] = useState<number>(project.audioSettings?.volume ?? 80);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioHint, setAudioHint] = useState<string | null>(null);
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden',
  );

  const {theme, mainMenu, scenes} = project;
  const gameKey = useMemo(
    () => buildVnGameKey(mainMenu.gameTitle, scenes[0]?.id),
    [mainMenu.gameTitle, scenes],
  );
  const effectiveGameId = useMemo(
    () => resolveVnGameId(project, gameKey),
    [project, gameKey],
  );
  const saveStorageKey = useMemo(() => buildVnSaveStorageKey(gameKey), [gameKey]);
  const readStorageKey = useMemo(() => buildVnReadStorageKey(gameKey), [gameKey]);
  const prefsStorageKey = useMemo(() => buildVnPrefsStorageKey(gameKey), [gameKey]);

  const [saveSlots, setSaveSlots] = useState<Record<number, VnSaveSlotData>>(() =>
    parseVnSaveSlots(safeReadStorage(buildVnSaveStorageKey(buildVnGameKey(mainMenu.gameTitle, scenes[0]?.id)))),
  );
  const [readScenes, setReadScenes] = useState<Record<string, true>>(() =>
    loadReadScenesMap(buildVnReadStorageKey(buildVnGameKey(mainMenu.gameTitle, scenes[0]?.id))),
  );
  const [textSpeedPreset, setTextSpeedPreset] = useState<VnTextSpeedPreset>(() =>
    loadSavedSpeedPreset(buildVnPrefsStorageKey(buildVnGameKey(mainMenu.gameTitle, scenes[0]?.id))),
  );
  const [rotateHintDismissed, setRotateHintDismissed] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const syncRaw = safeReadStorage(saveStorageKey);
    const localParsed = parseVnSaveSlots(syncRaw);
    setSaveSlots(localParsed);
    setReadScenes(loadReadScenesMap(readStorageKey));
    setTextSpeedPreset(loadSavedSpeedPreset(prefsStorageKey));
    if (Object.keys(localParsed).length === 0) {
      readSavesFromIndexedDb(gameKey).then((idbRaw) => {
        if (!idbRaw) return;
        const idbParsed = parseVnSaveSlots(idbRaw);
        if (Object.keys(idbParsed).length > 0) {
          setSaveSlots(idbParsed);
          safeWriteStorage(saveStorageKey, idbRaw);
        }
      });
    }
  }, [isOpen, gameKey, saveStorageKey, readStorageKey, prefsStorageKey]);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const audioEl = audioRef.current;
      if (audioEl) {
        audioEl.pause();
        audioEl.removeAttribute('src');
        audioEl.load();
      }
    };
  }, []);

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

  const resSpec = useMemo(() => getResolutionSpec(project.resolution), [project.resolution]);
  const metrics = useMemo(() => getStageTypographyMetrics(resSpec), [resSpec]);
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
      setVariables({});
      setDialogueLog([]);
      setActiveModal(null);
      setImportError(null);
      setPendingImportSave(null);
      setIsAutoPlay(false);
      setIsSkipRead(false);
      setToastMessage(null);
      lastCompletedAtRef.current = 0;
      setActiveSceneAudioId(mainMenuMusicAssetIdRef.current);
      exitFullscreen();
      return;
    }
    setIntroFadingOut(false);
    setEngineLogoError(false);
    setScreen('engine-intro');
    setSceneIndex(0);
    setSceneHistory([]);
    setVariables({});
    setDialogueLog([]);
    setActiveModal(null);
    setImportError(null);
    setPendingImportSave(null);
    setIsAutoPlay(false);
    setIsSkipRead(false);
    setToastMessage(null);
    lastCompletedAtRef.current = 0;
    setActiveSceneAudioId(mainMenuMusicAssetIdRef.current);
    setSceneRunId((r) => r + 1);
  }, [isOpen, exitFullscreen]);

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

    if (audioUnlocked && !isMuted && volumePct > 0 && isPageVisible) {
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
  }, [desiredAudioAssetId, desiredAudioUrl, audioUnlocked, isMuted, volumePct, isOpen, isPageVisible, t]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!isOpen) {
      pausedByVisibilityRef.current = false;
      setIsPageVisible(document.visibilityState !== 'hidden');
      return;
    }

    const handleVisibilityChange = () => {
      const hidden = document.visibilityState === 'hidden';
      setIsPageVisible(!hidden);
      if (hidden) {
        suspendTypewriterAudio();
        const audio = audioRef.current;
        if (audio && !audio.paused) {
          pausedByVisibilityRef.current = true;
          audio.pause();
          setIsAudioPlaying(false);
        }
      } else if (pausedByVisibilityRef.current) {
        pausedByVisibilityRef.current = false;
        const audio = audioRef.current;
        if (audio && desiredAudioUrl && audioUnlocked && !isMuted && volumePct > 0) {
          audio
            .play()
            .then(() => {
              setIsAudioPlaying(true);
              setAudioHint(null);
            })
            .catch(() => {
              setIsAudioPlaying(false);
            });
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isOpen, desiredAudioUrl, audioUnlocked, isMuted, volumePct]);

  const {maxBeforeDialogueMs} = useMemo(
    () => getSceneMotionTiming(activeScene?.characters ?? []),
    [activeScene?.characters],
  );

  useEffect(() => {
    if (!isOpen || screen !== 'playing' || !activeScene || maxBeforeDialogueMs <= 0) {
      setIsDialogueReady(true);
      return;
    }

    setIsDialogueReady(false);
    const timer = window.setTimeout(() => {
      setIsDialogueReady(true);
    }, maxBeforeDialogueMs);

    return () => window.clearTimeout(timer);
  }, [isOpen, screen, sceneIndex, sceneRunId, activeScene, maxBeforeDialogueMs]);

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

  const showDialogueBox = screen !== 'playing' || isDialogueReady;
  const effectiveTypewriter = resolveSceneTypewriter(theme, activeScene);
  const resolvedSpeedMs = resolveTextSpeedMs(textSpeedPreset, effectiveTypewriter.speedMs);
  const resolvedText = useMemo(
    () => resolveSceneText(activeScene, activePlayerLang, project.gameLanguage),
    [activeScene, activePlayerLang, project.gameLanguage],
  );
  const fullSceneDialogue = resolvedText.dialogueText.trim() || '...';
  const resolvedSpeaker = resolvedText.speakerName.trim();
  const dialogueEnabled =
    isOpen && screen === 'playing' && Boolean(activeScene) && startCompletedRunId !== sceneRunId;
  const typewriterRunKey = `${sceneIndex}-${sceneRunId}-${activePlayerLang}`;

  const prevTypingRef = useRef(false);
  const handleTypingChange = useCallback(
    (nextTyping: boolean) => {
      setIsTyping(nextTyping);
      if (prevTypingRef.current && !nextTyping && screen === 'playing' && showDialogueBox) {
        lastCompletedAtRef.current = Date.now();
      }
      prevTypingRef.current = nextTyping;
    },
    [screen, showDialogueBox],
  );

  useEffect(() => {
    if (!isOpen || screen !== 'playing' || !activeScene) {
      prevTypingRef.current = false;
      setIsTyping(false);
    }
  }, [isOpen, screen, activeScene]);

  const completeNow = useCallback(() => {
    typewriterRef.current?.completeNow();
  }, []);

  const activeChoices = useMemo(
    () =>
      filterPlayableChoices(
        activeScene?.choices,
        activePlayerLang,
        project.gameLanguage,
        variables,
      ),
    [activeScene?.choices, activePlayerLang, project.gameLanguage, variables],
  );
  const hasChoices = activeChoices.length > 0;
  const linearNextResult = useMemo(
    () => resolveNextSceneIndex(scenes, sceneIndex),
    [scenes, sceneIndex],
  );

  const markSceneRead = useCallback(
    (sceneId: string | undefined) => {
      if (!sceneId) return;
      setReadScenes((prev) => {
        if (prev[sceneId]) return prev;
        const next = {...prev, [sceneId]: true as const};
        safeWriteStorage(readStorageKey, JSON.stringify(Object.keys(next).slice(-500)));
        return next;
      });
    },
    [readStorageKey],
  );

  const makeLogEntryForScene = useCallback(
    (targetIdx: number, runCounter: number): VnDialogueLogEntry | null => {
      const targetScene = scenes[targetIdx];
      if (!targetScene) return null;
      const texts = resolveSceneText(targetScene, activePlayerLang, project.gameLanguage);
      return {
        id: `${targetScene.id}_${runCounter}`,
        sceneId: targetScene.id,
        speaker: texts.speakerName.trim(),
        text: texts.dialogueText.trim() || '...',
      };
    },
    [scenes, activePlayerLang, project.gameLanguage],
  );

  const handleStartGame = useCallback(() => {
    unlockTypewriterAudio();
    if (scenes.length === 0) {
      setAudioHint(t('player.noScenesWarning'));
      return;
    }
    const firstSceneAudio = resolveNextSceneAudio(mainMenu.musicAssetId, scenes[0]);
    const nextRun = sceneRunId + 1;
    const firstLog = makeLogEntryForScene(0, nextRun);
    const initialVars = scenes[0]?.variableEffects
      ? applyVariableEffects({}, scenes[0].variableEffects)
      : {};
    setActiveSceneAudioId(firstSceneAudio);
    unlockAndPlayAudioIfAvailable(firstSceneAudio);
    setSceneHistory([]);
    setVariables(initialVars);
    setDialogueLog(firstLog ? [firstLog] : []);
    setActiveModal(null);
    setIsAutoPlay(false);
    setIsSkipRead(false);
    lastCompletedAtRef.current = 0;
    setSceneIndex(0);
    setSceneRunId(nextRun);
    setScreen('playing');
  }, [
    scenes,
    mainMenu.musicAssetId,
    sceneRunId,
    makeLogEntryForScene,
    unlockAndPlayAudioIfAvailable,
    t,
  ]);

  const handleNextScene = useCallback(
    (choice?: SceneChoice | null, resolvedChoiceLabel?: string) => {
      const isChoice = Boolean(choice);
      const targetSceneId = choice?.targetSceneId ?? null;
      const currentScene = scenes[sceneIndex];
      if (currentScene) {
        markSceneRead(currentScene.id);
      }

      let nextVars = choice?.variableEffects
        ? applyVariableEffects(variables, choice.variableEffects)
        : variables;

      const preChoiceLogLength = dialogueLog.length;
      let updatedLog = dialogueLog;
      if (isChoice && resolvedChoiceLabel && updatedLog.length > 0) {
        updatedLog = updatedLog.map((entry, idx) =>
          idx === updatedLog.length - 1 ? {...entry, choiceTaken: resolvedChoiceLabel} : entry,
        );
      }

      const snapshot: VnHistorySnapshot = {
        sceneIndex,
        audioAssetId: activeSceneAudioId,
        variables: sanitizeVariablesRecord(variables),
        dialogueLogLength: preChoiceLogLength,
      };

      const nextIdx = resolveNextSceneIndex(scenes, sceneIndex, targetSceneId, {isChoice});
      if (nextIdx === 'ended') {
        setVariables(nextVars);
        setDialogueLog(updatedLog);
        setIsAutoPlay(false);
        setIsSkipRead(false);
        setActiveModal(null);
        lastCompletedAtRef.current = 0;
        setScreen('ended');
        return;
      }

      const nextScene = scenes[nextIdx];
      if (nextScene?.variableEffects) {
        nextVars = applyVariableEffects(nextVars, nextScene.variableEffects);
      }

      const nextRun = sceneRunId + 1;
      const nextLogEntry = makeLogEntryForScene(nextIdx, nextRun);
      const nextLog = nextLogEntry ? appendDialogueLog(updatedLog, nextLogEntry) : updatedLog;
      const nextAudio = resolveNextSceneAudio(activeSceneAudioId, scenes[nextIdx]);
      const nextHistory = [...sceneHistory, snapshot];

      setSceneHistory(nextHistory);
      setVariables(nextVars);
      setDialogueLog(nextLog);
      setActiveSceneAudioId(nextAudio);
      lastCompletedAtRef.current = 0;
      setSceneIndex(nextIdx);
      setSceneRunId(nextRun);

      // Dedicated Auto-Save (slot 0) — never overwrites manual slots 1..6
      if (mainMenu.autoSaveEnabled !== false && nextScene) {
        const nextTexts = resolveSceneText(nextScene, activePlayerLang, project.gameLanguage);
        const charNames = (nextScene.characters || [])
          .map((c) => c.name?.trim())
          .filter(Boolean)
          .join(', ');
        const autoData: VnSaveSlotData = {
          slot: VN_AUTO_SAVE_SLOT,
          sceneId: nextScene.id,
          sceneIndex: nextIdx,
          activeAudioId: nextAudio,
          history: nextHistory.slice(-100).map((h) => ({...h})),
          dialogueLog: nextLog.map((d) => ({...d})),
          variables: sanitizeVariablesRecord(nextVars),
          excerpt: (nextTexts.dialogueText || '').trim().slice(0, 96),
          speaker: (nextTexts.speakerName || '').trim(),
          savedAt: Date.now(),
          gameId: effectiveGameId,
          gameName: mainMenu.gameTitle,
          gameVersion: VN_GAME_VERSION_DEFAULT,
          characterSummary: charNames || undefined,
          dialogueCompleted: true,
          autoSave: true,
        };
        setSaveSlots((prev) => {
          const updated = {...prev, [VN_AUTO_SAVE_SLOT]: autoData};
          const jsonStr = JSON.stringify(updated);
          safeWriteStorage(saveStorageKey, jsonStr);
          void mirrorSavesToIndexedDb(gameKey, jsonStr);
          return updated;
        });
      }
    },
    [
      scenes,
      sceneIndex,
      markSceneRead,
      variables,
      dialogueLog,
      activeSceneAudioId,
      sceneHistory,
      sceneRunId,
      makeLogEntryForScene,
      mainMenu.autoSaveEnabled,
      mainMenu.gameTitle,
      activePlayerLang,
      project.gameLanguage,
      effectiveGameId,
      gameKey,
      saveStorageKey,
    ],
  );

  const handleAdvanceOrComplete = useCallback(
    (eventDetail?: number) => {
      if (activeModal) return;
      unlockTypewriterAudio();
      const decision = evaluateAdvanceInput({
        isDialogueVisible: showDialogueBox,
        isTyping,
        hasChoices,
        nowMs: Date.now(),
        lastCompletedAtMs: lastCompletedAtRef.current,
        eventDetail,
      });
      if (decision === 'complete') {
        completeNow();
        lastCompletedAtRef.current = Date.now();
      } else if (decision === 'advance') {
        handleNextScene();
      }
    },
    [activeModal, showDialogueBox, isTyping, hasChoices, completeNow, handleNextScene],
  );

  const handlePrevScene = useCallback(() => {
    unlockTypewriterAudio();
    if (sceneHistory.length === 0 && sceneIndex <= 0) return;

    setIsAutoPlay(false);
    setIsSkipRead(false);
    lastCompletedAtRef.current = 0;

    if (sceneHistory.length > 0) {
      const prevEntry = sceneHistory[sceneHistory.length - 1];
      setSceneHistory((prev) => prev.slice(0, -1));
      setActiveSceneAudioId(prevEntry.audioAssetId);
      setVariables(sanitizeVariablesRecord(prevEntry.variables));
      setDialogueLog((prev) => rewindDialogueLog(prev, prevEntry.dialogueLogLength));
      setSceneIndex(prevEntry.sceneIndex);
      setSceneRunId((r) => r + 1);
    } else if (sceneIndex > 0) {
      const targetIdx = sceneIndex - 1;
      setDialogueLog((prev) => rewindDialogueLog(prev));
      setActiveSceneAudioId(resolveEffectiveAudioForScene(project, targetIdx));
      setSceneIndex(targetIdx);
      setSceneRunId((r) => r + 1);
    }
  }, [sceneHistory, sceneIndex, project]);

  const handleReturnToMenu = useCallback(() => {
    setActiveModal(null);
    setIsAutoPlay(false);
    setIsSkipRead(false);
    lastCompletedAtRef.current = 0;
    setScreen('menu');
    setSceneIndex(0);
    setSceneHistory([]);
    setVariables({});
    setDialogueLog([]);
    setActiveSceneAudioId(mainMenu.musicAssetId);
  }, [mainMenu.musicAssetId]);

  const persistSaveSlots = useCallback(
    (nextSlots: Record<number, VnSaveSlotData>) => {
      setSaveSlots(nextSlots);
      const serialized = JSON.stringify(nextSlots);
      safeWriteStorage(saveStorageKey, serialized);
      void mirrorSavesToIndexedDb(gameKey, serialized);
    },
    [saveStorageKey, gameKey],
  );

  const handleSaveToSlot = useCallback(
    (slot: number, saveName?: string) => {
      if (screen !== 'playing' || !activeScene) return;
      const texts = resolveSceneText(activeScene, activePlayerLang, project.gameLanguage);
      const charNames = (activeScene.characters || [])
        .map((c) => c.name?.trim())
        .filter(Boolean)
        .join(', ');
      const nextSlots: Record<number, VnSaveSlotData> = {
        ...saveSlots,
        [slot]: {
          slot,
          sceneId: activeScene.id,
          sceneIndex,
          activeAudioId: activeSceneAudioId,
          history: sceneHistory.map((h) => ({...h})),
          dialogueLog: dialogueLog.map((d) => ({...d})),
          variables: sanitizeVariablesRecord(variables),
          excerpt: (texts.dialogueText || '').trim().slice(0, 96),
          speaker: (texts.speakerName || '').trim(),
          savedAt: Date.now(),
          gameId: effectiveGameId,
          gameName: mainMenu.gameTitle,
          gameVersion: VN_GAME_VERSION_DEFAULT,
          saveName: saveName?.trim() || undefined,
          characterSummary: charNames || undefined,
          dialogueCompleted: !isTyping,
          autoSave: false,
        },
      };
      persistSaveSlots(nextSlots);
      showToast(t('player.saveSuccess', {slot}));
    },
    [
      screen,
      activeScene,
      activePlayerLang,
      project.gameLanguage,
      effectiveGameId,
      mainMenu.gameTitle,
      saveSlots,
      sceneIndex,
      activeSceneAudioId,
      sceneHistory,
      dialogueLog,
      variables,
      isTyping,
      persistSaveSlots,
      showToast,
      t,
    ],
  );

  const applyLoadedSlotData = useCallback(
    (slotData: VnSaveSlotData, toastText: string) => {
      let targetIdx = scenes.findIndex((s) => s.id === slotData.sceneId);
      if (targetIdx < 0) {
        targetIdx = Math.max(0, Math.min(scenes.length - 1, slotData.sceneIndex));
      }
      if (scenes.length === 0) return;

      const nextAudio =
        slotData.activeAudioId || resolveEffectiveAudioForScene(project, targetIdx);
      setActiveSceneAudioId(nextAudio);
      unlockAndPlayAudioIfAvailable(nextAudio);
      setSceneHistory(slotData.history.map((h) => ({...h})));
      setVariables(sanitizeVariablesRecord(slotData.variables));
      setDialogueLog(slotData.dialogueLog.map((d) => ({...d})));
      setIsAutoPlay(false);
      setIsSkipRead(false);
      setActiveModal(null);
      setImportError(null);
      setPendingImportSave(null);
      lastCompletedAtRef.current = 0;
      const nextRun = sceneRunId + 1;
      setStartCompletedRunId(slotData.dialogueCompleted !== false ? nextRun : null);
      setSceneIndex(targetIdx);
      setSceneRunId(nextRun);
      setScreen('playing');
      showToast(toastText);
    },
    [scenes, project, sceneRunId, unlockAndPlayAudioIfAvailable, showToast],
  );

  const handleLoadFromSlot = useCallback(
    (slot: number) => {
      const slotData = saveSlots[slot];
      if (!slotData) return;
      applyLoadedSlotData(
        slotData,
        slot === VN_AUTO_SAVE_SLOT
          ? t('player.autoSaveLabel')
          : t('player.loadSuccess', {slot}),
      );
    },
    [saveSlots, applyLoadedSlotData, t],
  );

  const handleContinueGame = useCallback(() => {
    const latest = getLatestSaveSlot(saveSlots);
    if (!latest) return;
    applyLoadedSlotData(
      latest,
      latest.slot === VN_AUTO_SAVE_SLOT
        ? t('player.autoSaveLabel')
        : t('player.loadSuccess', {slot: latest.slot}),
    );
  }, [saveSlots, applyLoadedSlotData, t]);

  const handleDeleteSaveSlot = useCallback(
    (slot: number) => {
      const nextSlots = {...saveSlots};
      delete nextSlots[slot];
      persistSaveSlots(nextSlots);
    },
    [saveSlots, persistSaveSlots],
  );

  const handleExportSaveSlot = useCallback(
    (slot: number) => {
      const slotData = saveSlots[slot];
      if (!slotData) return;
      const env = buildSaveFileEnvelope(
        slotData,
        effectiveGameId,
        mainMenu.gameTitle,
        VN_GAME_VERSION_DEFAULT,
      );
      const blob = new Blob([JSON.stringify(env, null, 2)], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = buildSaveFileName(mainMenu.gameTitle, slot);
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    [saveSlots, effectiveGameId, mainMenu.gameTitle],
  );

  const handleConfirmImportOverwrite = useCallback(
    (targetSlot: number) => {
      if (!pendingImportSave) return;
      const importedData: VnSaveSlotData = {
        ...pendingImportSave,
        slot: targetSlot,
        autoSave: false,
        gameId: effectiveGameId,
      };
      persistSaveSlots({
        ...saveSlots,
        [targetSlot]: importedData,
      });
      setPendingImportSave(null);
      applyLoadedSlotData(importedData, t('player.importSuccess', {slot: targetSlot}));
    },
    [pendingImportSave, effectiveGameId, saveSlots, persistSaveSlots, applyLoadedSlotData, t],
  );

  const handleCancelImportOverwrite = useCallback(() => {
    setPendingImportSave(null);
  }, []);

  const handleImportSaveFile = useCallback(
    async (file: File) => {
      setImportError(null);
      setPendingImportSave(null);
      if (file.size > VN_MAX_SAVE_FILE_BYTES) {
        setImportError(t('player.importErrorTooLarge'));
        return;
      }
      try {
        const text = await file.text();
        const res = validateAndParseSaveFile(
          text,
          effectiveGameId,
          scenes,
        );
        if (!res.ok) {
          if (res.errorCode === 'wrong-game') setImportError(t('player.importErrorWrongGame'));
          else if (res.errorCode === 'unsupported-version')
            setImportError(t('player.importErrorVersion'));
          else if (res.errorCode === 'too-large') setImportError(t('player.importErrorTooLarge'));
          else if (res.errorCode === 'invalid-scene')
            setImportError(t('player.importErrorScene'));
          else setImportError(t('player.importErrorInvalid'));
          return;
        }
        const freeSlot = findAvailableImportSlot(saveSlots, res.slotData.slot);
        if (freeSlot === null) {
          setPendingImportSave(res.slotData);
          return;
        }
        const importedData: VnSaveSlotData = {
          ...res.slotData,
          slot: freeSlot,
          autoSave: false,
          gameId: effectiveGameId,
        };
        persistSaveSlots({
          ...saveSlots,
          [freeSlot]: importedData,
        });
        applyLoadedSlotData(importedData, t('player.importSuccess', {slot: freeSlot}));
      } catch {
        setImportError(t('player.importErrorInvalid'));
      }
    },
    [effectiveGameId, scenes, saveSlots, persistSaveSlots, applyLoadedSlotData, t],
  );

  const handleSelectTextSpeedPreset = useCallback(
    (preset: VnTextSpeedPreset) => {
      setTextSpeedPreset(preset);
      safeWriteStorage(prefsStorageKey, JSON.stringify({textSpeedPreset: preset}));
    },
    [prefsStorageKey],
  );

  // Auto-Play and Skip-Read timer (paused while page/tab is hidden)
  useEffect(() => {
    if (
      !isOpen ||
      !isPageVisible ||
      screen !== 'playing' ||
      activeModal !== null ||
      !showDialogueBox ||
      isTyping ||
      hasChoices ||
      !activeScene
    ) {
      return;
    }

    if (isSkipRead && readScenes[activeScene.id]) {
      const timer = window.setTimeout(() => {
        handleNextScene();
      }, 110);
      return () => window.clearTimeout(timer);
    }

    if (isAutoPlay) {
      const timer = window.setTimeout(() => {
        handleNextScene();
      }, 1650);
      return () => window.clearTimeout(timer);
    }
  }, [
    isOpen,
    isPageVisible,
    screen,
    activeModal,
    showDialogueBox,
    isTyping,
    hasChoices,
    activeScene,
    isSkipRead,
    isAutoPlay,
    readScenes,
    handleNextScene,
  ]);

  const handleToggleAutoPlay = useCallback(() => {
    unlockTypewriterAudio();
    setIsAutoPlay((prev) => {
      const next = !prev;
      if (next) {
        setIsSkipRead(false);
        if (isTyping) completeNow();
      }
      return next;
    });
  }, [isTyping, completeNow]);

  const handleToggleSkipRead = useCallback(() => {
    unlockTypewriterAudio();
    setIsSkipRead((prev) => {
      const next = !prev;
      if (next) {
        setIsAutoPlay(false);
      }
      return next;
    });
  }, []);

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
        if (activeModal) {
          e.preventDefault();
          setActiveModal(null);
          return;
        }
        const doc = document as Document & {webkitFullscreenElement?: Element | null};
        if (doc.fullscreenElement || doc.webkitFullscreenElement) {
          return;
        }
        if (screen === 'playing') {
          e.preventDefault();
          setIsAutoPlay(false);
          setIsSkipRead(false);
          setActiveModal('menu');
          return;
        }
        e.preventDefault();
        onClose();
        return;
      }

      if (screen !== 'playing') return;

      if ((e.key === 'm' || e.key === 'M') && !isInteractiveKeyboardTarget(e.target)) {
        e.preventDefault();
        setIsAutoPlay(false);
        setIsSkipRead(false);
        setActiveModal((prev) => (prev === 'menu' ? null : 'menu'));
        return;
      }
      if ((e.key === 'h' || e.key === 'H') && !isInteractiveKeyboardTarget(e.target)) {
        e.preventDefault();
        setIsAutoPlay(false);
        setIsSkipRead(false);
        setActiveModal((prev) => (prev === 'history' ? null : 'history'));
        return;
      }

      if (activeModal) return;

      if ((e.key === 'a' || e.key === 'A') && !isInteractiveKeyboardTarget(e.target)) {
        e.preventDefault();
        handleToggleAutoPlay();
        return;
      }

      if (e.key >= '1' && e.key <= '9' && showDialogueBox && !isTyping && hasChoices) {
        if (isInteractiveKeyboardTarget(e.target)) return;
        const idx = Number(e.key) - 1;
        const chosen = activeChoices[idx];
        if (chosen) {
          e.preventDefault();
          const label = (
            chosen.translations?.[activePlayerLang]?.trim() ||
            chosen.label.trim()
          );
          if (label) {
            unlockTypewriterAudio();
            handleNextScene(chosen, label);
          }
        }
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        if (isInteractiveKeyboardTarget(e.target)) return;
        e.preventDefault();
        handleAdvanceOrComplete(1);
      } else if (e.key === 'ArrowRight') {
        if (isArrowNavigationBlockedTarget(e.target)) return;
        e.preventDefault();
        handleAdvanceOrComplete(1);
      } else if (e.key === 'ArrowLeft') {
        if (isArrowNavigationBlockedTarget(e.target)) return;
        e.preventDefault();
        handlePrevScene();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOpen,
    screen,
    activeModal,
    skipCurrentIntro,
    onClose,
    handleToggleAutoPlay,
    showDialogueBox,
    isTyping,
    hasChoices,
    activeChoices,
    activePlayerLang,
    handleNextScene,
    handleAdvanceOrComplete,
    handlePrevScene,
  ]);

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

  const galleryItems = useMemo(
    () =>
      assetMetas
        .filter((m) => m.kind === 'image' && assetUrls[m.assetId])
        .map((m) => ({id: m.assetId, label: m.fileName, url: assetUrls[m.assetId]})),
    [assetMetas, assetUrls],
  );

  const handleChooseSceneOption = useCallback(
    (choice: SceneChoice, label: string) => handleNextScene(choice, label),
    [handleNextScene],
  );

  const handleOpenHistoryModal = useCallback(() => {
    setIsAutoPlay(false);
    setIsSkipRead(false);
    setActiveModal('history');
  }, []);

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
  const canGoBack = sceneHistory.length > 0 || sceneIndex > 0;
  const hasSavedGames = getLatestSaveSlot(saveSlots) !== null;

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
        activeSpeaker={screen === 'playing' ? resolvedSpeaker : undefined}
        resSpec={resSpec}
        allGameLanguages={allGameLanguages}
        activePlayerLang={activePlayerLang}
        onSelectLanguage={setActivePlayerLang}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenSystemMenu={() => {
          setIsAutoPlay(false);
          setIsSkipRead(false);
          setActiveModal((prev) => (prev === 'menu' ? null : 'menu'));
        }}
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
                logoUrl={mainMenu.logoAssetId ? assetUrls[mainMenu.logoAssetId] : undefined}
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
                hasSavedGames={hasSavedGames}
                onStartGame={handleStartGame}
                onContinueGame={handleContinueGame}
                onOpenLoadModal={() => {
                  setImportError(null);
                  setActiveModal('load');
                }}
                onOpenSaveModal={() => showToast(t('player.saveOnlyInGame'))}
                onOpenGallery={() => setActiveModal('gallery')}
                onOpenSettings={() => setScreen('settings')}
                onOpenCredits={() => setScreen('credits')}
                onExitGame={onClose}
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
                sceneRunId={sceneRunId}
                canGoBack={canGoBack}
                theme={theme}
                metrics={metrics}
                unit={unit}
                dialogueBackground={dialogueBackground}
                assetMetas={assetMetas}
                assetUrls={assetUrls}
                processedSceneBgUrl={processedSceneBgUrl}
                isSceneBgCrisp={isSceneBgCrisp}
                showDialogueBox={showDialogueBox}
                dialogueText={fullSceneDialogue}
                dialogueEnabled={dialogueEnabled}
                dialogueSpeedMs={resolvedSpeedMs}
                dialogueSoundId={effectiveTypewriter.sound}
                isMuted={isMuted}
                volumePct={volumePct}
                typewriterRunKey={typewriterRunKey}
                typewriterRef={typewriterRef}
                onTypingChange={handleTypingChange}
                isTyping={isTyping}
                resolvedSpeaker={resolvedSpeaker}
                activeChoices={activeChoices}
                hasChoices={hasChoices}
                linearNextResult={linearNextResult}
                isAutoPlay={isAutoPlay}
                isSkipRead={isSkipRead}
                allGameLanguages={allGameLanguages}
                activePlayerLang={activePlayerLang}
                primaryGameLanguage={project.gameLanguage}
                languageSwitcherLayout={project.languageSwitcherLayout}
                langMenuOpen={langMenuOpen}
                onSetLangMenuOpen={setLangMenuOpen}
                onSelectLanguage={setActivePlayerLang}
                onAdvanceOrComplete={handleAdvanceOrComplete}
                onPrevScene={handlePrevScene}
                onChooseOption={handleChooseSceneOption}
                onOpenHistory={handleOpenHistoryModal}
                onToggleAutoPlay={handleToggleAutoPlay}
                onToggleSkipRead={handleToggleSkipRead}
              />
            )}

            <PlayerVnModals
              activeModal={activeModal}
              screen={screen}
              theme={theme}
              unit={unit}
              dialogueBackground={dialogueBackground}
              activePlayerLang={activePlayerLang}
              toastMessage={toastMessage}
              dialogueLog={dialogueLog}
              saveSlots={saveSlots}
              galleryItems={galleryItems}
              importError={importError}
              pendingImportSave={pendingImportSave}
              textSpeedPreset={textSpeedPreset}
              isMuted={isMuted}
              volumePct={volumePct}
              onCloseModal={() => {
                setImportError(null);
                setPendingImportSave(null);
                setActiveModal(null);
              }}
              onOpenModal={(nextModal) => {
                setImportError(null);
                setPendingImportSave(null);
                setActiveModal(nextModal);
              }}
              onRestartGame={handleStartGame}
              onReturnToMenu={handleReturnToMenu}
              onSaveToSlot={handleSaveToSlot}
              onLoadFromSlot={handleLoadFromSlot}
              onDeleteSaveSlot={handleDeleteSaveSlot}
              onExportSaveSlot={handleExportSaveSlot}
              onImportSaveFile={handleImportSaveFile}
              onConfirmImportOverwrite={handleConfirmImportOverwrite}
              onCancelImportOverwrite={handleCancelImportOverwrite}
              onSelectTextSpeedPreset={handleSelectTextSpeedPreset}
              onToggleMute={handleToggleMute}
              onChangeVolume={handleChangeVolume}
            />
          </div>
        </ScaledStageFrame>
      </div>

      {screen === 'playing' && activeScene && activeModal === null && (
        <div
          data-testid="mobile-player-dock"
          className="sm:hidden shrink-0 border-t border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2.5 space-y-2"
        >
          {resSpec.width > resSpec.height && !rotateHintDismissed && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-[11px] text-[var(--ui-text-muted)]">
              <div className="flex items-center gap-1.5 min-w-0">
                <RotateCw className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
                <span className="truncate">{t('player.rotateForBestView')}</span>
              </div>
              <button
                type="button"
                onClick={() => setRotateHintDismissed(true)}
                aria-label={t('notices.closeAria')}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {!isTyping && hasChoices && (
            <div className="flex max-h-32 flex-col gap-1.5 overflow-y-auto">
              {activeChoices.map((choice) => {
                const choiceLabel = resolveChoiceLabel(
                  choice,
                  activePlayerLang,
                  project.gameLanguage,
                ).trim();
                if (!choiceLabel) return null;
                return (
                  <button
                    key={`mobile-choice-${choice.id}`}
                    type="button"
                    onClick={() => {
                      unlockTypewriterAudio();
                      handleNextScene(choice, choiceLabel);
                    }}
                    className="flex min-h-[44px] w-full touch-manipulation items-center justify-between gap-2 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-start text-xs font-semibold text-[var(--ui-text)] transition-colors active:scale-[0.99]"
                  >
                    <span className="line-clamp-2">{choiceLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!canGoBack}
                onClick={handlePrevScene}
                aria-label={t('player.backBtn')}
                className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 text-xs font-medium text-[var(--ui-text)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAutoPlay(false);
                  setIsSkipRead(false);
                  setActiveModal('history');
                }}
                aria-label={t('player.historyBtn')}
                className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 text-xs font-medium text-[var(--ui-text)]"
              >
                <History className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                aria-pressed={isAutoPlay}
                onClick={handleToggleAutoPlay}
                aria-label={isAutoPlay ? t('player.autoPlayActive') : t('player.autoPlay')}
                className={`inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-medium ${
                  isAutoPlay
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)]'
                }`}
              >
                <Play className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                aria-pressed={isSkipRead}
                onClick={handleToggleSkipRead}
                aria-label={isSkipRead ? t('player.skipReadActive') : t('player.skipRead')}
                className={`inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-medium ${
                  isSkipRead
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)]'
                }`}
              >
                <FastForward className="h-4 w-4 shrink-0" />
              </button>
            </div>

            {(isTyping || !hasChoices) && (
              <button
                type="button"
                onClick={(e) => handleAdvanceOrComplete(e.detail)}
                className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-3.5 text-xs font-semibold text-[var(--ui-accent-text)] transition-transform active:scale-95"
              >
                <span>
                  {isTyping
                    ? t('player.completeText')
                    : linearNextResult === 'ended'
                      ? t('player.finishStory')
                      : t('player.nextScene')}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
