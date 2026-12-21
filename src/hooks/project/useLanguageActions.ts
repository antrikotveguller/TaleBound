import {useCallback} from 'react';
import type {Dispatch, MutableRefObject, SetStateAction} from 'react';
import {
  clearSavedManualUiLanguage,
  detectSystemUiLanguage,
  isValidUiLanguage,
  saveManualUiLanguage,
} from '../../i18n/languageDetection';
import {
  CustomGameLanguage,
  LanguageCode,
  LanguageSwitcherLayout,
  MenuTranslation,
  TaleboundProject,
  UiLanguageCode,
} from '../../types/project';
import {
  getLocalizedMenuDefaults,
  getPrimaryLanguageOption,
  isFactoryDefaultMenuLabel,
  MenuDefaultLabels,
  normalizeLangCode,
} from '../../utils/gameLanguages';

interface UseLanguageActionsParams {
  setProject: Dispatch<SetStateAction<TaleboundProject | null>>;
  langRef: MutableRefObject<UiLanguageCode>;
}

export function useLanguageActions({setProject, langRef}: UseLanguageActionsParams) {
  const setUiLanguage = useCallback(
    (uiLanguage: UiLanguageCode) => {
      if (!isValidUiLanguage(uiLanguage)) return;
      const clean = uiLanguage.trim().toLowerCase();
      langRef.current = clean;
      saveManualUiLanguage(clean);
      setProject((prev) => {
        if (!prev || prev.uiLanguage === clean) return prev;
        return {
          ...prev,
          uiLanguage: clean,
          updatedAt: Date.now(),
        };
      });
    },
    [langRef, setProject],
  );

  const resetUiLanguageToSystem = useCallback(() => {
    clearSavedManualUiLanguage();
    const detected = detectSystemUiLanguage();
    langRef.current = detected;
    setProject((prev) => {
      if (!prev || prev.uiLanguage === detected) return prev;
      return {
        ...prev,
        uiLanguage: detected,
        updatedAt: Date.now(),
      };
    });
  }, [langRef, setProject]);

  const setGameLanguage = useCallback(
    (gameLanguage: LanguageCode) => {
      setProject((prev) => {
        if (!prev || prev.gameLanguage === gameLanguage) return prev;
        const oldPrimary = prev.gameLanguage;
        const wasAdditional = prev.additionalLanguages.some(
          (item) => normalizeLangCode(item.code) === gameLanguage,
        );
        const hasMenuTranslationsForTarget = Boolean(
          prev.mainMenu.translations?.[gameLanguage],
        );
        const hasSceneTranslationsForTarget = prev.scenes.some(
          (sc) =>
            Boolean(sc.translations?.[gameLanguage]) ||
            Boolean(sc.choices?.some((ch) => Boolean(ch.translations?.[gameLanguage]))),
        );

        // Keep the previously active primary language in additionalLanguages whenever
        // switching to an active secondary language (or one that already holds translations).
        let nextAdditionalLanguages = prev.additionalLanguages;
        if (wasAdditional) {
          const replaced = prev.additionalLanguages.map((item) =>
            normalizeLangCode(item.code) === gameLanguage
              ? getPrimaryLanguageOption(oldPrimary)
              : item,
          );
          const seen = new Set<string>([gameLanguage]);
          nextAdditionalLanguages = replaced.filter((item) => {
            const code = normalizeLangCode(item.code);
            if (!code || seen.has(code)) return false;
            seen.add(code);
            return true;
          });
        }

        const targetDefaults = getLocalizedMenuDefaults(gameLanguage, gameLanguage);
        const shouldSwapContent =
          wasAdditional || hasMenuTranslationsForTarget || hasSceneTranslationsForTarget;

        // Update MainMenu + MainMenu.translations non-destructively
        const nextMenu = {...prev.mainMenu};
        const prevMenuTr = {...(prev.mainMenu.translations ?? {})};
        const labelFields: (keyof MenuDefaultLabels)[] = [
          'startButtonText',
          'settingsButtonText',
          'creditsButtonText',
          'creditsTitle',
          'creditsAuthorLabel',
          'creditsMediaLabel',
          'creditsThanksLabel',
        ];
        const contentFields: (keyof MenuTranslation)[] = [
          'gameTitle',
          'gameSubtitle',
          'creditsAuthorText',
          'creditsMediaText',
          'creditsThanksText',
          'creditsExtraText',
        ];

        if (shouldSwapContent) {
          const targetMenuTr = prevMenuTr[gameLanguage] ?? {};
          const savedOldPrimaryMenuTr: MenuTranslation = {...(prevMenuTr[oldPrimary] ?? {})};

          for (const field of labelFields) {
            const oldVal = prev.mainMenu[field];
            if (typeof oldVal === 'string' && oldVal.trim().length > 0) {
              savedOldPrimaryMenuTr[field] = oldVal;
            }
            const promoted = targetMenuTr[field];
            if (typeof promoted === 'string' && promoted.trim().length > 0) {
              nextMenu[field] = promoted;
            } else if (isFactoryDefaultMenuLabel(field, oldVal)) {
              nextMenu[field] = targetDefaults[field];
            }
          }

          for (const field of contentFields) {
            const oldVal = prev.mainMenu[field];
            if (typeof oldVal === 'string' && oldVal.trim().length > 0) {
              savedOldPrimaryMenuTr[field] = oldVal;
            }
            const promoted = targetMenuTr[field];
            if (typeof promoted === 'string' && promoted.trim().length > 0) {
              nextMenu[field] = promoted;
            }
          }

          const hasSavedValues = Object.values(savedOldPrimaryMenuTr).some(
            (v) => typeof v === 'string' && v.trim().length > 0,
          );
          if (hasSavedValues) {
            prevMenuTr[oldPrimary] = savedOldPrimaryMenuTr;
          }
          delete prevMenuTr[gameLanguage];
          nextMenu.translations =
            Object.keys(prevMenuTr).length > 0 ? prevMenuTr : undefined;
        } else {
          for (const field of labelFields) {
            if (isFactoryDefaultMenuLabel(field, nextMenu[field])) {
              nextMenu[field] = targetDefaults[field];
            }
          }
        }

        // Swap scene & choice translations when switching between existing languages
        const nextScenes = shouldSwapContent
          ? prev.scenes.map((scene) => {
              const nextTrMap = {...(scene.translations ?? {})};
              const targetTr = nextTrMap[gameLanguage];
              let nextSpeaker = scene.speakerName;
              let nextDialogue = scene.dialogueText;

              const hasTargetContent = Boolean(
                targetTr &&
                  (targetTr.dialogueText.trim().length > 0 ||
                    targetTr.speakerName.trim().length > 0),
              );

              if (hasTargetContent && targetTr) {
                nextTrMap[oldPrimary] = {
                  speakerName: scene.speakerName,
                  dialogueText: scene.dialogueText,
                };
                nextSpeaker = targetTr.speakerName || scene.speakerName;
                nextDialogue = targetTr.dialogueText || scene.dialogueText;
              } else if (wasAdditional) {
                if (
                  scene.dialogueText.trim().length > 0 ||
                  scene.speakerName.trim().length > 0
                ) {
                  nextTrMap[oldPrimary] = {
                    speakerName: scene.speakerName,
                    dialogueText: scene.dialogueText,
                  };
                }
              }
              delete nextTrMap[gameLanguage];

              const nextChoices = scene.choices?.map((ch) => {
                const nextChTr = {...(ch.translations ?? {})};
                const targetLabel = nextChTr[gameLanguage];
                let nextLabel = ch.label;
                if (typeof targetLabel === 'string' && targetLabel.trim().length > 0) {
                  if (ch.label.trim().length > 0) {
                    nextChTr[oldPrimary] = ch.label;
                  }
                  nextLabel = targetLabel;
                } else if (wasAdditional && ch.label.trim().length > 0) {
                  nextChTr[oldPrimary] = ch.label;
                }
                delete nextChTr[gameLanguage];
                return {
                  ...ch,
                  label: nextLabel,
                  translations:
                    Object.keys(nextChTr).length > 0 ? nextChTr : undefined,
                };
              });

              return {
                ...scene,
                speakerName: nextSpeaker,
                dialogueText: nextDialogue,
                translations:
                  Object.keys(nextTrMap).length > 0 ? nextTrMap : undefined,
                choices: nextChoices,
              };
            })
          : prev.scenes;

        return {
          ...prev,
          gameLanguage,
          additionalLanguages: nextAdditionalLanguages,
          mainMenu: nextMenu,
          scenes: nextScenes,
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const setLanguageSwitcherLayout = useCallback(
    (languageSwitcherLayout: LanguageSwitcherLayout) => {
      setProject((prev) => {
        if (!prev || prev.languageSwitcherLayout === languageSwitcherLayout) return prev;
        return {
          ...prev,
          languageSwitcherLayout,
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  const addAdditionalLanguage = useCallback(
    (codeInput: string, nameInput: string): boolean => {
      const code = normalizeLangCode(codeInput);
      const name = nameInput.trim();
      if (!code || !name) return false;

      let added = false;
      setProject((prev) => {
        if (!prev) return prev;
        if (
          code === prev.gameLanguage ||
          prev.additionalLanguages.some((item) => normalizeLangCode(item.code) === code)
        ) {
          return prev;
        }
        added = true;
        const nextLang: CustomGameLanguage = {code, name};
        return {
          ...prev,
          additionalLanguages: [...prev.additionalLanguages, nextLang],
          updatedAt: Date.now(),
        };
      });
      return added;
    },
    [setProject],
  );

  const removeAdditionalLanguage = useCallback(
    (codeInput: string) => {
      const code = normalizeLangCode(codeInput);
      setProject((prev) => {
        if (!prev) return prev;
        let nextMenu = prev.mainMenu;
        if (prev.mainMenu.translations?.[code]) {
          const nextMenuTr = {...prev.mainMenu.translations};
          delete nextMenuTr[code];
          nextMenu = {
            ...prev.mainMenu,
            translations: Object.keys(nextMenuTr).length > 0 ? nextMenuTr : undefined,
          };
        }
        return {
          ...prev,
          additionalLanguages: prev.additionalLanguages.filter(
            (item) => normalizeLangCode(item.code) !== code,
          ),
          mainMenu: nextMenu,
          scenes: prev.scenes.map((scene) => {
            let changed = false;
            let nextSceneTr = scene.translations;
            if (scene.translations && scene.translations[code]) {
              const copy = {...scene.translations};
              delete copy[code];
              nextSceneTr = Object.keys(copy).length > 0 ? copy : undefined;
              changed = true;
            }
            const nextChoices = scene.choices?.map((ch) => {
              if (!ch.translations || !ch.translations[code]) return ch;
              const copy = {...ch.translations};
              delete copy[code];
              changed = true;
              return {
                ...ch,
                translations: Object.keys(copy).length > 0 ? copy : undefined,
              };
            });
            if (!changed) return scene;
            return {
              ...scene,
              translations: nextSceneTr,
              choices: nextChoices,
            };
          }),
          updatedAt: Date.now(),
        };
      });
    },
    [setProject],
  );

  return {
    setUiLanguage,
    resetUiLanguageToSystem,
    setGameLanguage,
    setLanguageSwitcherLayout,
    addAdditionalLanguage,
    removeAdditionalLanguage,
  };
}
