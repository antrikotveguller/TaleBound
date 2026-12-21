import {useState} from 'react';
import {ArrowLeft, ArrowRight} from 'lucide-react';
import {getLanguageDirection} from '../../data/turkicLanguages';
import {useProcessedVisual} from '../../hooks/useProcessedVisual';
import {useI18n} from '../../i18n/I18nContext';
import {
  AssetMeta,
  CustomGameLanguage,
  LanguageCode,
  LanguageSwitcherLayout,
  SceneCharacter,
  SceneChoice,
  SceneItem,
  ThemeSettings,
} from '../../types/project';
import {getDialogueBoxCss} from '../../utils/dialogueBoxStyle';
import {StageTypographyMetrics} from '../../utils/resolution';
import {unlockTypewriterAudio} from '../../utils/typewriterAudio';
import {resolveChoiceLabel} from '../../utils/virtualFs';
import {GenreStageBackdrop} from '../ScenePreviewStage';
import {PlayerLanguageSwitcher} from './PlayerLanguageSwitcher';

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function resolveFlipScale(ch: SceneCharacter): number {
  if (ch.flipMode === 'flipped') return -1;
  if (ch.flipMode === 'normal') return 1;
  return ch.endX < ch.startX ? -1 : 1;
}

function PlayerCharacterSprite({
  character,
  theme,
  spriteMeta,
  spriteUrl,
  posX,
  posY,
  flipScale,
  scaleFactor,
  spriteMaxHeightPx,
  unit,
}: {
  character: SceneCharacter;
  theme: ThemeSettings;
  spriteMeta?: AssetMeta;
  spriteUrl?: string;
  posX: number;
  posY: number;
  flipScale: number;
  scaleFactor: number;
  spriteMaxHeightPx: number;
  unit: number;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const {resolvedUrl, isCrispPixels} = useProcessedVisual({
    assetId: character.assetId,
    rawUrl: spriteUrl,
    pixelArt: spriteMeta?.pixelArt,
    effect: character.effect,
  });
  const canShowImg = Boolean(resolvedUrl && resolvedUrl !== failedUrl);

  return (
    <div
      style={{
        left: `${posX}%`,
        top: `${posY}%`,
        transform: `translate(-50%, -50%) scale(${scaleFactor * flipScale}, ${scaleFactor})`,
      }}
      className="pointer-events-none absolute z-10 flex items-center justify-center"
    >
      {canShowImg ? (
        <img
          src={resolvedUrl}
          alt={character.name}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(resolvedUrl ?? null)}
          style={{
            imageRendering: isCrispPixels ? 'pixelated' : 'auto',
            maxHeight: `${spriteMaxHeightPx}px`,
          }}
          className="w-auto object-contain drop-shadow-lg"
        />
      ) : (
        <div className="flex flex-col items-center">
          <svg
            width={Math.round(120 * unit)}
            height={Math.round(180 * unit)}
            viewBox="0 0 80 120"
            fill="none"
          >
            <circle cx="40" cy="28" r="16" fill={theme.textColor} fillOpacity="0.85" />
            <path
              d="M14 114C14 82 26 60 40 60C54 60 66 82 66 114H14Z"
              fill={theme.textColor}
              fillOpacity="0.75"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

interface PlayerSceneViewProps {
  activeScene: SceneItem;
  sceneIndex: number;
  totalScenes: number;
  sceneHistoryLength: number;
  theme: ThemeSettings;
  metrics: StageTypographyMetrics;
  unit: number;
  dialogueBackground: string;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  processedSceneBgUrl?: string;
  isSceneBgCrisp: boolean;
  elapsedMs: number;
  showDialogueBox: boolean;
  typedDialogue: string;
  isTyping: boolean;
  resolvedSpeaker: string;
  activeChoices: SceneChoice[];
  hasChoices: boolean;
  linearNextResult: number | 'ended';
  allGameLanguages: CustomGameLanguage[];
  activePlayerLang: string;
  primaryGameLanguage: LanguageCode;
  languageSwitcherLayout: LanguageSwitcherLayout;
  langMenuOpen: boolean;
  onSetLangMenuOpen: (updater: boolean | ((open: boolean) => boolean)) => void;
  onSelectLanguage: (code: string) => void;
  onAdvanceOrComplete: () => void;
  onPrevScene: () => void;
  onChooseOption: (targetSceneId: string | null) => void;
}

export function PlayerSceneView({
  activeScene,
  sceneIndex,
  totalScenes,
  sceneHistoryLength,
  theme,
  metrics,
  unit,
  dialogueBackground,
  assetMetas,
  assetUrls,
  processedSceneBgUrl,
  isSceneBgCrisp,
  elapsedMs,
  showDialogueBox,
  typedDialogue,
  isTyping,
  resolvedSpeaker,
  activeChoices,
  hasChoices,
  linearNextResult,
  allGameLanguages,
  activePlayerLang,
  primaryGameLanguage,
  languageSwitcherLayout,
  langMenuOpen,
  onSetLangMenuOpen,
  onSelectLanguage,
  onAdvanceOrComplete,
  onPrevScene,
  onChooseOption,
}: PlayerSceneViewProps) {
  const {t} = useI18n();
  const [failedBgUrl, setFailedBgUrl] = useState<string | null>(null);
  const canShowSceneBg = Boolean(processedSceneBgUrl && processedSceneBgUrl !== failedBgUrl);
  const activeDir = getLanguageDirection(activePlayerLang);

  return (
    <>
      {canShowSceneBg ? (
        <img
          src={processedSceneBgUrl}
          alt={activeScene.title}
          referrerPolicy="no-referrer"
          onError={() => setFailedBgUrl(processedSceneBgUrl ?? null)}
          style={{imageRendering: isSceneBgCrisp ? 'pixelated' : 'auto'}}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <GenreStageBackdrop genreId={theme.genreId} accentColor={theme.accentColor} />
      )}

      {allGameLanguages.length > 1 && (
        <div dir={activeDir} className="pointer-events-none absolute inset-0 z-30">
          <div
            className="pointer-events-auto absolute"
            style={{
              top: `${Math.round(18 * unit)}px`,
              insetInlineEnd: `${Math.round(20 * unit)}px`,
            }}
          >
            <PlayerLanguageSwitcher
              allGameLanguages={allGameLanguages}
              activePlayerLang={activePlayerLang}
              layout={languageSwitcherLayout}
              langMenuOpen={langMenuOpen}
              onSetLangMenuOpen={onSetLangMenuOpen}
              onSelectLanguage={onSelectLanguage}
              theme={theme}
              unit={unit}
              compact
            />
          </div>
        </div>
      )}

      {/* Characters animating A -> B */}
      {activeScene.characters.map((ch) => {
        const spriteMeta = ch.assetId
          ? assetMetas.find((m) => m.assetId === ch.assetId)
          : undefined;
        const spriteUrl = ch.assetId ? assetUrls[ch.assetId] : undefined;

        const progress = easeOutCubic(Math.min(1, elapsedMs / Math.max(1, ch.durationMs)));
        const posX = ch.startX + (ch.endX - ch.startX) * progress;
        const posY = ch.startY + (ch.endY - ch.startY) * progress;
        const flipScale = resolveFlipScale(ch);
        const scaleFactor = (ch.scale || 100) / 100;

        return (
          <PlayerCharacterSprite
            key={ch.id}
            character={ch}
            theme={theme}
            spriteMeta={spriteMeta}
            spriteUrl={spriteUrl}
            posX={posX}
            posY={posY}
            flipScale={flipScale}
            scaleFactor={scaleFactor}
            spriteMaxHeightPx={metrics.spriteMaxHeightPx}
            unit={unit}
          />
        );
      })}

      {!showDialogueBox && (
        <div
          className="absolute left-1/2 z-20 -translate-x-1/2 rounded-lg bg-black/75 text-slate-200 whitespace-nowrap"
          style={{
            bottom: `${metrics.dialogueMarginBottom}px`,
            padding: `${Math.round(8 * unit)}px ${Math.round(16 * unit)}px`,
            fontSize: `${Math.round(16 * unit)}px`,
          }}
        >
          {t('player.waitingForMotion')}
        </div>
      )}

      {/* Dialogue Box & Navigation */}
      <div
        className={`absolute z-20 transition-opacity duration-300 ${
          showDialogueBox ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        style={{
          left: `${metrics.dialogueMarginX}px`,
          right: `${metrics.dialogueMarginX}px`,
          bottom: `${metrics.dialogueMarginBottom}px`,
        }}
      >
        <div
          dir={activeDir}
          onClick={onAdvanceOrComplete}
          className="cursor-pointer"
          style={{
            ...getDialogueBoxCss({
              borderStyle: theme.dialogueBorderStyle,
              borderColor: theme.borderColor,
              backgroundColor: dialogueBackground,
              unit,
              variant: 'dialogue',
            }),
            color: theme.textColor,
            padding: `${metrics.dialoguePadY}px ${metrics.dialoguePadX}px`,
          }}
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            {resolvedSpeaker ? (
              <span
                className="font-bold tracking-wide"
                style={{color: theme.accentColor, fontSize: `${metrics.speakerFontPx}px`}}
              >
                {resolvedSpeaker}
              </span>
            ) : (
              <span className="opacity-65" style={{fontSize: `${Math.round(15 * unit)}px`}}>
                {activeScene.title}
              </span>
            )}
            <div className="flex items-center gap-3">
              {(isTyping || !hasChoices) && (
                <span className="opacity-65" style={{fontSize: `${Math.round(14 * unit)}px`}}>
                  {isTyping
                    ? t('player.clickToCompleteHint')
                    : t('player.clickToContinueHint')}
                </span>
              )}
              <span
                className="opacity-65 tabular-nums"
                style={{fontSize: `${Math.round(15 * unit)}px`}}
              >
                {sceneIndex + 1} / {totalScenes}
              </span>
            </div>
          </div>

          <p
            className="leading-relaxed"
            style={{
              fontSize: `${metrics.dialogueFontPx}px`,
              minHeight: '3em',
            }}
          >
            {typedDialogue}
            {isTyping && (
              <span
                aria-hidden="true"
                className="ms-0.5 inline-block animate-pulse font-bold"
                style={{color: theme.accentColor}}
              >
                ▍
              </span>
            )}
          </p>

          {!isTyping && hasChoices && (
            <div
              className="flex flex-col"
              style={{
                marginTop: `${Math.round(14 * unit)}px`,
                gap: `${Math.round(8 * unit)}px`,
              }}
            >
              {activeChoices.map((choice, cIdx) => {
                const choiceLabel =
                  resolveChoiceLabel(
                    choice,
                    activePlayerLang,
                    primaryGameLanguage,
                  ).trim() || `${cIdx + 1}`;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      unlockTypewriterAudio();
                      onChooseOption(choice.targetSceneId);
                    }}
                    className="flex w-full items-center justify-between gap-3 text-start font-semibold transition-transform hover:translate-x-0.5 active:scale-[0.99]"
                    style={{
                      ...getDialogueBoxCss({
                        borderStyle: theme.dialogueBorderStyle,
                        borderColor: theme.accentColor,
                        backgroundColor: 'rgba(7, 10, 20, 0.72)',
                        unit,
                        variant: 'button',
                        isAccentOverride: true,
                      }),
                      color: theme.textColor,
                      padding: `${Math.round(9 * unit)}px ${Math.round(14 * unit)}px`,
                      fontSize: `${Math.round(16 * unit)}px`,
                    }}
                  >
                    <span>{choiceLabel}</span>
                    <ArrowRight
                      className={`shrink-0 ${activeDir === 'rtl' ? 'rotate-180' : ''}`}
                      style={{
                        width: `${Math.round(16 * unit)}px`,
                        height: `${Math.round(16 * unit)}px`,
                        color: theme.accentColor,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div
            className="flex items-center justify-between gap-3 border-t border-white/10"
            style={{
              marginTop: `${Math.round(16 * unit)}px`,
              paddingTop: `${Math.round(12 * unit)}px`,
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPrevScene();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border font-medium transition-opacity hover:opacity-90"
              style={{
                borderColor: `${theme.borderColor}88`,
                color: theme.textColor,
                padding: `${Math.round(8 * unit)}px ${Math.round(16 * unit)}px`,
                fontSize: `${Math.round(15 * unit)}px`,
              }}
            >
              <ArrowLeft className={`h-4 w-4 shrink-0 ${activeDir === 'rtl' ? 'rotate-180' : ''}`} />
              <span>
                {sceneHistoryLength === 0 && sceneIndex === 0
                  ? t('player.backToMenu')
                  : t('player.prevScene')}
              </span>
            </button>

            {(isTyping || !hasChoices) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAdvanceOrComplete();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg font-semibold text-[#070A14] transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.accentColor,
                  padding: `${Math.round(8 * unit)}px ${Math.round(18 * unit)}px`,
                  fontSize: `${Math.round(15 * unit)}px`,
                }}
              >
                <span>
                  {isTyping
                    ? t('player.completeText')
                    : linearNextResult === 'ended'
                      ? t('player.finishStory')
                      : t('player.nextScene')}
                </span>
                <ArrowRight className={`h-4 w-4 shrink-0 ${activeDir === 'rtl' ? 'rotate-180' : ''}`} />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
