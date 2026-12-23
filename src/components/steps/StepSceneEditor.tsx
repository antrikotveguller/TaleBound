import {useEffect, useRef} from 'react';
import {Play, Square} from 'lucide-react';
import {getLanguageDirection} from '../../data/turkicLanguages';
import {useI18n} from '../../i18n/I18nContext';
import {
  AssetMeta,
  CustomGameLanguage,
  GameResolutionId,
  LanguageCode,
  LanguageSwitcherLayout,
  MediaProcessingSettings,
  SceneCharacter,
  SceneItem,
  SceneTranslation,
  StageLocation,
  ThemeSettings,
  VisualEffectConfig,
  VisualEffectScope,
  VisualEffectTarget,
} from '../../types/project';
import {GAME_RESOLUTIONS} from '../../utils/resolution';
import {unlockTypewriterAudio} from '../../utils/typewriterAudio';
import {EffectCompareState} from '../DitherLabPanel';
import {SceneBranchingPanel} from './scene/SceneBranchingPanel';
import {
  PointPickTarget,
  SceneCharacterMotionPanel,
} from './scene/SceneCharacterMotionPanel';
import {SceneFlowPanel} from './scene/SceneFlowPanel';
import {SceneLanguagesPanel} from './scene/SceneLanguagesPanel';
import {SceneMediaPanel} from './scene/SceneMediaPanel';
import {SceneTypewriterPanel} from './scene/SceneTypewriterPanel';

export type {PointPickTarget};

interface StepSceneEditorProps {
  theme: ThemeSettings;
  resolution: GameResolutionId;
  gameLanguage: LanguageCode;
  additionalLanguages: CustomGameLanguage[];
  languageSwitcherLayout: LanguageSwitcherLayout;
  scenes: SceneItem[];
  selectedSceneId: string | null;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  mediaSettings: MediaProcessingSettings;
  locations: StageLocation[];
  activeCharacterId: string | null;
  pointPickTarget: PointPickTarget;
  isMotionTesting: boolean;
  compareState: EffectCompareState;
  onChangeCompareState: (patch: Partial<EffectCompareState>) => void;
  onChangeResolution: (resolution: GameResolutionId) => void;
  onSetLanguageSwitcherLayout: (layout: LanguageSwitcherLayout) => void;
  onAddAdditionalLanguage: (code: string, name: string) => boolean;
  onRemoveAdditionalLanguage: (code: string) => void;
  onSelectCharacter: (characterId: string | null) => void;
  onSetPointPickTarget: (target: PointPickTarget) => void;
  onTriggerMotionTest: () => void;
  onStopMotionTest: () => void;
  onSelectScene: (sceneId: string) => void;
  onAddScene: () => void;
  onAddChildScene: (
    parentSceneId: string,
    choiceLabel?: string,
    targetChoiceId?: string,
  ) => string | null;
  onDuplicateScene: (sceneId: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onMoveScene: (sceneId: string, direction: 'up' | 'down') => void;
  onUpdateScene: (sceneId: string, patch: Partial<SceneItem>) => void;
  onUpdateSceneTranslation: (
    sceneId: string,
    langCode: string,
    patch: Partial<SceneTranslation>,
  ) => void;
  onAddCharacter: (sceneId: string) => string | null;
  onUpdateCharacter: (
    sceneId: string,
    characterId: string,
    patch: Partial<SceneCharacter>,
  ) => void;
  onRemoveCharacter: (sceneId: string, characterId: string) => void;
  onAddStageLocation: (label: string, path: string, x: number, y: number) => StageLocation;
  onUpdateStageLocation: (locationId: string, patch: Partial<StageLocation>) => void;
  onDeleteStageLocation: (locationId: string) => void;
  onUploadAssetToPool: (
    file: File,
    kind: 'image' | 'audio',
    options?: {pixelArt?: boolean; folderPath?: string},
  ) => Promise<AssetMeta | null>;
  onTogglePixelArt: (assetId: string, pixelArt: boolean) => void;
  onUpdateMediaSettings: (patch: Partial<MediaProcessingSettings>) => void;
  onApplyEffect: (
    target: VisualEffectTarget,
    effect: VisualEffectConfig,
    scope: VisualEffectScope,
  ) => void;
  onEnsureAssetUrls?: (assetIds: (string | null | undefined)[]) => Promise<void> | void;
  onNotify?: (type: 'info' | 'success' | 'error', text: string) => void;
}

export function StepSceneEditor({
  theme,
  resolution,
  gameLanguage,
  additionalLanguages,
  languageSwitcherLayout,
  scenes,
  selectedSceneId,
  assetMetas,
  assetUrls,
  mediaSettings,
  locations,
  activeCharacterId,
  pointPickTarget,
  isMotionTesting,
  compareState,
  onChangeCompareState,
  onChangeResolution,
  onSetLanguageSwitcherLayout,
  onAddAdditionalLanguage,
  onRemoveAdditionalLanguage,
  onSelectCharacter,
  onSetPointPickTarget,
  onTriggerMotionTest,
  onStopMotionTest,
  onSelectScene,
  onAddScene,
  onAddChildScene,
  onDuplicateScene,
  onDeleteScene,
  onMoveScene,
  onUpdateScene,
  onUpdateSceneTranslation,
  onAddCharacter,
  onUpdateCharacter,
  onRemoveCharacter,
  onAddStageLocation,
  onDeleteStageLocation,
  onUploadAssetToPool,
  onTogglePixelArt,
  onUpdateMediaSettings,
  onApplyEffect,
  onEnsureAssetUrls,
  onNotify,
}: StepSceneEditorProps) {
  const {t} = useI18n();
  const activePrimarySceneFieldRef = useRef<{
    field: 'speakerName' | 'dialogueText';
    el: HTMLInputElement | HTMLTextAreaElement;
  } | null>(null);
  const activeTrSceneFieldRef = useRef<
    Record<string, {field: 'speakerName' | 'dialogueText'; el: HTMLInputElement | HTMLTextAreaElement}>
  >({});

  const primaryDir = getLanguageDirection(gameLanguage);

  const selectedScene = scenes.find((s) => s.id === selectedSceneId) ?? scenes[0] ?? null;
  const poolImages = assetMetas.filter((m) => m.kind === 'image');
  const poolAudios = assetMetas.filter((m) => m.kind === 'audio');

  useEffect(() => {
    if (!selectedScene && activeCharacterId !== null) {
      onSelectCharacter(null);
    }
  }, [selectedScene, activeCharacterId, onSelectCharacter]);

  return (
    <section aria-labelledby="step-3-scene-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1
            id="step-3-scene-heading"
            className="font-display text-xl font-bold text-[var(--ui-text)] sm:text-2xl"
          >
            {t('stepScene.heading')}
          </h1>
          <p className="mt-1 text-sm text-[var(--ui-text-muted)]">{t('stepScene.subheading')}</p>
        </div>

        <div className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 sm:w-auto sm:flex-nowrap">
          <label
            htmlFor="scene-editor-resolution"
            className="shrink-0 text-[11px] font-medium text-[var(--ui-text-muted)] whitespace-nowrap"
          >
            {t('resolution.quickLabel')}
          </label>
          <select
            id="scene-editor-resolution"
            value={resolution}
            onChange={(e) => onChangeResolution(e.target.value as GameResolutionId)}
            className="min-w-0 max-w-full flex-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-xs font-medium text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none sm:flex-initial"
          >
            {GAME_RESOLUTIONS.map((res) => (
              <option key={res.id} value={res.id}>
                {t(`resolution.presets.${res.id}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Scene Flow List / Node Graph */}
      <SceneFlowPanel
        scenes={scenes}
        selectedScene={selectedScene}
        assetMetas={assetMetas}
        assetUrls={assetUrls}
        onSelectScene={onSelectScene}
        onClearPointPickTarget={() => onSetPointPickTarget(null)}
        onAddScene={onAddScene}
        onAddChildScene={onAddChildScene}
        onMoveScene={onMoveScene}
        onDuplicateScene={onDuplicateScene}
        onDeleteScene={onDeleteScene}
        onUpdateScene={onUpdateScene}
        onUploadAssetToPool={onUploadAssetToPool}
        onEnsureAssetUrls={onEnsureAssetUrls}
        onNotify={onNotify}
      />

      {/* Multi-Language Story Translations ("Yeni Dil Ekle") */}
      <SceneLanguagesPanel
        gameLanguage={gameLanguage}
        additionalLanguages={additionalLanguages}
        languageSwitcherLayout={languageSwitcherLayout}
        onSetLanguageSwitcherLayout={onSetLanguageSwitcherLayout}
        onAddAdditionalLanguage={onAddAdditionalLanguage}
        onRemoveAdditionalLanguage={onRemoveAdditionalLanguage}
      />

      {/* Selected Scene Editor */}
      {selectedScene && (
        <>
          {/* Text & Dialogue Content */}
          <div className="space-y-4 border-t border-[var(--ui-border)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold tracking-wide text-[var(--ui-text)]">
                {t('stepScene.contentHeading')}
              </h2>
              <button
                type="button"
                onClick={() => {
                  unlockTypewriterAudio();
                  if (isMotionTesting) {
                    onStopMotionTest();
                  } else {
                    onTriggerMotionTest();
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isMotionTesting
                    ? 'border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] text-[var(--ui-warning-text)]'
                    : 'border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] text-[var(--ui-success-text)] hover:opacity-90'
                }`}
              >
                {isMotionTesting ? (
                  <>
                    <Square className="h-3 w-3" />
                    <span>{t('stepScene.stopTest')}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" />
                    <span>{t('stepScene.testSceneAndTypewriter')}</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="scene-title"
                  className="block text-xs font-medium text-[var(--ui-text)]"
                >
                  {t('stepScene.sceneTitleLabel')}
                </label>
                <input
                  id="scene-title"
                  type="text"
                  value={selectedScene.title}
                  onChange={(e) => onUpdateScene(selectedScene.id, {title: e.target.value})}
                  placeholder={t('stepScene.sceneTitlePlaceholder')}
                  className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="scene-speaker"
                  className="block text-xs font-medium text-[var(--ui-text)]"
                >
                  {t('stepScene.speakerLabel')}
                </label>
                <input
                  id="scene-speaker"
                  type="text"
                  dir={primaryDir}
                  value={selectedScene.speakerName}
                  onFocus={(e) => {
                    activePrimarySceneFieldRef.current = {
                      field: 'speakerName',
                      el: e.currentTarget,
                    };
                  }}
                  onChange={(e) => onUpdateScene(selectedScene.id, {speakerName: e.target.value})}
                  placeholder={t('stepScene.speakerPlaceholder')}
                  className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="scene-dialogue"
                className="block text-xs font-medium text-[var(--ui-text)]"
              >
                {t('stepScene.dialogueLabel')}
              </label>
              <textarea
                id="scene-dialogue"
                rows={3}
                dir={primaryDir}
                value={selectedScene.dialogueText}
                onFocus={(e) => {
                  activePrimarySceneFieldRef.current = {
                    field: 'dialogueText',
                    el: e.currentTarget,
                  };
                }}
                onChange={(e) => onUpdateScene(selectedScene.id, {dialogueText: e.target.value})}
                placeholder={t('stepScene.dialoguePlaceholder')}
                className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2.5 text-sm leading-relaxed text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
              />
            </div>

            {/* Per-Scene Additional Language Translations */}
            {additionalLanguages.length > 0 && (
              <div className="space-y-3 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ui-text)]">
                    {t('stepScene.sceneTranslationsHeading', {
                      count: additionalLanguages.length,
                    })}
                  </span>
                  <span className="text-[11px] text-[var(--ui-text-muted)]">
                    {t('stepScene.sceneTranslationFallbackHint')}
                  </span>
                </div>

                <div className="space-y-3">
                  {additionalLanguages.map((extraLang) => {
                    const trEntry = selectedScene.translations?.[extraLang.code] ?? {
                      speakerName: '',
                      dialogueText: '',
                    };
                    const trDir = getLanguageDirection(extraLang.code);
                    const hasTranslation = trEntry.dialogueText.trim().length > 0;
                    return (
                      <div
                        key={extraLang.code}
                        className="space-y-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ui-text)]">
                            <span className="font-studio-mono text-[11px] uppercase text-[var(--ui-accent-fg)]">
                              {extraLang.code}
                            </span>
                            <span>{extraLang.name}</span>
                          </div>
                          <span
                            className={`text-[11px] font-medium ${
                              hasTranslation
                                ? 'text-[var(--ui-success-text)]'
                                : 'text-[var(--ui-text-muted)]'
                            }`}
                          >
                            {hasTranslation
                              ? t('stepScene.sceneTranslationReadyStatus')
                              : t('stepScene.sceneTranslationFallbackStatus')}
                          </span>
                        </div>

                        <div>
                          <label
                            htmlFor={`scene-tr-speaker-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepScene.sceneTranslationSpeaker', {name: extraLang.name})}
                          </label>
                          <input
                            id={`scene-tr-speaker-${extraLang.code}`}
                            type="text"
                            dir={trDir}
                            value={trEntry.speakerName}
                            onFocus={(e) => {
                              activeTrSceneFieldRef.current[extraLang.code] = {
                                field: 'speakerName',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateSceneTranslation(selectedScene.id, extraLang.code, {
                                speakerName: e.target.value,
                              })
                            }
                            placeholder={
                              selectedScene.speakerName || t('stepScene.speakerPlaceholder')
                            }
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`scene-tr-dialogue-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepScene.sceneTranslationDialogue', {name: extraLang.name})}
                          </label>
                          <textarea
                            id={`scene-tr-dialogue-${extraLang.code}`}
                            rows={2}
                            dir={trDir}
                            value={trEntry.dialogueText}
                            onFocus={(e) => {
                              activeTrSceneFieldRef.current[extraLang.code] = {
                                field: 'dialogueText',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateSceneTranslation(selectedScene.id, extraLang.code, {
                                dialogueText: e.target.value,
                              })
                            }
                            placeholder={
                              selectedScene.dialogueText || t('stepScene.dialoguePlaceholder')
                            }
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs leading-relaxed text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Per-Scene Typewriter & Key Sound Override */}
            <SceneTypewriterPanel
              scene={selectedScene}
              theme={theme}
              onUpdateScene={onUpdateScene}
            />

            {/* Node Hierarchy & Branching Choices */}
            <SceneBranchingPanel
              scene={selectedScene}
              scenes={scenes}
              gameLanguage={gameLanguage}
              additionalLanguages={additionalLanguages}
              onUpdateScene={onUpdateScene}
              onAddChildScene={onAddChildScene}
            />
          </div>

          {/* Scene Background & Music / Ambience */}
          <SceneMediaPanel
            scene={selectedScene}
            theme={theme}
            resolution={resolution}
            poolImages={poolImages}
            poolAudios={poolAudios}
            assetMetas={assetMetas}
            assetUrls={assetUrls}
            mediaSettings={mediaSettings}
            compareState={compareState}
            onChangeCompareState={onChangeCompareState}
            onUpdateScene={onUpdateScene}
            onUploadAssetToPool={onUploadAssetToPool}
            onTogglePixelArt={onTogglePixelArt}
            onUpdateMediaSettings={onUpdateMediaSettings}
            onApplyEffect={onApplyEffect}
            onNotify={onNotify}
          />

          {/* Characters & A -> B Motion System */}
          <SceneCharacterMotionPanel
            scene={selectedScene}
            poolImages={poolImages}
            assetMetas={assetMetas}
            assetUrls={assetUrls}
            locations={locations}
            activeCharacterId={activeCharacterId}
            pointPickTarget={pointPickTarget}
            isMotionTesting={isMotionTesting}
            compareState={compareState}
            onChangeCompareState={onChangeCompareState}
            onSelectCharacter={onSelectCharacter}
            onSetPointPickTarget={onSetPointPickTarget}
            onTriggerMotionTest={onTriggerMotionTest}
            onStopMotionTest={onStopMotionTest}
            onAddCharacter={onAddCharacter}
            onUpdateCharacter={onUpdateCharacter}
            onRemoveCharacter={onRemoveCharacter}
            onAddStageLocation={onAddStageLocation}
            onDeleteStageLocation={onDeleteStageLocation}
            onUploadAssetToPool={onUploadAssetToPool}
            onTogglePixelArt={onTogglePixelArt}
            onApplyEffect={onApplyEffect}
            onNotify={onNotify}
          />
        </>
      )}
    </section>
  );
}
