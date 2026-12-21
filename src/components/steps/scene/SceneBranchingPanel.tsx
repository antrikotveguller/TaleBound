import {useRef} from 'react';
import {AlertTriangle, GitBranch, Plus, Trash2} from 'lucide-react';
import {createLocalId} from '../../../data/genreTemplates';
import {getLanguageDirection} from '../../../data/turkicLanguages';
import {useI18n} from '../../../i18n/I18nContext';
import {CustomGameLanguage, LanguageCode, SceneChoice, SceneItem} from '../../../types/project';

interface SceneBranchingPanelProps {
  scene: SceneItem;
  scenes: SceneItem[];
  gameLanguage: LanguageCode;
  additionalLanguages: CustomGameLanguage[];
  onUpdateScene: (sceneId: string, patch: Partial<SceneItem>) => void;
  onAddChildScene: (parentSceneId: string, choiceLabel?: string) => string | null;
}

export function SceneBranchingPanel({
  scene,
  scenes,
  gameLanguage,
  additionalLanguages,
  onUpdateScene,
  onAddChildScene,
}: SceneBranchingPanelProps) {
  const {t} = useI18n();
  const activeChoiceFieldRef = useRef<{
    choiceId: string;
    langCode: string | null;
    el: HTMLInputElement;
  } | null>(null);

  const primaryDir = getLanguageDirection(gameLanguage);

  return (
    <div className="space-y-3 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ui-text)]">
            <GitBranch className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{t('sceneNodes.branchingHeading')}</span>
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
            {t('sceneNodes.branchingHint')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextChoice: SceneChoice = {
              id: createLocalId('choice'),
              label: '',
              targetSceneId: null,
            };
            onUpdateScene(scene.id, {
              choices: [...(scene.choices ?? []), nextChoice],
            });
          }}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent-fg)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)] whitespace-nowrap shrink-0"
        >
          <Plus className="h-3 w-3" />
          <span>{t('sceneNodes.addChoiceBtn')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="scene-parent-select"
            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
          >
            {t('sceneNodes.parentLabel')}
          </label>
          <select
            id="scene-parent-select"
            value={scene.parentId ?? ''}
            onChange={(e) => onUpdateScene(scene.id, {parentId: e.target.value || null})}
            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            <option value="">{t('sceneNodes.noParentOption')}</option>
            {scenes
              .filter((s) => s.id !== scene.id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title.trim() ||
                    t('stepScene.sceneFallbackTitle', {
                      index: scenes.findIndex((x) => x.id === s.id) + 1,
                    })}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="scene-next-select"
            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
          >
            {t('sceneNodes.nextSceneLabel')}
          </label>
          <select
            id="scene-next-select"
            value={scene.nextSceneId ?? ''}
            onChange={(e) => onUpdateScene(scene.id, {nextSceneId: e.target.value || null})}
            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            <option value="">
              {scene.parentId
                ? t('sceneNodes.nextSceneBranchEnd')
                : t('sceneNodes.nextSceneLinear')}
            </option>
            <option value="__end__">{t('sceneNodes.nextSceneEnd')}</option>
            {scenes
              .filter((s) => s.id !== scene.id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title.trim() ||
                    t('stepScene.sceneFallbackTitle', {
                      index: scenes.findIndex((x) => x.id === s.id) + 1,
                    })}
                </option>
              ))}
          </select>
        </div>
      </div>

      {(scene.choices?.length ?? 0) > 0 && (
        <div className="space-y-2.5 border-t border-[var(--ui-border)] pt-2.5">
          {scene.choices!.map((choice) => {
            const isChoiceDeadOrUnlinked =
              !choice.targetSceneId ||
              (choice.targetSceneId !== '__end__' &&
                !scenes.some((s) => s.id === choice.targetSceneId));
            return (
              <div
                key={choice.id}
                className={`space-y-2 rounded-lg border p-2.5 ${
                  isChoiceDeadOrUnlinked
                    ? 'border-[var(--ui-warning-border)] bg-[var(--ui-surface)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface)]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    dir={primaryDir}
                    value={choice.label}
                    onFocus={(e) => {
                      activeChoiceFieldRef.current = {
                        choiceId: choice.id,
                        langCode: null,
                        el: e.currentTarget,
                      };
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateScene(scene.id, {
                        choices: scene.choices?.map((c) =>
                          c.id === choice.id ? {...c, label: val} : c,
                        ),
                      });
                    }}
                    placeholder={t('sceneNodes.choiceLabelPlaceholder')}
                    className="min-w-[140px] flex-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                  />

                  <select
                    aria-label={t('sceneNodes.choiceTargetLabel')}
                    value={choice.targetSceneId ?? ''}
                    onChange={(e) => {
                      const val = e.target.value || null;
                      onUpdateScene(scene.id, {
                        choices: scene.choices?.map((c) =>
                          c.id === choice.id ? {...c, targetSceneId: val} : c,
                        ),
                      });
                    }}
                    className={`min-w-[150px] rounded-md border bg-[var(--ui-surface-2)] px-2 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none ${
                      isChoiceDeadOrUnlinked
                        ? 'border-[var(--ui-warning-border)]'
                        : 'border-[var(--ui-border)]'
                    }`}
                  >
                    <option value="">{t('sceneNodes.choiceTargetNone')}</option>
                    <option value="__end__">{t('sceneNodes.choiceTargetEnd')}</option>
                    {scenes
                      .filter((s) => s.id !== scene.id)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title.trim() ||
                            t('stepScene.sceneFallbackTitle', {
                              index: scenes.findIndex((x) => x.id === s.id) + 1,
                            })}
                        </option>
                      ))}
                  </select>

                  {!choice.targetSceneId && (
                    <button
                      type="button"
                      onClick={() => {
                        const childId = onAddChildScene(scene.id, choice.label);
                        if (childId) {
                          onUpdateScene(scene.id, {
                            choices: (scene.choices ?? []).map((c) =>
                              c.id === choice.id ? {...c, targetSceneId: childId} : c,
                            ),
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] font-medium text-[var(--ui-accent-fg)] hover:border-[var(--ui-accent-border)] whitespace-nowrap"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{t('sceneNodes.createChildFromChoice')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateScene(scene.id, {
                        choices: scene.choices?.filter((c) => c.id !== choice.id),
                      })
                    }
                    aria-label={t('sceneNodes.removeChoiceAria')}
                    className="rounded p-1 text-[var(--ui-text-muted)] hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {additionalLanguages.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {additionalLanguages.map((extraLang) => {
                      const trDir = getLanguageDirection(extraLang.code);
                      return (
                        <input
                          key={extraLang.code}
                          type="text"
                          dir={trDir}
                          value={choice.translations?.[extraLang.code] ?? ''}
                          onFocus={(e) => {
                            activeChoiceFieldRef.current = {
                              choiceId: choice.id,
                              langCode: extraLang.code,
                              el: e.currentTarget,
                            };
                          }}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdateScene(scene.id, {
                              choices: scene.choices?.map((c) => {
                                if (c.id !== choice.id) return c;
                                const nextTr = {...(c.translations ?? {}), [extraLang.code]: val};
                                return {...c, translations: nextTr};
                              }),
                            });
                          }}
                          placeholder={t('sceneNodes.choiceTranslationLabel', {
                            name: extraLang.name,
                          })}
                          className="rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                        />
                      );
                    })}
                  </div>
                )}

                {isChoiceDeadOrUnlinked && (
                  <div className="flex items-center gap-1.5 rounded-md bg-[var(--ui-warning-soft)] px-2.5 py-1 text-[11px] text-[var(--ui-warning-text)]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{t('sceneNodes.unlinkedChoiceWarning')}</span>
                  </div>
                )}
              </div>
            );
          })}

        </div>
      )}
    </div>
  );
}
