import {useCallback} from 'react';
import type {Dispatch, SetStateAction} from 'react';
import {
  createDefaultCharacter,
  createDefaultScene,
  createLocalId,
} from '../../data/genreTemplates';
import {
  SceneCharacter,
  SceneChoice,
  SceneItem,
  SceneTranslation,
  StageLocation,
  TaleboundProject,
} from '../../types/project';
import {translate} from '../../i18n/runtime';
import {getInitialUiLanguage, isValidUiLanguage} from '../../i18n/languageDetection';
import {normalizeLangCode} from '../../utils/gameLanguages';
import {normalizeLocationPath} from '../../utils/virtualFs';

function resolveActiveUiLanguage() {
  if (typeof document !== 'undefined') {
    const attrLang = document.documentElement.lang;
    if (isValidUiLanguage(attrLang)) {
      return attrLang;
    }
  }
  return getInitialUiLanguage();
}

interface UseSceneActionsParams {
  setProject: Dispatch<SetStateAction<TaleboundProject | null>>;
}

export function useSceneActions({setProject}: UseSceneActionsParams) {
  const selectScene = useCallback(
    (sceneId: string) => {
      setProject((prev) => {
        if (!prev || prev.selectedSceneId === sceneId) return prev;
        return {
          ...prev,
          selectedSceneId: sceneId,
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const addScene = useCallback(() => {
    setProject((prev) => {
      if (!prev) return prev;
      const nextScene = createDefaultScene(prev.scenes.length + 1, prev.uiLanguage);
      return {
        ...prev,
        scenes: [...prev.scenes, nextScene],
        selectedSceneId: nextScene.id,
        updatedAt: Date.now(),
      };
    });
  }, [setProject]);

  const addChildScene = useCallback(
    (parentSceneId: string, choiceLabel?: string, targetChoiceId?: string): string | null => {
      const childId = createLocalId('scene');
      setProject((prev) => {
        if (!prev) return prev;
        const parentIdx = prev.scenes.findIndex((s) => s.id === parentSceneId);
        if (parentIdx === -1) return prev;
        const parent = prev.scenes[parentIdx];
        const existingChildrenCount = prev.scenes.filter((s) => s.parentId === parentSceneId).length;
        const base = createDefaultScene(prev.scenes.length + 1, prev.uiLanguage);
        const childTitle = '';
        const labelText = choiceLabel?.trim() || '';

        const parentPos = parent.nodePosition ?? {
          x: 60 + parentIdx * 240,
          y: 60,
        };
        const childScene: SceneItem = {
          ...base,
          id: childId,
          title: childTitle,
          parentId: parentSceneId,
          backgroundAssetId: parent.backgroundAssetId,
          nodePosition: {
            x: parentPos.x + 260,
            y: parentPos.y + existingChildrenCount * 150,
          },
        };

        const updatedScenes = prev.scenes.map((s) => {
          if (s.id !== parentSceneId) return s;
          if (targetChoiceId) {
            return {
              ...s,
              choices: (s.choices ?? []).map((c) =>
                c.id === targetChoiceId ? {...c, targetSceneId: childId} : c,
              ),
            };
          }
          if (labelText.length > 0) {
            const nextChoice: SceneChoice = {
              id: createLocalId('choice'),
              label: labelText,
              targetSceneId: childId,
            };
            return {
              ...s,
              choices: [...(s.choices ?? []), nextChoice],
            };
          }
          // When adding a child scene without a choice label (e.g. "+ Alt Sahne" in Flow/Node view),
          // link sequentially via nextSceneId if unset rather than injecting an invisible/blank choice
          // that causes "1" ghost buttons at runtime.
          if ((s.choices?.length ?? 0) === 0 && !s.nextSceneId) {
            return {
              ...s,
              nextSceneId: childId,
            };
          }
          return s;
        });
        updatedScenes.splice(parentIdx + 1 + existingChildrenCount, 0, childScene);

        return {
          ...prev,
          scenes: updatedScenes,
          selectedSceneId: childId,
          updatedAt: Date.now(),
        };
      });
      return childId;
    },
    [setProject],
  );

  const duplicateScene = useCallback(
    (sceneId: string) => {
      setProject((prev) => {
        if (!prev) return prev;
        const idx = prev.scenes.findIndex((s) => s.id === sceneId);
        if (idx === -1) return prev;
        const source = prev.scenes[idx];
        const copyLabel =
          prev.uiLanguage === 'tr'
            ? 'Kopya'
            : prev.uiLanguage === 'es'
              ? 'Copia'
              : prev.uiLanguage === 'ja'
                ? 'コピー'
                : prev.uiLanguage === 'fr'
                  ? 'Copie'
                  : 'Copy';
        const copiedTranslations: Record<string, SceneTranslation> | undefined = source.translations
          ? Object.fromEntries(
              Object.entries(source.translations).map(([code, tr]) => [code, {...tr}]),
            )
          : undefined;
        const copy: SceneItem = {
          ...source,
          id: createLocalId('scene'),
          title: source.title.trim() ? `${source.title} (${copyLabel})` : '',
          translations: copiedTranslations,
          variableEffects: source.variableEffects?.map((eff) => ({...eff})),
          choices: source.choices?.map((ch) => ({
            ...ch,
            id: createLocalId('choice'),
            translations: ch.translations ? {...ch.translations} : undefined,
            condition: ch.condition ? {...ch.condition} : undefined,
            variableEffects: ch.variableEffects?.map((eff) => ({...eff})),
          })),
          nodePosition: source.nodePosition
            ? {x: source.nodePosition.x + 40, y: source.nodePosition.y + 40}
            : undefined,
          characters: source.characters.map((ch) => ({
            ...ch,
            id: createLocalId('char'),
          })),
        };
        const nextScenes = [...prev.scenes];
        nextScenes.splice(idx + 1, 0, copy);
        return {
          ...prev,
          scenes: nextScenes,
          selectedSceneId: copy.id,
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const deleteScene = useCallback(
    (sceneId: string) => {
      setProject((prev) => {
        if (!prev) return prev;
        if (prev.scenes.length <= 1) return prev;
        const idx = prev.scenes.findIndex((s) => s.id === sceneId);
        if (idx === -1) return prev;
        const deleted = prev.scenes[idx];
        const nextScenes = prev.scenes
          .filter((s) => s.id !== sceneId)
          .map((s) => {
            const nextParentId =
              s.parentId === sceneId ? (deleted.parentId ?? null) : s.parentId;
            const nextNextSceneId = s.nextSceneId === sceneId ? null : s.nextSceneId;
            const nextChoices = s.choices
              ? s.choices.map((ch) =>
                  ch.targetSceneId === sceneId ? {...ch, targetSceneId: null} : ch,
                )
              : undefined;
            return {
              ...s,
              parentId: nextParentId,
              nextSceneId: nextNextSceneId,
              choices: nextChoices,
            };
          });
        let nextSelected = prev.selectedSceneId;
        if (prev.selectedSceneId === sceneId) {
          const fallback = nextScenes[Math.min(idx, nextScenes.length - 1)];
          nextSelected = fallback ? fallback.id : null;
        }
        return {
          ...prev,
          scenes: nextScenes,
          selectedSceneId: nextSelected,
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const moveScene = useCallback(
    (sceneId: string, direction: 'up' | 'down') => {
      setProject((prev) => {
        if (!prev) return prev;
        const idx = prev.scenes.findIndex((s) => s.id === sceneId);
        if (idx === -1) return prev;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= prev.scenes.length) return prev;
        const nextScenes = [...prev.scenes];
        const [moved] = nextScenes.splice(idx, 1);
        nextScenes.splice(targetIdx, 0, moved);
        return {
          ...prev,
          scenes: nextScenes,
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const updateScene = useCallback(
    (sceneId: string, patch: Partial<SceneItem>) => {
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          scenes: prev.scenes.map((scene) =>
            scene.id === sceneId ? {...scene, ...patch} : scene,
          ),
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const updateSceneTranslation = useCallback(
    (sceneId: string, langCode: string, patch: Partial<SceneTranslation>) => {
      const code = normalizeLangCode(langCode);
      if (!code) return;
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          scenes: prev.scenes.map((scene) => {
            if (scene.id !== sceneId) return scene;
            const current = scene.translations?.[code] ?? {
              speakerName: '',
              dialogueText: '',
            };
            const nextEntry: SceneTranslation = {
              speakerName:
                typeof patch.speakerName === 'string'
                  ? patch.speakerName
                  : current.speakerName,
              dialogueText:
                typeof patch.dialogueText === 'string'
                  ? patch.dialogueText
                  : current.dialogueText,
            };
            return {
              ...scene,
              translations: {
                ...(scene.translations ?? {}),
                [code]: nextEntry,
              },
            };
          }),
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const addSceneCharacter = useCallback(
    (sceneId: string): string | null => {
      const newId = createLocalId('char');
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          scenes: prev.scenes.map((scene) => {
            if (scene.id !== sceneId) return scene;
            const nextChar: SceneCharacter = {
              ...createDefaultCharacter(scene.characters.length + 1, prev.uiLanguage),
              id: newId,
            };
            return {
              ...scene,
              characters: [...scene.characters, nextChar],
            };
          }),
          updatedAt: Date.now(),
        };
      });
      return newId;
    },
    [setProject],
  );

  const updateSceneCharacter = useCallback(
    (sceneId: string, characterId: string, patch: Partial<SceneCharacter>) => {
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          scenes: prev.scenes.map((scene) => {
            if (scene.id !== sceneId) return scene;
            return {
              ...scene,
              characters: scene.characters.map((ch) =>
                ch.id === characterId ? {...ch, ...patch} : ch,
              ),
            };
          }),
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const removeSceneCharacter = useCallback(
    (sceneId: string, characterId: string) => {
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          scenes: prev.scenes.map((scene) => {
            if (scene.id !== sceneId) return scene;
            return {
              ...scene,
              characters: scene.characters.filter((ch) => ch.id !== characterId),
            };
          }),
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const addStageLocation = useCallback(
    (labelInput: string, pathInput: string, x: number, y: number): StageLocation => {
      const label = labelInput.trim() || translate(resolveActiveUiLanguage(), 'locations.customLabel');
      const path = normalizeLocationPath(pathInput || label);
      const nextLoc: StageLocation = {
        id: createLocalId('loc'),
        path,
        label,
        x: Math.max(0, Math.min(100, Math.round(x))),
        y: Math.max(0, Math.min(100, Math.round(y))),
        isBuiltIn: false,
      };
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          locations: [...(prev.locations ?? []), nextLoc],
          updatedAt: Date.now(),
        };
      });
      return nextLoc;
    },
    [setProject],
  );

  const updateStageLocation = useCallback(
    (locationId: string, patch: Partial<StageLocation>) => {
      setProject((prev) => {
        if (!prev) return prev;
        const nextLocations = (prev.locations ?? []).map((loc) => {
          if (loc.id !== locationId) return loc;
          return {
            ...loc,
            ...patch,
            path: patch.path ? normalizeLocationPath(patch.path) : loc.path,
            x:
              typeof patch.x === 'number'
                ? Math.max(0, Math.min(100, Math.round(patch.x)))
                : loc.x,
            y:
              typeof patch.y === 'number'
                ? Math.max(0, Math.min(100, Math.round(patch.y)))
                : loc.y,
          };
        });
        const updatedLoc = nextLocations.find((l) => l.id === locationId);
        const nextScenes =
          updatedLoc && (typeof patch.x === 'number' || typeof patch.y === 'number')
            ? prev.scenes.map((scene) => ({
                ...scene,
                characters: scene.characters.map((ch) => ({
                  ...ch,
                  startX: ch.startLocationId === locationId ? updatedLoc.x : ch.startX,
                  startY: ch.startLocationId === locationId ? updatedLoc.y : ch.startY,
                  endX: ch.endLocationId === locationId ? updatedLoc.x : ch.endX,
                  endY: ch.endLocationId === locationId ? updatedLoc.y : ch.endY,
                })),
              }))
            : prev.scenes;

        return {
          ...prev,
          locations: nextLocations,
          scenes: nextScenes,
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const deleteStageLocation = useCallback(
    (locationId: string) => {
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          locations: (prev.locations ?? []).filter((loc) => loc.id !== locationId),
          scenes: prev.scenes.map((scene) => ({
            ...scene,
            characters: scene.characters.map((ch) => ({
              ...ch,
              startLocationId: ch.startLocationId === locationId ? null : ch.startLocationId,
              endLocationId: ch.endLocationId === locationId ? null : ch.endLocationId,
            })),
          })),
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  return {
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
  };
}
