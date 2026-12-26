import {useCallback, useEffect, useRef, useState} from 'react';
import type {Dispatch, MutableRefObject, SetStateAction} from 'react';
import {
  classifyIndexedDbError,
  exportProjectZipBackup,
  importProjectBackup,
  inspectBackupFileForImport,
  isRevisionConflictError,
  loadProject,
  loadProjectWithAssetMetas,
  ProjectBackupInspection,
  requestPersistentStorage,
  resetWorkspaceStorage,
  saveProject,
} from '../../db/indexedDb';
import {createDefaultProject} from '../../data/genreTemplates';
import {translate} from '../../i18n/runtime';
import {getInitialUiLanguage} from '../../i18n/languageDetection';
import {
  AssetMeta,
  SaveStatus,
  TaleboundProject,
  UiLanguageCode,
  UiThemeId,
} from '../../types/project';
import {clearProcessedVisualCache} from '../../utils/ditherCache';
import {triggerBlobDownload} from '../../utils/download';
import {normalizeProjectRevision} from '../../utils/projectValidation';
import {
  broadcastTabSync,
  subscribeStudioTabSync,
  TabSyncReason,
} from '../../utils/tabSync';
import {getSavedUiThemeFromStorage, saveUiThemeToStorage} from '../../utils/uiThemes';
import {collectVisibleProjectAssetIds} from '../../utils/virtualFs';

export interface NoticeMessage {
  type: 'info' | 'success' | 'error';
  text: string;
}

export interface MultiTabConflictInfo {
  reason: TabSyncReason;
  updatedAt?: number;
  localRevision?: number;
  remoteRevision?: number;
}

interface UseProjectPersistenceParams {
  project: TaleboundProject | null;
  setProject: Dispatch<SetStateAction<TaleboundProject | null>>;
  setAssetMetas: Dispatch<SetStateAction<AssetMeta[]>>;
  isHydrating: boolean;
  setIsHydrating: Dispatch<SetStateAction<boolean>>;
  hydrationError: string | null;
  setHydrationError: Dispatch<SetStateAction<string | null>>;
  setSaveStatus: Dispatch<SetStateAction<SaveStatus>>;
  showNotice: (type: NoticeMessage['type'], text: string) => void;
  ensureAssetUrlsBatch: (assetIds: (string | null | undefined)[]) => Promise<void>;
  revokeAllUrls: () => void;
  mountedRef: MutableRefObject<boolean>;
  langRef: MutableRefObject<UiLanguageCode>;
  uiThemeRef: MutableRefObject<UiThemeId>;
}

export function useProjectPersistence({
  project,
  setProject,
  setAssetMetas,
  isHydrating,
  setIsHydrating,
  hydrationError,
  setHydrationError,
  setSaveStatus,
  showNotice,
  ensureAssetUrlsBatch,
  revokeAllUrls,
  mountedRef,
  langRef,
  uiThemeRef,
}: UseProjectPersistenceParams) {
  const [multiTabConflict, setMultiTabConflict] = useState<MultiTabConflictInfo | null>(null);
  const [isAutosaveLocked, setIsAutosaveLocked] = useState<boolean>(false);
  const [otherTabsCount, setOtherTabsCount] = useState<number>(0);

  const peerTabsRef = useRef<Set<string>>(new Set());
  const saveTimerRef = useRef<number | null>(null);
  const saveEpochRef = useRef<number>(0);
  const hydrationAttemptRef = useRef<number>(0);
  const autosaveLockedRef = useRef<boolean>(false);
  const expectedRevisionRef = useRef<number | null>(null);
  const pendingSaveRef = useRef<{project: TaleboundProject; epoch: number} | null>(null);
  const skipNextAutoSaveRef = useRef(true);
  const skipAutoSaveSnapshotRef = useRef<TaleboundProject | null>(null);

  const setAutosaveLocked = useCallback((locked: boolean) => {
    autosaveLockedRef.current = locked;
    setIsAutosaveLocked(locked);
  }, []);

  const dismissMultiTabConflict = useCallback(() => {
    setMultiTabConflict(null);
  }, []);

  const cancelPendingSaveAndBumpEpoch = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingSaveRef.current = null;
    saveEpochRef.current += 1;
    return saveEpochRef.current;
  }, []);

  const persistSnapshotWithEpoch = useCallback(
    async (snapshot: TaleboundProject, epoch: number) => {
      if (autosaveLockedRef.current || epoch !== saveEpochRef.current) {
        return;
      }
      try {
        const expectedRevision =
          expectedRevisionRef.current ??
          (typeof snapshot.revision === 'number' ? snapshot.revision : undefined);
        const saved = await saveProject(snapshot, {expectedRevision});
        const savedRevision = normalizeProjectRevision(saved.revision, 1);
        // Always notify peer tabs once IndexedDB commits, even if this tab is unloading.
        broadcastTabSync('db-updated', {
          reason: 'save',
          updatedAt: saved.updatedAt,
          revision: savedRevision,
        });
        if (mountedRef.current && epoch === saveEpochRef.current && !autosaveLockedRef.current) {
          expectedRevisionRef.current = savedRevision;
          setSaveStatus('saved');
        }
      } catch (err) {
        if (!mountedRef.current || epoch !== saveEpochRef.current) {
          return;
        }
        if (isRevisionConflictError(err)) {
          setAutosaveLocked(true);
          cancelPendingSaveAndBumpEpoch();
          setSaveStatus('error');
          setMultiTabConflict({
            reason: 'save',
            updatedAt: Date.now(),
            localRevision: err.expectedRevision ?? expectedRevisionRef.current ?? undefined,
            remoteRevision: err.actualRevision,
          });
          showNotice('error', translate(langRef.current, 'multiTab.conflictTitle'));
          return;
        }

        const classified = classifyIndexedDbError(err, 'Otomatik kayıt');
        setSaveStatus('error');
        if (classified.isQuotaExceeded) {
          showNotice('error', translate(langRef.current, 'notices.quotaExceededError'));
        } else {
          showNotice(
            'error',
            translate(langRef.current, 'notices.saveWriteError', {
              message: classified.message,
            }),
          );
        }
      }
    },
    [cancelPendingSaveAndBumpEpoch, langRef, mountedRef, setAutosaveLocked, setSaveStatus, showNotice],
  );

  const flushPendingSave = useCallback(() => {
    if (autosaveLockedRef.current) return;
    const pending = pendingSaveRef.current;
    if (!pending) return;

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingSaveRef.current = null;

    if (pending.epoch !== saveEpochRef.current) return;
    void persistSnapshotWithEpoch(pending.project, pending.epoch);
  }, [persistSnapshotWithEpoch]);

  const runHydration = useCallback(async () => {
    const attemptId = ++hydrationAttemptRef.current;
    cancelPendingSaveAndBumpEpoch();
    setIsHydrating(true);
    setHydrationError(null);

    try {
      const {project: stored, assetMetas: metas} = await loadProjectWithAssetMetas();
      const initialLang = getInitialUiLanguage();
      const savedTheme = getSavedUiThemeFromStorage();
      let initial =
        stored ?? createDefaultProject(initialLang, savedTheme ?? 'dark');

      if (!stored) {
        try {
          initial = await saveProject(initial, {expectedRevision: 0});
        } catch (seedErr) {
          if (isRevisionConflictError(seedErr)) {
            const concurrentProject = await loadProject();
            if (concurrentProject) {
              initial = concurrentProject;
            } else {
              throw seedErr;
            }
          } else {
            throw seedErr;
          }
        }
      }

      if (!mountedRef.current || attemptId !== hydrationAttemptRef.current) return;

      cancelPendingSaveAndBumpEpoch();
      setAutosaveLocked(false);
      expectedRevisionRef.current = normalizeProjectRevision(initial.revision, 1);
      langRef.current = initial.uiLanguage;
      uiThemeRef.current = initial.uiTheme;
      saveUiThemeToStorage(initial.uiTheme);
      skipNextAutoSaveRef.current = true;
      setHydrationError(null);
      setMultiTabConflict(null);
      setProject(initial);
      setAssetMetas(metas);
      setSaveStatus('saved');

      void ensureAssetUrlsBatch(collectVisibleProjectAssetIds(initial));
    } catch (err) {
      if (!mountedRef.current || attemptId !== hydrationAttemptRef.current) return;

      cancelPendingSaveAndBumpEpoch();
      setAutosaveLocked(true);
      setProject(null);
      const classified = classifyIndexedDbError(err, 'Tarayıcı veritabanı yükleme');
      const errMsg =
        classified.message || translate(langRef.current, 'notices.idbUnknownError');
      setHydrationError(errMsg);
      setSaveStatus('error');
      showNotice(
        'error',
        translate(langRef.current, 'notices.idbLoadError', {
          message: errMsg,
        }),
      );
    } finally {
      if (mountedRef.current && attemptId === hydrationAttemptRef.current) {
        setIsHydrating(false);
      }
    }
  }, [
    cancelPendingSaveAndBumpEpoch,
    ensureAssetUrlsBatch,
    langRef,
    mountedRef,
    setAssetMetas,
    setAutosaveLocked,
    setHydrationError,
    setIsHydrating,
    setProject,
    setSaveStatus,
    showNotice,
    uiThemeRef,
  ]);

  const resolveConflictOverwriteLocal = useCallback(async () => {
    if (!project) return false;
    const snapshot = project;
    cancelPendingSaveAndBumpEpoch();
    try {
      setSaveStatus('saving');
      const saved = await saveProject(snapshot, {forceOverwrite: true});
      if (!mountedRef.current) return false;
      const savedRevision = normalizeProjectRevision(saved.revision, 1);
      expectedRevisionRef.current = savedRevision;
      setAutosaveLocked(false);
      setMultiTabConflict(null);
      const syncedProject: TaleboundProject = {
        ...snapshot,
        revision: savedRevision,
        updatedAt: saved.updatedAt,
      };
      skipAutoSaveSnapshotRef.current = syncedProject;
      setProject((prev) => {
        if (!prev) return prev;
        if (prev === snapshot) {
          return syncedProject;
        }
        return {...prev, revision: savedRevision, updatedAt: saved.updatedAt};
      });
      setSaveStatus('saved');
      broadcastTabSync('db-updated', {
        reason: 'save',
        updatedAt: saved.updatedAt,
        revision: savedRevision,
      });
      return true;
    } catch (err) {
      if (!mountedRef.current) return false;
      const classified = classifyIndexedDbError(err, 'Proje üzerine yazma');
      setSaveStatus('error');
      showNotice(
        'error',
        classified.isQuotaExceeded
          ? translate(langRef.current, 'notices.quotaExceededError')
          : translate(langRef.current, 'notices.saveWriteError', {
              message: classified.message,
            }),
      );
      return false;
    }
  }, [cancelPendingSaveAndBumpEpoch, langRef, mountedRef, project, setAutosaveLocked, setProject, setSaveStatus, showNotice]);

  // Hydrate from IndexedDB and request persistent storage on initial mount
  useEffect(() => {
    mountedRef.current = true;
    void runHydration();
    void requestPersistentStorage();

    return () => {
      mountedRef.current = false;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      pendingSaveRef.current = null;
      revokeAllUrls();
      clearProcessedVisualCache();
    };
  }, [mountedRef, runHydration, revokeAllUrls]);

  // Subscribe to multi-tab studio presence & DB update notifications
  useEffect(() => {
    const unsubscribe = subscribeStudioTabSync((msg) => {
      if (!mountedRef.current) return;
      if (msg.type === 'hello') {
        peerTabsRef.current.add(msg.tabId);
        setOtherTabsCount(peerTabsRef.current.size);
        broadcastTabSync('ack');
      } else if (msg.type === 'ack') {
        peerTabsRef.current.add(msg.tabId);
        setOtherTabsCount(peerTabsRef.current.size);
      } else if (msg.type === 'bye') {
        peerTabsRef.current.delete(msg.tabId);
        setOtherTabsCount(peerTabsRef.current.size);
      } else if (msg.type === 'db-updated') {
        peerTabsRef.current.add(msg.tabId);
        setOtherTabsCount(peerTabsRef.current.size);

        if (
          typeof msg.revision === 'number' &&
          expectedRevisionRef.current !== null &&
          msg.revision <= expectedRevisionRef.current
        ) {
          return;
        }

        // Immediately pause autosave in this stale tab so it cannot silently
        // overwrite newer data written in another tab before conflict resolution.
        setAutosaveLocked(true);
        cancelPendingSaveAndBumpEpoch();
        setSaveStatus('error');
        setMultiTabConflict({
          reason: msg.reason ?? 'save',
          updatedAt: msg.updatedAt,
          localRevision: expectedRevisionRef.current ?? undefined,
          remoteRevision: msg.revision,
        });
      }
    });
    return () => {
      unsubscribe();
      peerTabsRef.current.clear();
    };
  }, [cancelPendingSaveAndBumpEpoch, mountedRef, setAutosaveLocked, setSaveStatus]);

  // Flush pending debounced writes before backgrounding or page unload
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSave();
      }
    };
    const handlePageHide = () => {
      flushPendingSave();
    };
    const handleBeforeUnload = () => {
      flushPendingSave();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [flushPendingSave]);

  // Persist project changes automatically to IndexedDB (only when unlocked & epoch-matched)
  useEffect(() => {
    if (!project || isHydrating || hydrationError || autosaveLockedRef.current) return;

    const matchedResolvedSnapshot = skipAutoSaveSnapshotRef.current === project;
    skipAutoSaveSnapshotRef.current = null;
    if (skipNextAutoSaveRef.current || matchedResolvedSnapshot) {
      skipNextAutoSaveRef.current = false;
      return;
    }

    const scheduledEpoch = saveEpochRef.current;
    const snapshot = project;
    setSaveStatus('saving');

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    pendingSaveRef.current = {project: snapshot, epoch: scheduledEpoch};

    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      const pending = pendingSaveRef.current;
      pendingSaveRef.current = null;
      if (!pending || pending.epoch !== saveEpochRef.current || autosaveLockedRef.current) {
        return;
      }
      void persistSnapshotWithEpoch(pending.project, pending.epoch);
    }, 180);
  }, [project, isHydrating, hydrationError, persistSnapshotWithEpoch, setSaveStatus]);

  const exportProjectJson = useCallback(async (): Promise<boolean> => {
    if (!project) return false;
    try {
      const {blob, fileName} = await exportProjectZipBackup(project);
      triggerBlobDownload(blob, fileName);
      showNotice('success', translate(langRef.current, 'notices.jsonExportSuccess'));
      return true;
    } catch (err) {
      const classified = classifyIndexedDbError(err, 'Yedek dışa aktarma');
      showNotice(
        'error',
        translate(langRef.current, 'notices.jsonExportError', {
          message: classified.message,
        }),
      );
      return false;
    }
  }, [langRef, project, showNotice]);

  const downloadFallbackOrCurrentBackup = useCallback(async () => {
    try {
      let backupProject: TaleboundProject | null = project;

      if (backupProject) {
        try {
          const {blob, fileName} = await exportProjectZipBackup(backupProject);
          triggerBlobDownload(blob, fileName);
          showNotice('success', translate(langRef.current, 'notices.jsonExportSuccess'));
          return;
        } catch {
          // Fall through to project-only ZIP backup without touching IndexedDB
        }
      } else {
        try {
          backupProject = await loadProject();
        } catch {
          backupProject = null;
        }
        if (backupProject) {
          try {
            const {blob, fileName} = await exportProjectZipBackup(backupProject);
            triggerBlobDownload(blob, fileName);
            showNotice('success', translate(langRef.current, 'notices.jsonExportSuccess'));
            return;
          } catch {
            // Fall through to project-only ZIP backup without touching IndexedDB
          }
        }
      }

      const safeProject = backupProject ?? createDefaultProject(langRef.current, uiThemeRef.current);
      const {blob, fileName} = await exportProjectZipBackup(safeProject, {
        includeAssetsFromDb: false,
        fallbackBaseName: backupProject ? undefined : 'talebound-varsayilan-yedek',
      });
      triggerBlobDownload(blob, fileName);
      showNotice('info', translate(langRef.current, 'notices.fallbackBackupDownloaded'));
    } catch (err) {
      showNotice(
        'error',
        translate(langRef.current, 'notices.jsonExportError', {
          message: err instanceof Error ? err.message : '',
        }),
      );
    }
  }, [langRef, project, showNotice, uiThemeRef]);

  const inspectImportFile = useCallback(
    async (file: File): Promise<ProjectBackupInspection | null> => {
      try {
        return await inspectBackupFileForImport(file);
      } catch (err) {
        showNotice(
          'error',
          translate(langRef.current, 'notices.jsonImportError', {
            message: err instanceof Error ? err.message : '',
          }),
        );
        return null;
      }
    },
    [langRef, showNotice],
  );

  const importInspectedBackup = useCallback(
    async (inspection: ProjectBackupInspection): Promise<boolean> => {
      cancelPendingSaveAndBumpEpoch();
      try {
        setSaveStatus('saving');
        const expectedRevision = expectedRevisionRef.current ?? undefined;
        const {project: restored, assetMetas: nextMetas} = await importProjectBackup(
          inspection,
          expectedRevision !== undefined ? {expectedRevision} : undefined,
        );

        const restoredRevision = normalizeProjectRevision(restored.revision, 1);
        broadcastTabSync('db-updated', {
          reason: 'import',
          updatedAt: restored.updatedAt,
          revision: restoredRevision,
        });

        if (!mountedRef.current) return true;

        cancelPendingSaveAndBumpEpoch();
        setAutosaveLocked(false);
        expectedRevisionRef.current = restoredRevision;
        revokeAllUrls();
        clearProcessedVisualCache();
        skipNextAutoSaveRef.current = true;
        langRef.current = restored.uiLanguage;
        uiThemeRef.current = restored.uiTheme;
        saveUiThemeToStorage(restored.uiTheme);
        setHydrationError(null);
        setMultiTabConflict(null);
        setProject(restored);
        setAssetMetas(nextMetas);
        setSaveStatus('saved');

        void ensureAssetUrlsBatch(collectVisibleProjectAssetIds(restored));

        showNotice('success', translate(restored.uiLanguage, 'notices.jsonImportSuccess'));
        return true;
      } catch (err) {
        if (!mountedRef.current) return false;
        if (isRevisionConflictError(err)) {
          setAutosaveLocked(true);
          cancelPendingSaveAndBumpEpoch();
          setSaveStatus('error');
          setMultiTabConflict({
            reason: 'import',
            updatedAt: Date.now(),
            localRevision: err.expectedRevision ?? expectedRevisionRef.current ?? undefined,
            remoteRevision: err.actualRevision,
          });
          showNotice('error', translate(langRef.current, 'multiTab.conflictTitle'));
          return false;
        }
        const classified = classifyIndexedDbError(err, 'Yedek içe aktarma');
        setSaveStatus('error');
        if (classified.isQuotaExceeded) {
          showNotice('error', translate(langRef.current, 'notices.quotaExceededError'));
        } else {
          showNotice(
            'error',
            translate(langRef.current, 'notices.jsonImportError', {
              message: classified.message,
            }),
          );
        }
        return false;
      }
    },
    [
      cancelPendingSaveAndBumpEpoch,
      ensureAssetUrlsBatch,
      langRef,
      revokeAllUrls,
      setAssetMetas,
      setAutosaveLocked,
      setHydrationError,
      setProject,
      setSaveStatus,
      showNotice,
      uiThemeRef,
    ],
  );

  const importProjectJson = useCallback(
    async (file: File): Promise<boolean> => {
      const inspection = await inspectImportFile(file);
      if (!inspection) return false;
      return importInspectedBackup(inspection);
    },
    [importInspectedBackup, inspectImportFile],
  );

  const startNewProject = useCallback(async () => {
    cancelPendingSaveAndBumpEpoch();
    try {
      setSaveStatus('saving');
      const activeLang = langRef.current;
      const activeUiTheme = uiThemeRef.current;
      const fresh = await resetWorkspaceStorage(createDefaultProject(activeLang, activeUiTheme));
      const freshRevision = normalizeProjectRevision(fresh.revision, 1);
      broadcastTabSync('db-updated', {
        reason: 'reset',
        updatedAt: fresh.updatedAt,
        revision: freshRevision,
      });

      if (!mountedRef.current) return;

      cancelPendingSaveAndBumpEpoch();
      setAutosaveLocked(false);
      expectedRevisionRef.current = freshRevision;
      // Only release active object URLs & processed visual cache after DB reset commits cleanly.
      revokeAllUrls();
      clearProcessedVisualCache();
      skipNextAutoSaveRef.current = true;
      saveUiThemeToStorage(fresh.uiTheme);
      setHydrationError(null);
      setMultiTabConflict(null);
      setProject(fresh);
      setAssetMetas([]);
      setSaveStatus('saved');
      showNotice('info', translate(activeLang, 'notices.newProjectCreated'));
    } catch (err) {
      if (!mountedRef.current) return;
      const classified = classifyIndexedDbError(err, 'Yeni proje oluşturma');
      setSaveStatus('error');
      if (classified.isQuotaExceeded) {
        showNotice('error', translate(langRef.current, 'notices.quotaExceededError'));
      } else {
        showNotice(
          'error',
          translate(langRef.current, 'notices.newProjectError', {
            message: classified.message,
          }),
        );
      }
    }
  }, [
    cancelPendingSaveAndBumpEpoch,
    langRef,
    mountedRef,
    revokeAllUrls,
    setAssetMetas,
    setAutosaveLocked,
    setHydrationError,
    setProject,
    setSaveStatus,
    showNotice,
    uiThemeRef,
  ]);

  return {
    runHydration,
    multiTabConflict,
    isAutosaveLocked,
    otherTabsCount,
    dismissMultiTabConflict,
    resolveConflictOverwriteLocal,
    exportProjectJson,
    downloadFallbackOrCurrentBackup,
    inspectImportFile,
    importInspectedBackup,
    importProjectJson,
    startNewProject,
  };
}
