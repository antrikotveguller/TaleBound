import {useCallback, useEffect, useRef, useState} from 'react';
import {createDefaultAboutProfile} from '../data/aboutDefaults';
import {getInitialUiLanguage} from '../i18n/languageDetection';
import {
  AboutContactProfile,
  AppIdentityMetadata,
  AssetMeta,
  ExportPackageMode,
  GameResolutionId,
  MainMenuSettings,
  MenuTranslation,
  PlayerAudioSettings,
  PwaExportConfig,
  SaveStatus,
  TaleboundProject,
  ThemeSettings,
  UiLanguageCode,
  UiThemeId,
  WizardStep,
} from '../types/project';
import {createDefaultAppIdentity} from '../utils/appIdentity';
import {normalizeLangCode} from '../utils/gameLanguages';
import {getSavedUiThemeFromStorage, saveUiThemeToStorage} from '../utils/uiThemes';
import {useAssetUrlCache} from './project/useAssetUrlCache';
import {useLanguageActions} from './project/useLanguageActions';
import {useMediaPoolActions} from './project/useMediaPoolActions';
import {
  MultiTabConflictInfo,
  NoticeMessage,
  useProjectPersistence,
} from './project/useProjectPersistence';
import {useSceneActions} from './project/useSceneActions';

export type {MultiTabConflictInfo, NoticeMessage};

export function useTaleboundProject() {
  const [project, setProject] = useState<TaleboundProject | null>(null);
  const [assetMetas, setAssetMetas] = useState<AssetMeta[]>([]);
  const [isHydrating, setIsHydrating] = useState(true);
  const [hydrationError, setHydrationError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [notice, setNotice] = useState<NoticeMessage | null>(null);

  const mountedRef = useRef<boolean>(true);
  const langRef = useRef<UiLanguageCode>(getInitialUiLanguage());
  const uiThemeRef = useRef<UiThemeId>(getSavedUiThemeFromStorage() ?? 'dark');

  useEffect(() => {
    if (project?.uiLanguage) {
      langRef.current = project.uiLanguage;
    }
  }, [project?.uiLanguage]);

  useEffect(() => {
    if (project?.uiTheme) {
      uiThemeRef.current = project.uiTheme;
      saveUiThemeToStorage(project.uiTheme);
    }
  }, [project?.uiTheme]);

  const showNotice = useCallback((type: NoticeMessage['type'], text: string) => {
    setNotice({type, text});
  }, []);

  const clearNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const assetUrlCache = useAssetUrlCache({
    project,
    mountedRef,
  });

  const persistence = useProjectPersistence({
    project,
    setProject,
    setAssetMetas,
    isHydrating,
    setIsHydrating,
    hydrationError,
    setHydrationError,
    setSaveStatus,
    showNotice,
    ensureAssetUrlsBatch: assetUrlCache.ensureAssetUrlsBatch,
    revokeAllUrls: assetUrlCache.revokeAllUrls,
    mountedRef,
    langRef,
    uiThemeRef,
  });

  const languageActions = useLanguageActions({
    setProject,
    langRef,
  });

  const mediaActions = useMediaPoolActions({
    project,
    setProject,
    setAssetMetas,
    setSaveStatus,
    showNotice,
    ensureAssetUrl: assetUrlCache.ensureAssetUrl,
    revokeAssetUrl: assetUrlCache.revokeAssetUrl,
    langRef,
  });

  const sceneActions = useSceneActions({
    setProject,
  });

  const setStep = useCallback((step: WizardStep) => {
    setProject((prev) => {
      if (!prev || prev.currentStep === step) return prev;
      return {
        ...prev,
        currentStep: step,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const setUiTheme = useCallback((uiTheme: UiThemeId) => {
    uiThemeRef.current = uiTheme;
    saveUiThemeToStorage(uiTheme);
    setProject((prev) => {
      if (!prev || prev.uiTheme === uiTheme) return prev;
      return {
        ...prev,
        uiTheme,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const updateAudioSettings = useCallback((patch: Partial<PlayerAudioSettings>) => {
    setProject((prev) => {
      if (!prev) return prev;
      const nextVolume =
        typeof patch.volume === 'number' && !Number.isNaN(patch.volume)
          ? Math.max(0, Math.min(100, Math.round(patch.volume)))
          : prev.audioSettings.volume;
      return {
        ...prev,
        audioSettings: {
          muted:
            typeof patch.muted === 'boolean' ? patch.muted : prev.audioSettings.muted,
          volume: nextVolume,
        },
        updatedAt: Date.now(),
      };
    });
  }, []);

  const setResolution = useCallback((resolution: GameResolutionId) => {
    setProject((prev) => {
      if (!prev || prev.resolution === resolution) return prev;
      return {
        ...prev,
        resolution,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const updateTheme = useCallback((patch: Partial<ThemeSettings>) => {
    setProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        theme: {
          ...prev.theme,
          ...patch,
        },
        updatedAt: Date.now(),
      };
    });
  }, []);

  const replaceTheme = useCallback((nextTheme: ThemeSettings) => {
    setProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        theme: {...nextTheme},
        updatedAt: Date.now(),
      };
    });
  }, []);

  const updateMainMenu = useCallback((patch: Partial<MainMenuSettings>) => {
    setProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        mainMenu: {
          ...prev.mainMenu,
          ...patch,
        },
        updatedAt: Date.now(),
      };
    });
  }, []);

  const updateMainMenuTranslation = useCallback(
    (langCodeInput: string, patch: Partial<MenuTranslation>) => {
      const code = normalizeLangCode(langCodeInput);
      if (!code) return;
      setProject((prev) => {
        if (!prev) return prev;
        if (code === prev.gameLanguage) {
          return {
            ...prev,
            mainMenu: {
              ...prev.mainMenu,
              ...patch,
            },
            updatedAt: Date.now(),
          };
        }
        const existing = prev.mainMenu.translations?.[code] ?? {};
        const nextEntry: MenuTranslation = {
          ...existing,
          ...patch,
        };
        const nextTranslations = {
          ...(prev.mainMenu.translations ?? {}),
          [code]: nextEntry,
        };
        const hasAnyValue = Object.values(nextEntry).some(
          (v) => typeof v === 'string' && v.trim().length > 0,
        );
        if (!hasAnyValue) {
          delete nextTranslations[code];
        }
        return {
          ...prev,
          mainMenu: {
            ...prev.mainMenu,
            translations:
              Object.keys(nextTranslations).length > 0 ? nextTranslations : undefined,
          },
          updatedAt: Date.now(),
        };
      });
    },
    [],
  );

  const setPreferredExportMode = useCallback((preferredExportMode: ExportPackageMode) => {
    setProject((prev) => {
      if (!prev || prev.preferredExportMode === preferredExportMode) return prev;
      return {
        ...prev,
        preferredExportMode,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const updateAboutProfile = useCallback((patch: Partial<AboutContactProfile>) => {
    setProject((prev) => {
      if (!prev) return prev;
      const base = prev.aboutProfile ?? createDefaultAboutProfile(prev.uiLanguage);
      return {
        ...prev,
        aboutProfile: {
          ...base,
          ...patch,
        },
        updatedAt: Date.now(),
      };
    });
  }, []);

  const resetAboutProfile = useCallback(() => {
    setProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        aboutProfile: createDefaultAboutProfile(prev.uiLanguage),
        updatedAt: Date.now(),
      };
    });
  }, []);

  const updateAppIdentity = useCallback((patch: Partial<AppIdentityMetadata>) => {
    setProject((prev) => {
      if (!prev) return prev;
      const base = prev.appIdentity ?? createDefaultAppIdentity(prev);
      return {
        ...prev,
        appIdentity: {
          ...base,
          ...patch,
          icons: patch.icons ? {...base.icons, ...patch.icons} : base.icons,
          derivedFrom:
            patch.derivedFrom !== undefined
              ? patch.derivedFrom
              : base.derivedFrom,
        },
        updatedAt: Date.now(),
      };
    });
  }, []);

  const resetAppIdentity = useCallback(() => {
    setProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        appIdentity: createDefaultAppIdentity(prev),
        updatedAt: Date.now(),
      };
    });
  }, []);

  const updatePwaConfig = useCallback((pwaConfig: PwaExportConfig) => {
    setProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pwaConfig: {...pwaConfig},
        updatedAt: Date.now(),
      };
    });
  }, []);

  return {
    project,
    assetMetas,
    assetUrls: assetUrlCache.assetUrls,
    isHydrating,
    hydrationError,
    retryHydration: persistence.runHydration,
    downloadFallbackOrCurrentBackup: persistence.downloadFallbackOrCurrentBackup,
    saveStatus,
    notice,
    showNotice,
    clearNotice,
    multiTabConflict: persistence.multiTabConflict,
    isAutosaveLocked: persistence.isAutosaveLocked,
    otherTabsCount: persistence.otherTabsCount,
    reloadFromIndexedDb: persistence.runHydration,
    dismissMultiTabConflict: persistence.dismissMultiTabConflict,
    resolveConflictOverwriteLocal: persistence.resolveConflictOverwriteLocal,
    setStep,
    setUiLanguage: languageActions.setUiLanguage,
    resetUiLanguageToSystem: languageActions.resetUiLanguageToSystem,
    setUiTheme,
    setGameLanguage: languageActions.setGameLanguage,
    setLanguageSwitcherLayout: languageActions.setLanguageSwitcherLayout,
    addAdditionalLanguage: languageActions.addAdditionalLanguage,
    removeAdditionalLanguage: languageActions.removeAdditionalLanguage,
    updateAudioSettings,
    setResolution,
    updateTheme,
    replaceTheme,
    updateMainMenu,
    updateMainMenuTranslation,
    updateMediaSettings: mediaActions.updateMediaSettings,
    uploadAssetToPool: mediaActions.uploadAssetToPool,
    uploadMediaAsset: mediaActions.uploadMediaAsset,
    toggleAssetPixelArt: mediaActions.toggleAssetPixelArt,
    createMediaFolder: mediaActions.createMediaFolder,
    deleteMediaFolder: mediaActions.deleteMediaFolder,
    moveAssetToFolder: mediaActions.moveAssetToFolder,
    deleteAssetFromPool: mediaActions.deleteAssetFromPool,
    selectScene: sceneActions.selectScene,
    addScene: sceneActions.addScene,
    addChildScene: sceneActions.addChildScene,
    duplicateScene: sceneActions.duplicateScene,
    deleteScene: sceneActions.deleteScene,
    moveScene: sceneActions.moveScene,
    updateScene: sceneActions.updateScene,
    updateSceneTranslation: sceneActions.updateSceneTranslation,
    addSceneCharacter: sceneActions.addSceneCharacter,
    updateSceneCharacter: sceneActions.updateSceneCharacter,
    removeSceneCharacter: sceneActions.removeSceneCharacter,
    addStageLocation: sceneActions.addStageLocation,
    updateStageLocation: sceneActions.updateStageLocation,
    deleteStageLocation: sceneActions.deleteStageLocation,
    applyVisualEffect: mediaActions.applyVisualEffect,
    setPreferredExportMode,
    updateAboutProfile,
    resetAboutProfile,
    updateAppIdentity,
    resetAppIdentity,
    updatePwaConfig,
    exportProjectJson: persistence.exportProjectJson,
    inspectImportFile: persistence.inspectImportFile,
    importInspectedBackup: persistence.importInspectedBackup,
    importProjectJson: persistence.importProjectJson,
    startNewProject: persistence.startNewProject,
    ensureAssetUrl: assetUrlCache.ensureAssetUrl,
    ensureAssetUrlsBatch: assetUrlCache.ensureAssetUrlsBatch,
  };
}
