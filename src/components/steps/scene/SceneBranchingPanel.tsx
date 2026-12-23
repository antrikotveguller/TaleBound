import {useRef, useState} from 'react';
import {AlertTriangle, GitBranch, Plus, SlidersHorizontal, Trash2} from 'lucide-react';
import {createLocalId} from '../../../data/genreTemplates';
import {getLanguageDirection} from '../../../data/turkicLanguages';
import {useI18n} from '../../../i18n/I18nContext';
import {
  CustomGameLanguage,
  LanguageCode,
  SceneChoice,
  SceneConditionOperator,
  SceneItem,
  SceneVariableEffect,
  SceneVariableEffectOp,
  StoryVariableValue,
} from '../../../types/project';

interface SceneBranchingPanelProps {
  scene: SceneItem;
  scenes: SceneItem[];
  gameLanguage: LanguageCode;
  additionalLanguages: CustomGameLanguage[];
  onUpdateScene: (sceneId: string, patch: Partial<SceneItem>) => void;
  onAddChildScene: (
    parentSceneId: string,
    choiceLabel?: string,
    targetChoiceId?: string,
  ) => string | null;
}

function parseStoryValueInput(raw: string): StoryVariableValue {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed !== '' && !Number.isNaN(Number(trimmed))) {
    return Number(trimmed);
  }
  return raw;
}

function formatStoryValueInput(val: StoryVariableValue | undefined): string {
  if (val === undefined || val === null) return '';
  return String(val);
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
  const [expandedChoiceLogicIds, setExpandedChoiceLogicIds] = useState<Record<string, boolean>>({});
  const [showSceneEffects, setShowSceneEffects] = useState(false);
  const activeChoiceFieldRef = useRef<{
    choiceId: string;
    langCode: string | null;
    el: HTMLInputElement;
  } | null>(null);

  const primaryDir = getLanguageDirection(gameLanguage);
  const sceneEffects = scene.variableEffects ?? [];

  const updateSceneEffects = (next: SceneVariableEffect[]) => {
    onUpdateScene(scene.id, {
      variableEffects: next.length > 0 ? next : undefined,
    });
  };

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

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSceneEffects((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
              showSceneEffects || sceneEffects.length > 0
                ? 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>
              {t('sceneNodes.sceneVariablesBtn')}
              {sceneEffects.length > 0 ? ` (${sceneEffects.length})` : ''}
            </span>
          </button>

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

      {(showSceneEffects || sceneEffects.length > 0) && (
        <div className="space-y-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[var(--ui-text)]">
              {t('sceneNodes.sceneVariableEffectsHeading')}
            </span>
            <button
              type="button"
              onClick={() =>
                updateSceneEffects([
                  ...sceneEffects,
                  {variable: 'bayrak', op: 'set', value: true},
                ])
              }
              className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ui-accent-fg)] hover:border-[var(--ui-accent-border)]"
            >
              <Plus className="h-3 w-3" />
              <span>{t('sceneNodes.addEffectBtn')}</span>
            </button>
          </div>

          {sceneEffects.length === 0 ? (
            <p className="text-[11px] text-[var(--ui-text-muted)]">
              {t('sceneNodes.sceneVariableEffectsHint')}
            </p>
          ) : (
            <div className="space-y-1.5">
              {sceneEffects.map((eff, effIdx) => (
                <div key={effIdx} className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    value={eff.variable}
                    placeholder={t('sceneNodes.variableNamePlaceholder')}
                    onChange={(e) => {
                      const next = sceneEffects.map((item, idx) =>
                        idx === effIdx ? {...item, variable: e.target.value} : item,
                      );
                      updateSceneEffects(next);
                    }}
                    className="min-w-[110px] flex-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
                  />
                  <select
                    value={eff.op}
                    onChange={(e) => {
                      const op = e.target.value as SceneVariableEffectOp;
                      const next = sceneEffects.map((item, idx) =>
                        idx === effIdx
                          ? op === 'toggle' || op === 'clear'
                            ? {variable: item.variable, op}
                            : {...item, op}
                          : item,
                      );
                      updateSceneEffects(next);
                    }}
                    className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
                  >
                    <option value="set">{t('sceneNodes.effectOpSet')}</option>
                    <option value="add">{t('sceneNodes.effectOpAdd')}</option>
                    <option value="toggle">{t('sceneNodes.effectOpToggle')}</option>
                    <option value="clear">{t('sceneNodes.effectOpClear')}</option>
                  </select>
                  {eff.op !== 'toggle' && eff.op !== 'clear' && (
                    <input
                      type="text"
                      value={formatStoryValueInput(eff.value)}
                      placeholder={t('sceneNodes.variableValuePlaceholder')}
                      onChange={(e) => {
                        const nextVal = parseStoryValueInput(e.target.value);
                        const next = sceneEffects.map((item, idx) =>
                          idx === effIdx ? {...item, value: nextVal} : item,
                        );
                        updateSceneEffects(next);
                      }}
                      className="min-w-[90px] w-28 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
                    />
                  )}
                  <button
                    type="button"
                    aria-label={t('sceneNodes.removeChoiceAria')}
                    onClick={() => updateSceneEffects(sceneEffects.filter((_, idx) => idx !== effIdx))}
                    className="rounded p-1 text-[var(--ui-text-muted)] hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {(scene.choices?.length ?? 0) > 0 && (
        <div className="space-y-2.5 border-t border-[var(--ui-border)] pt-2.5">
          {scene.choices!.map((choice) => {
            const isChoiceMissingLabel = choice.label.trim().length === 0;
            const isChoiceDeadOrUnlinked =
              !choice.targetSceneId ||
              (choice.targetSceneId !== '__end__' &&
                !scenes.some((s) => s.id === choice.targetSceneId));
            const hasLogic = Boolean(
              choice.condition || (choice.variableEffects && choice.variableEffects.length > 0),
            );
            const isLogicOpen = Boolean(expandedChoiceLogicIds[choice.id] || hasLogic);

            return (
              <div
                key={choice.id}
                className={`space-y-2 rounded-lg border p-2.5 ${
                  isChoiceMissingLabel || isChoiceDeadOrUnlinked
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
                    className={`min-w-[140px] flex-1 rounded-md border bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none ${
                      isChoiceMissingLabel
                        ? 'border-[var(--ui-warning-border)]'
                        : 'border-[var(--ui-border)]'
                    }`}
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
                        onAddChildScene(scene.id, choice.label, choice.id);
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
                      setExpandedChoiceLogicIds((prev) => ({
                        ...prev,
                        [choice.id]: !isLogicOpen,
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium whitespace-nowrap ${
                      hasLogic
                        ? 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                        : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                    }`}
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>{t('sceneNodes.choiceLogicToggle')}</span>
                  </button>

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

                {isLogicOpen && (
                  <div className="space-y-2 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-semibold text-[var(--ui-text-muted)]">
                        {t('sceneNodes.choiceConditionLabel')}
                      </span>
                      <input
                        type="text"
                        value={choice.condition?.variable ?? ''}
                        placeholder={t('sceneNodes.variableNamePlaceholder')}
                        onChange={(e) => {
                          const varName = e.target.value;
                          onUpdateScene(scene.id, {
                            choices: scene.choices?.map((c) => {
                              if (c.id !== choice.id) return c;
                              if (!varName.trim()) {
                                return {...c, condition: undefined};
                              }
                              return {
                                ...c,
                                condition: {
                                  variable: varName,
                                  operator: c.condition?.operator ?? 'truthy',
                                  value: c.condition?.value,
                                },
                              };
                            }),
                          });
                        }}
                        className="min-w-[100px] flex-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
                      />
                      {choice.condition && (
                        <>
                          <select
                            value={choice.condition.operator}
                            onChange={(e) => {
                              const operator = e.target.value as SceneConditionOperator;
                              onUpdateScene(scene.id, {
                                choices: scene.choices?.map((c) =>
                                  c.id === choice.id && c.condition
                                    ? {...c, condition: {...c.condition, operator}}
                                    : c,
                                ),
                              });
                            }}
                            className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
                          >
                            <option value="truthy">{t('sceneNodes.condOpTruthy')}</option>
                            <option value="eq">=</option>
                            <option value="neq">≠</option>
                            <option value="gt">&gt;</option>
                            <option value="gte">≥</option>
                            <option value="lt">&lt;</option>
                            <option value="lte">≤</option>
                          </select>
                          {choice.condition.operator !== 'truthy' && (
                            <input
                              type="text"
                              value={formatStoryValueInput(choice.condition.value)}
                              placeholder={t('sceneNodes.variableValuePlaceholder')}
                              onChange={(e) => {
                                const value = parseStoryValueInput(e.target.value);
                                onUpdateScene(scene.id, {
                                  choices: scene.choices?.map((c) =>
                                    c.id === choice.id && c.condition
                                      ? {...c, condition: {...c.condition, value}}
                                      : c,
                                  ),
                                });
                              }}
                              className="w-24 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
                            />
                          )}
                        </>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold text-[var(--ui-text-muted)]">
                          {t('sceneNodes.choiceEffectLabel')}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateScene(scene.id, {
                              choices: scene.choices?.map((c) =>
                                c.id === choice.id
                                  ? {
                                      ...c,
                                      variableEffects: [
                                        ...(c.variableEffects ?? []),
                                        {variable: 'puan', op: 'add', value: 1},
                                      ],
                                    }
                                  : c,
                              ),
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ui-accent-fg)]"
                        >
                          <Plus className="h-2.5 w-2.5" />
                          <span>{t('sceneNodes.addEffectBtn')}</span>
                        </button>
                      </div>

                      {(choice.variableEffects ?? []).map((eff, eIdx) => (
                        <div key={eIdx} className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            value={eff.variable}
                            placeholder={t('sceneNodes.variableNamePlaceholder')}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdateScene(scene.id, {
                                choices: scene.choices?.map((c) =>
                                  c.id === choice.id
                                    ? {
                                        ...c,
                                        variableEffects: (c.variableEffects ?? []).map((it, idx) =>
                                          idx === eIdx ? {...it, variable: val} : it,
                                        ),
                                      }
                                    : c,
                                ),
                              });
                            }}
                            className="min-w-[100px] flex-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
                          />
                          <select
                            value={eff.op}
                            onChange={(e) => {
                              const op = e.target.value as SceneVariableEffectOp;
                              onUpdateScene(scene.id, {
                                choices: scene.choices?.map((c) =>
                                  c.id === choice.id
                                    ? {
                                        ...c,
                                        variableEffects: (c.variableEffects ?? []).map((it, idx) =>
                                          idx === eIdx
                                            ? op === 'toggle' || op === 'clear'
                                              ? {variable: it.variable, op}
                                              : {...it, op}
                                            : it,
                                        ),
                                      }
                                    : c,
                                ),
                              });
                            }}
                            className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
                          >
                            <option value="set">{t('sceneNodes.effectOpSet')}</option>
                            <option value="add">{t('sceneNodes.effectOpAdd')}</option>
                            <option value="toggle">{t('sceneNodes.effectOpToggle')}</option>
                            <option value="clear">{t('sceneNodes.effectOpClear')}</option>
                          </select>
                          {eff.op !== 'toggle' && eff.op !== 'clear' && (
                            <input
                              type="text"
                              value={formatStoryValueInput(eff.value)}
                              placeholder={t('sceneNodes.variableValuePlaceholder')}
                              onChange={(e) => {
                                const nextVal = parseStoryValueInput(e.target.value);
                                onUpdateScene(scene.id, {
                                  choices: scene.choices?.map((c) =>
                                    c.id === choice.id
                                      ? {
                                          ...c,
                                          variableEffects: (c.variableEffects ?? []).map((it, idx) =>
                                            idx === eIdx ? {...it, value: nextVal} : it,
                                          ),
                                        }
                                      : c,
                                  ),
                                });
                              }}
                              className="w-24 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
                            />
                          )}
                          <button
                            type="button"
                            aria-label={t('sceneNodes.removeChoiceAria')}
                            onClick={() => {
                              onUpdateScene(scene.id, {
                                choices: scene.choices?.map((c) =>
                                  c.id === choice.id
                                    ? {
                                        ...c,
                                        variableEffects: (c.variableEffects ?? []).filter(
                                          (_, idx) => idx !== eIdx,
                                        ),
                                      }
                                    : c,
                                ),
                              });
                            }}
                            className="rounded p-1 text-[var(--ui-text-muted)] hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {isChoiceMissingLabel && (
                  <div className="flex items-center gap-1.5 rounded-md bg-[var(--ui-warning-soft)] px-2.5 py-1 text-[11px] text-[var(--ui-warning-text)]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{t('sceneNodes.emptyChoiceLabelWarning')}</span>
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
