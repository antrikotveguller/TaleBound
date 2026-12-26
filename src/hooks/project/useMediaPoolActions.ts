import {useCallback} from 'react';
import type {Dispatch, MutableRefObject, SetStateAction} from 'react';
import {
  classifyIndexedDbError,
  deleteAssetFromDb,
  getAllAssetMetas,
  isQuotaExceededError,
  updateAssetRecordMeta,
  upsertAssetFromFile,
} from '../../db/indexedDb';
import {translate} from '../../i18n/runtime';
import {
  AssetKind,
  AssetMeta,
  MediaProcessingSettings,
  SaveStatus,
  TaleboundProject,
  UiLanguageCode,
  VisualEffectConfig,
  VisualEffectScope,
  VisualEffectTarget,
} from '../../types/project';
import {invalidateProcessedVisualCacheForSource} from '../../utils/ditherCache';
import {cloneVisualEffect} from '../../utils/ditherCatalog';
import {getResolutionSpec} from '../../utils/resolution';
import {
  DEFAULT_MEDIA_FOLDERS,
  getProjectMediaFolders,
  normalizeVirtualFolderPath,
} from '../../utils/virtualFs';
import type {NoticeMessage} from './useProjectPersistence';

interface UseMediaPoolActionsParams {
  project: TaleboundProject | null;
  setProject: Dispatch<SetStateAction<TaleboundProject | null>>;
  setAssetMetas: Dispatch<SetStateAction<AssetMeta[]>>;
  setSaveStatus: Dispatch<SetStateAction<SaveStatus>>;
  showNotice: (type: NoticeMessage['type'], text: string) => void;
  ensureAssetUrl: (assetId: string | null) => Promise<void>;
  revokeAssetUrl: (assetId: string) => void;
  langRef: MutableRefObject<UiLanguageCode>;
}

export function useMediaPoolActions({
  project,
  setProject,
  setAssetMetas,
  setSaveStatus,
  showNotice,
  ensureAssetUrl,
  revokeAssetUrl,
  langRef,
}: UseMediaPoolActionsParams) {
  const updateMediaSettings = useCallback(
    (patch: Partial<MediaProcessingSettings>) => {
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          mediaSettings: {
            ...prev.mediaSettings,
            ...patch,
          },
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const uploadAssetToPool = useCallback(
    async (
      file: File,
      kind: AssetKind,
      options?: {
        pixelArt?: boolean;
        folderPath?: string;
        forceMoveFolder?: boolean;
        disableOptimize?: boolean;
      },
    ): Promise<AssetMeta | null> => {
      try {
        setSaveStatus('saving');
        const resSpec = getResolutionSpec(project?.resolution);
        const {asset, deduplicated, advisory} = await upsertAssetFromFile(file, kind, {
          pixelArt: options?.pixelArt,
          safeOptimizeLargeImages: options?.disableOptimize
            ? false
            : (project?.mediaSettings.safeOptimizeLargeImages ?? false),
          maxDimensionPx: project?.mediaSettings.maxDimensionPx ?? 1920,
          minResolutionWidth: resSpec.width,
          minResolutionHeight: resSpec.height,
        });
        const metas = await getAllAssetMetas();
        setAssetMetas(metas);
        await ensureAssetUrl(asset.assetId);

        if (options?.folderPath) {
          const targetFolder = normalizeVirtualFolderPath(options.folderPath);
          setProject((prev) => {
            if (!prev) return prev;
            const existingFolder = prev.assetFolders?.[asset.assetId];
            if (deduplicated && existingFolder && !options.forceMoveFolder) {
              return prev;
            }
            const currentFolders = getProjectMediaFolders(prev);
            const nextFolders = currentFolders.includes(targetFolder)
              ? currentFolders
              : [...currentFolders, targetFolder];
            return {
              ...prev,
              mediaFolders: nextFolders,
              assetFolders: {
                ...(prev.assetFolders ?? {}),
                [asset.assetId]: targetFolder,
              },
              updatedAt: Date.now(),
            };
          });
        }

        const lang = langRef.current;
        if (deduplicated) {
          showNotice(
            'info',
            translate(lang, 'notices.assetDeduplicated', {fileName: asset.fileName}),
          );
        } else if (advisory) {
          let advisoryText: string;
          if (advisory.code === 'image-optimized') {
            advisoryText = translate(lang, 'notices.imageOptimizedAdvisory', {
              origW: advisory.origW,
              origH: advisory.origH,
              targetW: advisory.targetW,
              targetH: advisory.targetH,
            });
          } else if (advisory.code === 'metadata-not-stripped') {
            advisoryText = translate(lang, 'notices.metadataNotStrippedAdvisory', {
              mimeType: advisory.mimeType,
            });
          } else if (advisory.code === 'metadata-strip-failed') {
            advisoryText = translate(lang, 'notices.metadataStripFailedAdvisory', {
              mimeType: advisory.mimeType,
            });
          } else {
            advisoryText = translate(lang, 'notices.largeWavAdvisory');
          }
          showNotice('info', advisoryText);
        } else {
          showNotice('success', translate(lang, 'notices.assetAdded', {fileName: asset.fileName}));
        }
        return asset;
      } catch (err) {
        setSaveStatus('error');
        if (isQuotaExceededError(err)) {
          showNotice('error', translate(langRef.current, 'notices.quotaExceededError'));
        } else {
          showNotice(
            'error',
            translate(langRef.current, 'notices.assetUploadError', {
              message: err instanceof Error ? err.message : '',
            }),
          );
        }
        return null;
      }
    },
    [
      ensureAssetUrl,
      langRef,
      project?.mediaSettings.maxDimensionPx,
      project?.mediaSettings.safeOptimizeLargeImages,
      project?.resolution,
      setAssetMetas,
      setProject,
      setSaveStatus,
      showNotice,
    ],
  );

  const uploadMediaAsset = useCallback(
    async (
      file: File,
      kind: AssetKind,
      options?: {pixelArt?: boolean; folderPath?: string},
    ): Promise<AssetMeta | null> => {
      const asset = await uploadAssetToPool(file, kind, {
        pixelArt: options?.pixelArt,
        folderPath: options?.folderPath ?? (kind === 'audio' ? 'audio' : 'backgrounds'),
      });
      if (!asset) return null;

      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          mainMenu: {
            ...prev.mainMenu,
            backgroundAssetId:
              kind === 'image' ? asset.assetId : prev.mainMenu.backgroundAssetId,
            musicAssetId: kind === 'audio' ? asset.assetId : prev.mainMenu.musicAssetId,
          },
          updatedAt: Date.now(),
        };
      });

      return asset;
    },
    [setProject, uploadAssetToPool],
  );

  const toggleAssetPixelArt = useCallback(
    async (assetId: string, pixelArt: boolean) => {
      try {
        setSaveStatus('saving');
        const updated = await updateAssetRecordMeta(assetId, {pixelArt});
        if (!updated) return;
        setAssetMetas((prev) => prev.map((m) => (m.assetId === assetId ? updated : m)));
        setSaveStatus('saved');
      } catch (err) {
        setSaveStatus('error');
        if (isQuotaExceededError(err)) {
          showNotice('error', translate(langRef.current, 'notices.quotaExceededError'));
        }
      }
    },
    [langRef, setAssetMetas, setSaveStatus, showNotice],
  );

  const createMediaFolder = useCallback(
    (rawPath: string) => {
      const normalized = normalizeVirtualFolderPath(rawPath);
      if (!normalized) return;
      setProject((prev) => {
        if (!prev) return prev;
        const current = getProjectMediaFolders(prev);
        if (current.includes(normalized)) return prev;
        return {
          ...prev,
          mediaFolders: [...current, normalized],
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const deleteMediaFolder = useCallback(
    (folderPath: string) => {
      const normalized = normalizeVirtualFolderPath(folderPath);
      if ((DEFAULT_MEDIA_FOLDERS as readonly string[]).includes(normalized)) return;
      setProject((prev) => {
        if (!prev) return prev;
        const nextFolders = getProjectMediaFolders(prev).filter((f) => f !== normalized);
        const nextAssetFolders: Record<string, string> = {};
        for (const [assetId, folder] of Object.entries(prev.assetFolders ?? {})) {
          nextAssetFolders[assetId] =
            normalizeVirtualFolderPath(folder) === normalized ? 'misc' : folder;
        }
        return {
          ...prev,
          mediaFolders: nextFolders,
          assetFolders: nextAssetFolders,
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const moveAssetToFolder = useCallback(
    (assetId: string, rawFolderPath: string) => {
      const folderPath = normalizeVirtualFolderPath(rawFolderPath);
      setProject((prev) => {
        if (!prev) return prev;
        const currentFolders = getProjectMediaFolders(prev);
        const nextFolders = currentFolders.includes(folderPath)
          ? currentFolders
          : [...currentFolders, folderPath];
        return {
          ...prev,
          mediaFolders: nextFolders,
          assetFolders: {
            ...(prev.assetFolders ?? {}),
            [assetId]: folderPath,
          },
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const deleteAssetFromPool = useCallback(
    async (assetId: string) => {
      try {
        setSaveStatus('saving');
        await deleteAssetFromDb(assetId);
        revokeAssetUrl(assetId);
        invalidateProcessedVisualCacheForSource(assetId);
        setAssetMetas((prev) => prev.filter((m) => m.assetId !== assetId));
        setProject((prev) => {
          if (!prev) return prev;
          const nextAssetFolders = {...(prev.assetFolders ?? {})};
          delete nextAssetFolders[assetId];
          return {
            ...prev,
            mainMenu: {
              ...prev.mainMenu,
              backgroundAssetId:
                prev.mainMenu.backgroundAssetId === assetId
                  ? null
                  : prev.mainMenu.backgroundAssetId,
              introAssetId:
                prev.mainMenu.introAssetId === assetId ? null : prev.mainMenu.introAssetId,
              musicAssetId:
                prev.mainMenu.musicAssetId === assetId ? null : prev.mainMenu.musicAssetId,
            },
            scenes: prev.scenes.map((scene) => ({
              ...scene,
              backgroundAssetId:
                scene.backgroundAssetId === assetId ? null : scene.backgroundAssetId,
              musicAssetId: scene.musicAssetId === assetId ? null : scene.musicAssetId,
              characters: scene.characters.map((ch) =>
                ch.assetId === assetId ? {...ch, assetId: null} : ch,
              ),
            })),
            assetFolders: nextAssetFolders,
            updatedAt: Date.now(),
          };
        });
        setSaveStatus('saved');
      } catch (err) {
        setSaveStatus('error');
        const classified = classifyIndexedDbError(err, 'Medya silme');
        showNotice(
          'error',
          classified.isQuotaExceeded
            ? translate(langRef.current, 'notices.quotaExceededError')
            : classified.message,
        );
      }
    },
    [langRef, revokeAssetUrl, setAssetMetas, setProject, setSaveStatus, showNotice],
  );

  const applyVisualEffect = useCallback(
    (target: VisualEffectTarget, effect: VisualEffectConfig, scope: VisualEffectScope) => {
      setProject((prev) => {
        if (!prev) return prev;
        const nextEffect = cloneVisualEffect(effect);

        if (scope === 'all-backgrounds') {
          return {
            ...prev,
            mainMenu: {
              ...prev.mainMenu,
              backgroundEffect: cloneVisualEffect(nextEffect),
            },
            scenes: prev.scenes.map((scene) => ({
              ...scene,
              backgroundEffect: cloneVisualEffect(nextEffect),
            })),
            updatedAt: Date.now(),
          };
        }

        if (scope === 'all-characters') {
          return {
            ...prev,
            scenes: prev.scenes.map((scene) => ({
              ...scene,
              characters: scene.characters.map((ch) => ({
                ...ch,
                effect: cloneVisualEffect(nextEffect),
              })),
            })),
            updatedAt: Date.now(),
          };
        }

        if (scope === 'same-asset') {
          let targetAssetId: string | null = null;
          if (target.kind === 'menu-bg') {
            targetAssetId = prev.mainMenu.backgroundAssetId;
          } else if (target.kind === 'scene-bg') {
            targetAssetId =
              prev.scenes.find((s) => s.id === target.sceneId)?.backgroundAssetId ?? null;
          } else {
            const sc = prev.scenes.find((s) => s.id === target.sceneId);
            targetAssetId =
              sc?.characters.find((c) => c.id === target.characterId)?.assetId ?? null;
          }

          if (targetAssetId) {
            return {
              ...prev,
              mainMenu:
                prev.mainMenu.backgroundAssetId === targetAssetId
                  ? {...prev.mainMenu, backgroundEffect: cloneVisualEffect(nextEffect)}
                  : prev.mainMenu,
              scenes: prev.scenes.map((scene) => ({
                ...scene,
                backgroundEffect:
                  scene.backgroundAssetId === targetAssetId
                    ? cloneVisualEffect(nextEffect)
                    : scene.backgroundEffect,
                characters: scene.characters.map((ch) =>
                  ch.assetId === targetAssetId
                    ? {...ch, effect: cloneVisualEffect(nextEffect)}
                    : ch,
                ),
              })),
              updatedAt: Date.now(),
            };
          }
        }

        // 'single' (or 'same-asset' fallback when no assetId is attached)
        if (target.kind === 'menu-bg') {
          return {
            ...prev,
            mainMenu: {
              ...prev.mainMenu,
              backgroundEffect: nextEffect,
            },
            updatedAt: Date.now(),
          };
        }

        if (target.kind === 'scene-bg') {
          return {
            ...prev,
            scenes: prev.scenes.map((scene) =>
              scene.id === target.sceneId ? {...scene, backgroundEffect: nextEffect} : scene,
            ),
            updatedAt: Date.now(),
          };
        }

        return {
          ...prev,
          scenes: prev.scenes.map((scene) => {
            if (scene.id !== target.sceneId) return scene;
            return {
              ...scene,
              characters: scene.characters.map((ch) =>
                ch.id === target.characterId ? {...ch, effect: nextEffect} : ch,
              ),
            };
          }),
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  return {
    updateMediaSettings,
    uploadAssetToPool,
    uploadMediaAsset,
    toggleAssetPixelArt,
    createMediaFolder,
    deleteMediaFolder,
    moveAssetToFolder,
    deleteAssetFromPool,
    applyVisualEffect,
  };
}
