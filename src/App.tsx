import {Suspense, useCallback, useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  Info,
  RefreshCw,
  X,
} from 'lucide-react';
import {ConfirmImportModal} from './components/ConfirmImportModal';
import {ConfirmResetModal} from './components/ConfirmResetModal';
import type {EffectCompareState} from './components/DitherLabPanel';
import {ErrorBoundary} from './components/ErrorBoundary';
import {IntroSplash} from './components/IntroSplash';
import {LivePreviewPanel} from './components/LivePreviewPanel';
import {StepBar} from './components/StepBar';
import {StudioHeader} from './components/StudioHeader';
import type {PointPickTarget} from './components/steps/StepSceneEditor';
import {StepThemeEditor} from './components/steps/StepThemeEditor';
import {DragAssetProvider} from './context/DragAssetContext';
import {createDefaultAboutProfile} from './data/aboutDefaults';
import type {ProjectBackupInspection} from './db/indexedDb';
import {useTaleboundProject} from './hooks/useTaleboundProject';
import {translate} from './i18n/runtime';
import {applyDocumentLanguageAttributes, I18nProvider} from './i18n/I18nContext';
import {getInitialUiLanguage} from './i18n/languageDetection';
import type {StageLocation, WizardStep} from './types/project';
import {lazyWithRetry} from './utils/lazyWithRetry';
import {
  registerTaleBoundServiceWorker,
  unregisterTaleBoundServiceWorkers,
  type SwUpdateHandle,
} from './utils/swRegistration';
import {getSavedUiThemeFromStorage, isDarkUiTheme} from './utils/uiThemes';
import {collectReferencedAssetIds} from './utils/virtualFs';

const BetaWelcomeModal = lazyWithRetry(() =>
  import('./components/BetaWelcomeModal').then((m) => ({default: m.BetaWelcomeModal})),
);
const AboutContactModal = lazyWithRetry(() =>
  import('./components/AboutContactModal').then((m) => ({default: m.AboutContactModal})),
);
const EditorSettingsModal = lazyWithRetry(() =>
  import('./components/EditorSettingsModal').then((m) => ({default: m.EditorSettingsModal})),
);
const GamePlayerModal = lazyWithRetry(() =>
  import('./components/GamePlayerModal').then((m) => ({default: m.GamePlayerModal})),
);
const GuideModal = lazyWithRetry(() =>
  import('./components/GuideModal').then((m) => ({default: m.GuideModal})),
);
const LegalModal = lazyWithRetry(() =>
  import('./components/LegalModal').then((m) => ({default: m.LegalModal})),
);
const MediaExplorerWindow = lazyWithRetry(() =>
  import('./components/MediaExplorerWindow').then((m) => ({default: m.MediaExplorerWindow})),
);
const StepMainMenuEditor = lazyWithRetry(() =>
  import('./components/steps/StepMainMenuEditor').then((m) => ({default: m.StepMainMenuEditor})),
);
const StepSceneEditor = lazyWithRetry(() =>
  import('./components/steps/StepSceneEditor').then((m) => ({default: m.StepSceneEditor})),
);
const StepSummary = lazyWithRetry(() =>
  import('./components/steps/StepSummary').then((m) => ({default: m.StepSummary})),
);
const StepPreviewAndExport = lazyWithRetry(() =>
  import('./components/steps/StepPreviewAndExport').then((m) => ({
    default: m.StepPreviewAndExport,
  })),
);
const AppIdentityEditorModal = lazyWithRetry(() =>
  import('./components/appIdentity/AppIdentityEditorModal').then((m) => ({
    default: m.AppIdentityEditorModal,
  })),
);

const EMPTY_LOCATIONS: StageLocation[] = [];

function StepChunkFallback() {
  return (
    <div className="space-y-4 py-2" aria-busy="true">
      <div className="h-7 w-48 animate-pulse rounded bg-[var(--ui-surface-2)]" />
      <div className="h-28 animate-pulse rounded-xl bg-[var(--ui-surface-2)]" />
      <div className="h-28 animate-pulse rounded-xl bg-[var(--ui-surface-2)]" />
    </div>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [isBetaWelcomeOpen, setIsBetaWelcomeOpen] = useState(false);
  const hasShownBetaWelcomeRef = useRef(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    inspection: ProjectBackupInspection;
  } | null>(null);
  const [isImportingBackup, setIsImportingBackup] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [isAppIdentityOpen, setIsAppIdentityOpen] = useState(false);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia('(min-width: 768px)').matches;
  });
  const [activeCharacterId, setActiveCharacterId] = useState<string | null>(null);
  const [pointPickTarget, setPointPickTarget] = useState<PointPickTarget>(null);
  const [isMotionTesting, setIsMotionTesting] = useState(false);
  const [motionTestRunId, setMotionTestRunId] = useState(0);
  const [effectCompare, setEffectCompare] = useState<EffectCompareState>({
    holdOriginal: false,
    splitEnabled: false,
    splitPercent: 50,
  });

  const [isSwUpdateReady, setIsSwUpdateReady] = useState(false);
  const [isApplyingSwUpdate, setIsApplyingSwUpdate] = useState(false);
  const swHandleRef = useRef<SwUpdateHandle | null>(null);

  useEffect(() => {
    delete document.documentElement.dataset.tbBooting;
    window.__TALEBOUND_BOOT__?.markOk();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = () => {
      setIsDesktopViewport(mq.matches);
    };
    handleChange();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  useEffect(() => {
    const baseUrl = import.meta.env.BASE_URL || '/';
    if (!import.meta.env.PROD) {
      void unregisterTaleBoundServiceWorkers(baseUrl);
      if (typeof caches !== 'undefined' && typeof caches.delete === 'function') {
        void caches.delete('talebound-v1-dev').catch(() => false);
        void caches.delete('talebound-static-dev').catch(() => false);
      }
      return;
    }
    const handle = registerTaleBoundServiceWorker({
      baseUrl,
      onUpdateAvailable: () => {
        setIsSwUpdateReady(true);
      },
      onUpdateFailed: () => {
        setIsApplyingSwUpdate(false);
      },
    });
    swHandleRef.current = handle;
    return () => {
      handle.dispose();
      swHandleRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isMobilePreviewOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsMobilePreviewOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobilePreviewOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [isMobilePreviewOpen]);

  const handleApplySwUpdate = () => {
    if (saveStatus === 'saving') return;
    setIsApplyingSwUpdate(true);
    const triggered = swHandleRef.current?.applyUpdate() ?? false;
    if (!triggered) {
      setIsApplyingSwUpdate(false);
      setIsSwUpdateReady(false);
    }
  };

  const handleChangeEffectCompare = useCallback((patch: Partial<EffectCompareState>) => {
    setEffectCompare((prev) => ({...prev, ...patch}));
  }, []);

  const handleOpenSettings = useCallback(() => setIsSettingsOpen(true), []);
  const handleOpenAbout = useCallback(() => setIsAboutOpen(true), []);
  const handleOpenGuide = useCallback(() => setIsGuideOpen(true), []);
  const handleOpenLegal = useCallback(() => setIsLegalOpen(true), []);
  const handleOpenPlayer = useCallback(() => setIsPlayerOpen(true), []);
  const handleRequestNewProject = useCallback(() => setIsResetModalOpen(true), []);
  const handleToggleMedia = useCallback(() => setIsMediaOpen((prev) => !prev), []);
  const handleClearPickTarget = useCallback(() => setPointPickTarget(null), []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
    if (!hasShownBetaWelcomeRef.current) {
      hasShownBetaWelcomeRef.current = true;
      setIsBetaWelcomeOpen(true);
    }
  }, []);

  const {
    project,
    assetMetas,
    assetUrls,
    isHydrating,
    hydrationError,
    retryHydration,
    downloadFallbackOrCurrentBackup,
    saveStatus,
    notice,
    showNotice,
    clearNotice,
    multiTabConflict,
    isAutosaveLocked,
    reloadFromIndexedDb,
    dismissMultiTabConflict,
    resolveConflictOverwriteLocal,
    setStep,
    setUiLanguage,
    resetUiLanguageToSystem,
    setUiTheme,
    setGameLanguage,
    setLanguageSwitcherLayout,
    addAdditionalLanguage,
    removeAdditionalLanguage,
    updateAudioSettings,
    setResolution,
    updateTheme,
    updateMainMenu,
    updateMainMenuTranslation,
    updateMediaSettings,
    uploadAssetToPool,
    uploadMediaAsset,
    toggleAssetPixelArt,
    createMediaFolder,
    deleteMediaFolder,
    moveAssetToFolder,
    deleteAssetFromPool,
    selectScene,
    addScene,
    addChildScene,
    duplicateScene,
    deleteScene,
    moveScene,
    updateScene,
    updateSceneTranslation,
    addSceneCharacter,
    updateSceneCharacter,
    removeSceneCharacter,
    addStageLocation,
    updateStageLocation,
    deleteStageLocation,
    applyVisualEffect,
    setPreferredExportMode,
    updateAppIdentity,
    resetAppIdentity,
    updatePwaConfig,
    exportProjectJson,
    inspectImportFile,
    importInspectedBackup,
    startNewProject,
    ensureAssetUrlsBatch,
  } = useTaleboundProject();

  // Auto-dismiss transient user notices
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      clearNotice();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [notice, clearNotice]);

  // Reset stage pick/test state when switching steps or scenes
  useEffect(() => {
    setPointPickTarget(null);
    setIsMotionTesting(false);
  }, [project?.currentStep, project?.selectedSceneId]);

  // Lazy-load initial player media slice when launching Game Player; per-scene transitions re-hydrate on demand
  const lastPlayerPreloadSigRef = useRef<string>('');
  useEffect(() => {
    if (!isPlayerOpen || !project) {
      lastPlayerPreloadSigRef.current = '';
      return;
    }
    const slice = collectReferencedAssetIds(project).slice(0, 48);
    const sig = [...slice].sort().join('\u0000');
    if (sig === lastPlayerPreloadSigRef.current) return;
    lastPlayerPreloadSigRef.current = sig;
    void ensureAssetUrlsBatch(slice);
  }, [isPlayerOpen, project, ensureAssetUrlsBatch]);

  const uiLanguage = project?.uiLanguage ?? getInitialUiLanguage();
  const uiTheme = project?.uiTheme ?? getSavedUiThemeFromStorage() ?? 'dark';

  useEffect(() => {
    applyDocumentLanguageAttributes(uiLanguage);
  }, [uiLanguage]);

  useEffect(() => {
    document.documentElement.dataset.uiTheme = uiTheme;
    document.documentElement.classList.toggle('dark', isDarkUiTheme(uiTheme));
  }, [uiTheme]);

  const t = (key: string, params?: Record<string, string | number>) =>
    translate(uiLanguage, key, params);

  const handleConfirmReset = async () => {
    setIsResetModalOpen(false);
    await startNewProject();
  };

  const handleRequestImportJson = async (file: File) => {
    const inspection = await inspectImportFile(file);
    if (!inspection) return;
    setPendingImport({
      fileName: file.name,
      inspection,
    });
  };

  const handleConfirmImport = async (downloadCurrentFirst: boolean) => {
    if (!pendingImport) return;
    setIsImportingBackup(true);
    try {
      if (downloadCurrentFirst && project) {
        const exported = await exportProjectJson();
        if (!exported) {
          return;
        }
      }
      const ok = await importInspectedBackup(pendingImport.inspection);
      if (ok) {
        setPendingImport(null);
      }
    } finally {
      setIsImportingBackup(false);
    }
  };

  const triggerMotionTest = useCallback(() => {
    setPointPickTarget(null);
    setIsMotionTesting(true);
    setMotionTestRunId((prev) => prev + 1);
  }, []);

  const stopMotionTest = useCallback(() => {
    setIsMotionTesting(false);
  }, []);

  const handleSetScenePoint = useCallback(
    (
      sceneId: string,
      characterId: string,
      target: 'A' | 'B',
      x: number,
      y: number,
    ) => {
      updateSceneCharacter(
        sceneId,
        characterId,
        target === 'A' ? {startX: x, startY: y} : {endX: x, endY: y},
      );
    },
    [updateSceneCharacter],
  );

  const handleAssignMenuBackground = useCallback(
    (assetId: string, fileName?: string) => {
      updateMainMenu({backgroundAssetId: assetId});
      const label = fileName ?? assetMetas.find((m) => m.assetId === assetId)?.fileName ?? '';
      if (label) {
        showNotice('success', t('dragDrop.assignedBgNotice', {fileName: label}));
      }
    },
    [updateMainMenu, assetMetas, showNotice, uiLanguage],
  );

  const handleAssignMenuMusic = useCallback(
    (assetId: string, fileName?: string) => {
      updateMainMenu({musicAssetId: assetId});
      const label = fileName ?? assetMetas.find((m) => m.assetId === assetId)?.fileName ?? '';
      if (label) {
        showNotice('success', t('dragDrop.assignedAudioNotice', {fileName: label}));
      }
    },
    [updateMainMenu, assetMetas, showNotice, uiLanguage],
  );

  const handleAssignSceneBackground = useCallback(
    (sceneId: string, assetId: string, fileName?: string) => {
      updateScene(sceneId, {backgroundAssetId: assetId});
      const label = fileName ?? assetMetas.find((m) => m.assetId === assetId)?.fileName ?? '';
      if (label) {
        showNotice('success', t('dragDrop.assignedBgNotice', {fileName: label}));
      }
    },
    [updateScene, assetMetas, showNotice, uiLanguage],
  );

  const handleAssignCharacterSprite = useCallback(
    (
      sceneId: string,
      characterId: string,
      assetId: string,
      fileName?: string,
    ) => {
      updateSceneCharacter(sceneId, characterId, {assetId});
      const label = fileName ?? assetMetas.find((m) => m.assetId === assetId)?.fileName ?? '';
      if (label) {
        showNotice('success', t('dragDrop.assignedCharNotice', {fileName: label}));
      }
    },
    [updateSceneCharacter, assetMetas, showNotice, uiLanguage],
  );

  const handleUploadDroppedImageToScene = useCallback(
    async (
      sceneId: string,
      file: File,
      target: 'bg' | 'char',
      characterId?: string,
    ) => {
      const asset = await uploadAssetToPool(file, 'image', {
        folderPath: target === 'char' ? 'characters' : 'backgrounds',
      });
      if (!asset) return;
      if (target === 'char' && characterId) {
        updateSceneCharacter(sceneId, characterId, {assetId: asset.assetId});
        showNotice('success', t('dragDrop.assignedCharNotice', {fileName: asset.fileName}));
      } else {
        updateScene(sceneId, {backgroundAssetId: asset.assetId});
        showNotice('success', t('dragDrop.assignedBgNotice', {fileName: asset.fileName}));
      }
    },
    [uploadAssetToPool, updateSceneCharacter, updateScene, showNotice, uiLanguage],
  );

  const handleUploadDroppedMediaToMenu = useCallback(
    async (file: File, kind: 'image' | 'audio') => {
      const asset = await uploadMediaAsset(file, kind);
      if (!asset) return;
      showNotice(
        'success',
        t(kind === 'audio' ? 'dragDrop.assignedAudioNotice' : 'dragDrop.assignedBgNotice', {
          fileName: asset.fileName,
        }),
      );
    },
    [uploadMediaAsset, showNotice, uiLanguage],
  );

  const backgroundUrl =
    project?.mainMenu.backgroundAssetId ? assetUrls[project.mainMenu.backgroundAssetId] : undefined;

  const goPrev = () => {
    if (!project) return;
    if (project.currentStep > 1) {
      setStep((project.currentStep - 1) as WizardStep);
    }
  };

  const goNext = () => {
    if (!project) return;
    if (project.currentStep < 5) {
      setStep((project.currentStep + 1) as WizardStep);
    }
  };

  return (
    <I18nProvider lang={uiLanguage} onChangeLang={setUiLanguage}>
      <DragAssetProvider>
      <div className="min-h-screen bg-[var(--ui-bg)] text-[var(--ui-text)]">
        {showSplash && <IntroSplash onComplete={handleSplashComplete} />}

        <StudioHeader
          saveStatus={saveStatus}
          uiTheme={uiTheme}
          onChangeUiTheme={setUiTheme}
          onOpenSettings={handleOpenSettings}
          onOpenAbout={handleOpenAbout}
          onOpenGuide={handleOpenGuide}
          onOpenLegal={handleOpenLegal}
          onOpenPlayer={handleOpenPlayer}
          onExportJson={exportProjectJson}
          onImportJson={handleRequestImportJson}
          onRequestNewProject={handleRequestNewProject}
        />

        {project && (
          <>
            <StepBar
              currentStep={project.currentStep}
              onSelectStep={setStep}
              isMediaOpen={isMediaOpen}
              mediaCount={assetMetas.length}
              onToggleMedia={handleToggleMedia}
            />
            {isMediaOpen && (
              <Suspense fallback={null}>
                <MediaExplorerWindow
                  isOpen={isMediaOpen}
                  project={project}
                  assetMetas={assetMetas}
                  assetUrls={assetUrls}
                  onClose={() => setIsMediaOpen(false)}
                  onCreateFolder={createMediaFolder}
                  onDeleteFolder={deleteMediaFolder}
                  onMoveAssetToFolder={moveAssetToFolder}
                  onDeleteAsset={deleteAssetFromPool}
                  onTogglePixelArt={toggleAssetPixelArt}
                  onEnsureAssetUrls={ensureAssetUrlsBatch}
                  onUploadAsset={uploadAssetToPool}
                />
              </Suspense>
            )}
          </>
        )}

        {/* Multi-tab IndexedDB conflict warning banner */}
        {multiTabConflict && (
          <div className="mx-auto mt-4 max-w-[1680px] px-3 sm:px-6 lg:px-8">
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] px-4 py-2.5 text-xs text-[var(--ui-warning-text)]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <span className="font-semibold">{t('multiTab.conflictTitle')}</span>{' '}
                  <span className="opacity-90">{t('multiTab.conflictBody')}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void reloadFromIndexedDb()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-warning-border)] bg-[var(--ui-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)]"
                >
                  <RefreshCw className="h-3 w-3 text-[var(--ui-accent-fg)]" />
                  <span>{t('multiTab.reloadBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void resolveConflictOverwriteLocal()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-danger-border)] bg-[var(--ui-danger-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-danger-text)] transition-colors hover:opacity-90"
                >
                  <span>{t('multiTab.overwriteLocalBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissMultiTabConflict}
                  className="rounded-md px-2 py-1 text-[11px] font-medium text-[var(--ui-warning-text)] transition-colors hover:bg-[var(--ui-surface-hover)]"
                >
                  {t('multiTab.dismissBtn')}
                </button>
              </div>
            </div>
          </div>
        )}

        {!multiTabConflict && isAutosaveLocked && !hydrationError && project && (
          <div className="mx-auto mt-4 max-w-[1680px] px-3 sm:px-6 lg:px-8">
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] px-4 py-2 text-xs text-[var(--ui-warning-text)]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span className="font-semibold">{t('multiTab.conflictTitle')}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void reloadFromIndexedDb()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-warning-border)] bg-[var(--ui-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)]"
                >
                  <RefreshCw className="h-3 w-3 text-[var(--ui-accent-fg)]" />
                  <span>{t('multiTab.reloadBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void resolveConflictOverwriteLocal()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-danger-border)] bg-[var(--ui-danger-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-danger-text)] transition-colors hover:opacity-90"
                >
                  <span>{t('multiTab.overwriteLocalBtn')}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Controlled Service Worker update banner (never forces auto-reload) */}
        {isSwUpdateReady && (
          <div className="mx-auto mt-4 max-w-[1680px] px-3 sm:px-6 lg:px-8">
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-surface)] px-4 py-2.5 text-xs text-[var(--ui-text)]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" />
                <div className="min-w-0 space-y-0.5">
                  <div>
                    <span className="font-semibold">{t('pwaUpdate.title')}</span>{' '}
                    <span className="text-[var(--ui-text-muted)]">{t('pwaUpdate.body')}</span>
                  </div>
                  {(saveStatus === 'saving' || saveStatus === 'error') && (
                    <div className="font-medium text-[var(--ui-warning-text)]">
                      {t('pwaUpdate.unsavedWarning')}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saveStatus === 'saving' || isApplyingSwUpdate}
                  onClick={handleApplySwUpdate}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--ui-accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${isApplyingSwUpdate ? 'animate-spin' : ''}`} />
                  <span>{t('pwaUpdate.reloadBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSwUpdateReady(false)}
                  className="rounded-md px-2 py-1 text-[11px] font-medium text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]"
                >
                  {t('pwaUpdate.laterBtn')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Subtle transient feedback banner */}
        {notice && (
          <div className="mx-auto mt-4 max-w-[1680px] px-3 sm:px-6 lg:px-8">
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs ${
                notice.type === 'error'
                  ? 'border-[var(--ui-danger-border)] bg-[var(--ui-danger-soft)] text-[var(--ui-danger-text)]'
                  : notice.type === 'success'
                    ? 'border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] text-[var(--ui-success-text)]'
                    : 'border-[var(--ui-accent-border)] bg-[var(--ui-surface)] text-[var(--ui-text)]'
              }`}
            >
              <div className="flex items-center gap-2">
                {notice.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[var(--ui-danger)]" />
                ) : notice.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ui-success)]" />
                ) : (
                  <Info className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" />
                )}
                <span>{notice.text}</span>
              </div>
              <button
                type="button"
                onClick={clearNotice}
                aria-label={t('notices.closeAria')}
                className="rounded p-1 text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

      {/* Main Studio Workspace */}
      <main className="mx-auto w-full max-w-[1680px] px-3 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
        {isHydrating ? (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] xl:gap-8">
            <div className="min-w-0 space-y-4">
              <div className="h-8 w-56 animate-pulse rounded bg-[var(--ui-surface-2)]" />
              <div className="h-40 animate-pulse rounded-xl bg-[var(--ui-surface-2)]" />
              <div className="h-40 animate-pulse rounded-xl bg-[var(--ui-surface-2)]" />
            </div>
            <div className="min-w-0">
              <div className="aspect-video animate-pulse rounded-xl bg-[var(--ui-surface-2)]" />
            </div>
          </div>
        ) : hydrationError || !project ? (
          <div
            role="alert"
            style={{boxShadow: 'var(--ui-card-shadow)'}}
            className="mx-auto max-w-xl rounded-2xl border border-[var(--ui-danger-border)] bg-[var(--ui-surface)] p-6 sm:p-8"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--ui-danger-soft)] text-[var(--ui-danger-text)]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-lg font-bold text-[var(--ui-text)]">
                  {t('hydrationRecovery.title')}
                </h1>
                <p className="mt-1 text-xs font-medium text-[var(--ui-danger-text)]">
                  {t('hydrationRecovery.autosaveLockedBadge')}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ui-text-muted)]">
                  {t('hydrationRecovery.body')}
                </p>
                {hydrationError && (
                  <div className="mt-3 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 font-studio-mono text-[11px] text-[var(--ui-text-subtle)]">
                    {hydrationError}
                  </div>
                )}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void retryHydration()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{t('hydrationRecovery.retryBtn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadFallbackOrCurrentBackup()}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]"
                  >
                    <Download className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                    <span>{t('hydrationRecovery.downloadBackupBtn')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="min-w-0 space-y-6">
            {/* Mobile Preview Trigger Banner (< 768px) */}
            <button
              type="button"
              onClick={() => setIsMobilePreviewOpen(true)}
              aria-expanded={isMobilePreviewOpen}
              aria-controls="mobile-preview-drawer"
              className="flex w-full min-w-0 items-center justify-between gap-2.5 rounded-xl border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ui-accent-fg)] shadow-sm transition-colors hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] md:hidden"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('preview.heading')}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent-text)] whitespace-nowrap">
                <span dir="ltr" className="font-studio-mono tabular-nums">
                  {project.resolution.replace('x', '×')}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </span>
            </button>

            <div className="grid min-w-0 grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] xl:gap-7 2xl:gap-8">
              {/* Left/Center Settings Column */}
              <div className="min-w-0 space-y-6">
              <div
                style={{boxShadow: 'var(--ui-card-shadow)'}}
                className="min-w-0 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3.5 sm:p-6"
              >
                {project.currentStep === 1 && (
                  <StepThemeEditor
                    theme={project.theme}
                    resolution={project.resolution}
                    onUpdateTheme={updateTheme}
                    onChangeResolution={setResolution}
                  />
                )}

                <ErrorBoundary
                  scopeLabel="WizardStep"
                  compact
                  resetKeys={[project.currentStep, project.selectedSceneId]}
                >
                  <Suspense fallback={<StepChunkFallback />}>
                  {project.currentStep === 2 && (
                    <StepMainMenuEditor
                      theme={project.theme}
                      mainMenu={project.mainMenu}
                      gameLanguage={project.gameLanguage}
                      additionalLanguages={project.additionalLanguages}
                      resolution={project.resolution}
                      assetMetas={assetMetas}
                      assetUrls={assetUrls}
                      backgroundUrl={backgroundUrl}
                      compareState={effectCompare}
                      onChangeCompareState={handleChangeEffectCompare}
                      onUpdateMainMenu={updateMainMenu}
                      onUpdateMainMenuTranslation={updateMainMenuTranslation}
                      onChangeGameLanguage={setGameLanguage}
                      onUploadAsset={uploadMediaAsset}
                      onUploadAssetToPool={uploadAssetToPool}
                      onTogglePixelArt={toggleAssetPixelArt}
                      onApplyEffect={applyVisualEffect}
                      onNotify={showNotice}
                    />
                  )}

                  {project.currentStep === 3 && (
                    <StepSceneEditor
                      theme={project.theme}
                      resolution={project.resolution}
                      gameLanguage={project.gameLanguage}
                      additionalLanguages={project.additionalLanguages}
                      languageSwitcherLayout={project.languageSwitcherLayout}
                      scenes={project.scenes}
                      selectedSceneId={project.selectedSceneId}
                      assetMetas={assetMetas}
                      assetUrls={assetUrls}
                      mediaSettings={project.mediaSettings}
                      locations={project.locations ?? []}
                      activeCharacterId={activeCharacterId}
                      pointPickTarget={pointPickTarget}
                      isMotionTesting={isMotionTesting}
                      compareState={effectCompare}
                      onChangeCompareState={handleChangeEffectCompare}
                      onSetLanguageSwitcherLayout={setLanguageSwitcherLayout}
                      onAddAdditionalLanguage={addAdditionalLanguage}
                      onRemoveAdditionalLanguage={removeAdditionalLanguage}
                      onSelectCharacter={setActiveCharacterId}
                      onSetPointPickTarget={setPointPickTarget}
                      onTriggerMotionTest={triggerMotionTest}
                      onStopMotionTest={stopMotionTest}
                      onSelectScene={selectScene}
                      onAddScene={addScene}
                      onAddChildScene={addChildScene}
                      onDuplicateScene={duplicateScene}
                      onDeleteScene={deleteScene}
                      onMoveScene={moveScene}
                      onUpdateScene={updateScene}
                      onUpdateSceneTranslation={updateSceneTranslation}
                      onAddCharacter={addSceneCharacter}
                      onUpdateCharacter={updateSceneCharacter}
                      onRemoveCharacter={removeSceneCharacter}
                      onAddStageLocation={addStageLocation}
                      onUpdateStageLocation={updateStageLocation}
                      onDeleteStageLocation={deleteStageLocation}
                      onUploadAssetToPool={uploadAssetToPool}
                      onTogglePixelArt={toggleAssetPixelArt}
                      onUpdateMediaSettings={updateMediaSettings}
                      onApplyEffect={applyVisualEffect}
                      onEnsureAssetUrls={ensureAssetUrlsBatch}
                      onNotify={showNotice}
                    />
                  )}

                  {project.currentStep === 4 && (
                    <StepSummary
                      project={project}
                      assetMetas={assetMetas}
                      backgroundUrl={backgroundUrl}
                      onGoToStep={setStep}
                      onJumpToStep={(step, sceneId) => {
                        if (sceneId) selectScene(sceneId);
                        setStep(step);
                      }}
                      onOpenAppIdentity={() => setIsAppIdentityOpen(true)}
                      onExportJson={exportProjectJson}
                    />
                  )}

                  {project.currentStep === 5 && (
                    <StepPreviewAndExport
                      project={project}
                      assetMetas={assetMetas}
                      onOpenPlayer={() => setIsPlayerOpen(true)}
                      onOpenAppIdentity={() => setIsAppIdentityOpen(true)}
                      onJumpToStep={(step, sceneId) => {
                        if (sceneId) selectScene(sceneId);
                        setStep(step);
                      }}
                      onChangePreferredExportMode={setPreferredExportMode}
                      onUpdatePwaConfig={updatePwaConfig}
                      onChangeGameLanguage={setGameLanguage}
                      onNotify={showNotice}
                    />
                  )}
                  </Suspense>
                </ErrorBoundary>

                {/* Step Navigation Bar */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-5">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={project.currentStep === 1}
                    className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      project.currentStep === 1
                        ? 'cursor-not-allowed border-[var(--ui-border)] opacity-45 text-[var(--ui-text-subtle)]'
                        : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)] hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-hover)]'
                    }`}
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0 rtl:rotate-180" />
                    <span>{t('steps.prev')}</span>
                  </button>

                  <span className="text-center text-xs text-[var(--ui-text-muted)] tabular-nums">
                    {t('steps.stepCounter', {current: project.currentStep, total: 5})}
                  </span>

                  {project.currentStep < 5 ? (
                    <button
                      type="button"
                      onClick={goNext}
                      className="inline-flex items-center gap-2 rounded-lg bg-[var(--ui-accent)] px-5 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap"
                    >
                      <span>{t('steps.next')}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-2 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)] whitespace-nowrap"
                    >
                      <span>{t('steps.restart')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Live Preview Column (Tablet stacked >= 768px, Desktop side-by-side >= 1280px) */}
            {isDesktopViewport && (
              <div className="hidden min-w-0 md:block xl:sticky xl:top-6">
                <ErrorBoundary
                  scopeLabel="LivePreviewPanel"
                  resetKeys={[project.currentStep, project.selectedSceneId]}
                >
                  <LivePreviewPanel
                    project={project}
                    currentStep={project.currentStep}
                    assetMetas={assetMetas}
                    assetUrls={assetUrls}
                    locations={project.locations ?? EMPTY_LOCATIONS}
                    activeCharacterId={activeCharacterId}
                    pointPickTarget={pointPickTarget}
                    isMotionTesting={isMotionTesting}
                    motionTestRunId={motionTestRunId}
                    compareState={effectCompare}
                    onChangeCompareState={handleChangeEffectCompare}
                    onUpdateAudioSettings={updateAudioSettings}
                    onSetScenePoint={handleSetScenePoint}
                    onClearPickTarget={handleClearPickTarget}
                    onTriggerMotionTest={triggerMotionTest}
                    onStopMotionTest={stopMotionTest}
                    onAssignMenuBackground={handleAssignMenuBackground}
                    onAssignMenuMusic={handleAssignMenuMusic}
                    onAssignSceneBackground={handleAssignSceneBackground}
                    onAssignCharacterSprite={handleAssignCharacterSprite}
                    onUploadDroppedImageToScene={handleUploadDroppedImageToScene}
                    onUploadDroppedMediaToMenu={handleUploadDroppedMediaToMenu}
                    isSplashActive={showSplash}
                  />
                </ErrorBoundary>
              </div>
            )}
          </div>

          {/* Mobile Preview Drawer Modal (< 768px) */}
          {!isDesktopViewport && isMobilePreviewOpen && (
            <div
              id="mobile-preview-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-preview-drawer-title"
              onClick={() => setIsMobilePreviewOpen(false)}
              className="fixed inset-0 z-50 flex h-[100dvh] w-full max-w-full flex-col bg-[var(--ui-scrim)] p-2 backdrop-blur-[2px] sm:p-4 md:hidden"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{boxShadow: 'var(--ui-modal-shadow)'}}
                className="flex h-full max-h-full w-full min-w-0 max-w-full flex-col overflow-hidden rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)]"
              >
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3.5 py-3">
                  <div
                    id="mobile-preview-drawer-title"
                    className="font-display min-w-0 truncate text-sm font-bold text-[var(--ui-text)]"
                  >
                    {t('preview.heading')} — {t('appName')}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobilePreviewOpen(false)}
                    aria-label={t('notices.closeAria')}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-2 sm:p-3">
                  <ErrorBoundary
                    scopeLabel="MobilePreviewDrawer"
                    resetKeys={[project.currentStep, project.selectedSceneId]}
                  >
                    <LivePreviewPanel
                      project={project}
                      currentStep={project.currentStep}
                      assetMetas={assetMetas}
                      assetUrls={assetUrls}
                      locations={project.locations ?? EMPTY_LOCATIONS}
                      activeCharacterId={activeCharacterId}
                      pointPickTarget={pointPickTarget}
                      isMotionTesting={isMotionTesting}
                      motionTestRunId={motionTestRunId}
                      compareState={effectCompare}
                      onChangeCompareState={handleChangeEffectCompare}
                      onUpdateAudioSettings={updateAudioSettings}
                      onSetScenePoint={handleSetScenePoint}
                      onClearPickTarget={handleClearPickTarget}
                      onTriggerMotionTest={triggerMotionTest}
                      onStopMotionTest={stopMotionTest}
                      onAssignMenuBackground={handleAssignMenuBackground}
                      onAssignMenuMusic={handleAssignMenuMusic}
                      onAssignSceneBackground={handleAssignSceneBackground}
                      onAssignCharacterSprite={handleAssignCharacterSprite}
                      onUploadDroppedImageToScene={handleUploadDroppedImageToScene}
                      onUploadDroppedMediaToMenu={handleUploadDroppedMediaToMenu}
                      isSplashActive={showSplash}
                    />
                  </ErrorBoundary>
                </div>
              </div>
            </div>
          )}
          </div>
        )}
      </main>

      {!showSplash && isBetaWelcomeOpen && (
        <Suspense fallback={null}>
          <BetaWelcomeModal
            isOpen
            onClose={() => setIsBetaWelcomeOpen(false)}
          />
        </Suspense>
      )}

      <ConfirmResetModal
        isOpen={isResetModalOpen}
        onConfirm={handleConfirmReset}
        onCancel={() => setIsResetModalOpen(false)}
      />

      <ConfirmImportModal
        isOpen={Boolean(pendingImport)}
        fileName={pendingImport?.fileName ?? ''}
        inspection={pendingImport?.inspection ?? null}
        canDownloadCurrentBackup={Boolean(project)}
        isImporting={isImportingBackup}
        onConfirm={handleConfirmImport}
        onCancel={() => {
          if (!isImportingBackup) {
            setPendingImport(null);
          }
        }}
      />

      {isSettingsOpen && (
        <Suspense fallback={null}>
          <EditorSettingsModal
            isOpen={isSettingsOpen}
            uiLanguage={uiLanguage}
            uiTheme={uiTheme}
            onChangeUiLanguage={setUiLanguage}
            onResetUiLanguageToSystem={resetUiLanguageToSystem}
            onChangeUiTheme={setUiTheme}
            onClose={() => setIsSettingsOpen(false)}
          />
        </Suspense>
      )}

      {isAboutOpen && (
        <Suspense fallback={null}>
          <AboutContactModal
            isOpen={isAboutOpen}
            profile={createDefaultAboutProfile(uiLanguage)}
            onClose={() => setIsAboutOpen(false)}
          />
        </Suspense>
      )}

      {isGuideOpen && (
        <Suspense fallback={null}>
          <GuideModal
            isOpen={isGuideOpen}
            onJumpToStep={(step) => setStep(step)}
            onClose={() => setIsGuideOpen(false)}
          />
        </Suspense>
      )}

      {isLegalOpen && (
        <Suspense fallback={null}>
          <LegalModal
            isOpen={isLegalOpen}
            onClose={() => setIsLegalOpen(false)}
          />
        </Suspense>
      )}

      {project && isPlayerOpen && (
        <ErrorBoundary
          scopeLabel="GamePlayerModal"
          resetKeys={[isPlayerOpen, project.selectedSceneId]}
          fallback={({error, reset}) => (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            >
              <div className="w-full max-w-lg rounded-2xl border border-[var(--ui-danger-border)] bg-[var(--ui-surface)] p-6 shadow-2xl">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-danger-soft)] text-[var(--ui-danger-text)]">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <h2 className="font-display text-sm font-bold text-[var(--ui-text)]">
                      GamePlayerModal
                    </h2>
                    <div className="break-words rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 font-studio-mono text-[11px] text-[var(--ui-text-subtle)]">
                      {(() => {
                        const raw = error.message?.trim() || t('notices.idbUnknownError');
                        return raw.length > 240 ? `${raw.slice(0, 240)}…` : raw;
                      })()}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={reset}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('hydrationRecovery.retryBtn')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPlayerOpen(false)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3.5 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('notices.closeAria')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        >
          <Suspense fallback={null}>
            <GamePlayerModal
              isOpen={isPlayerOpen}
              project={project}
              assetMetas={assetMetas}
              assetUrls={assetUrls}
              onEnsureAssetUrls={ensureAssetUrlsBatch}
              onUpdateAudioSettings={updateAudioSettings}
              onClose={() => setIsPlayerOpen(false)}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {project && isAppIdentityOpen && (
        <ErrorBoundary scopeLabel="AppIdentityEditorModal" resetKeys={[isAppIdentityOpen]}>
          <Suspense fallback={null}>
            <AppIdentityEditorModal
              isOpen={isAppIdentityOpen}
              project={project}
              assetMetas={assetMetas}
              assetUrls={assetUrls}
              onEnsureAssetUrls={ensureAssetUrlsBatch}
              onUploadAssetToPool={uploadAssetToPool}
              onUpdateAppIdentity={updateAppIdentity}
              onResetAppIdentity={resetAppIdentity}
              onNotify={showNotice}
              onClose={() => setIsAppIdentityOpen(false)}
            />
          </Suspense>
        </ErrorBoundary>
      )}
      </div>
      </DragAssetProvider>
    </I18nProvider>
  );
}
