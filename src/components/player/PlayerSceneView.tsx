import {useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FastForward,
  History,
  Menu,
  Play,
} from 'lucide-react';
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
  canGoBack: boolean;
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
  isAutoPlay: boolean;
  isSkipRead: boolean;
  allGameLanguages: CustomGameLanguage[];
  activePlayerLang: string;
  primaryGameLanguage: LanguageCode;
  languageSwitcherLayout: LanguageSwitcherLayout;
  langMenuOpen: boolean;
  onSetLangMenuOpen: (updater: boolean | ((open: boolean) => boolean)) => void;
  onSelectLanguage: (code: string) => void;
  onAdvanceOrComplete: (eventDetail?: number) => void;
  onPrevScene: () => void;
  onChooseOption: (choice: SceneChoice, resolvedLabel: string) => void;
  onOpenHistory: () => void;
  onToggleAutoPlay: () => void;
  onToggleSkipRead: () => void;
  onOpenSystemMenu: () => void;
}

export function PlayerSceneView({
  activeScene,
  canGoBack,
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
  isAutoPlay,
  isSkipRead,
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
  onOpenHistory,
  onToggleAutoPlay,
  onToggleSkipRead,
  onOpenSystemMenu,
}: PlayerSceneViewProps) {
  const {t} = useI18n();
  const [failedBgUrl, setFailedBgUrl] = useState<string | null>(null);
  const canShowSceneBg = Boolean(processedSceneBgUrl && processedSceneBgUrl !== failedBgUrl);
  const activeDir = getLanguageDirection(activePlayerLang);

  const quickFontPx = `${Math.max(11, Math.round(13 * unit))}px`;
  const quickPad = `${Math.max(5, Math.round(6 * unit))}px ${Math.max(8, Math.round(11 * unit))}px`;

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
          onClick={(e) => onAdvanceOrComplete(e.detail)}
          className="cursor-pointer touch-manipulation"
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
          {resolvedSpeaker && (
            <div className="mb-2 flex items-center justify-between gap-3">
              <span
                className="font-bold tracking-wide"
                style={{color: theme.accentColor, fontSize: `${metrics.speakerFontPx}px`}}
              >
                {resolvedSpeaker}
              </span>
            </div>
          )}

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
            {!isTyping && !hasChoices && showDialogueBox && (
              <span
                aria-hidden="true"
                className="ms-1.5 inline-block align-baseline text-[0.8em] opacity-85 animate-bounce motion-reduce:animate-none"
                style={{color: theme.accentColor}}
              >
                ▾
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
              {activeChoices.map((choice) => {
                const choiceLabel = resolveChoiceLabel(
                  choice,
                  activePlayerLang,
                  primaryGameLanguage,
                ).trim();
                if (!choiceLabel) return null;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      unlockTypewriterAudio();
                      onChooseOption(choice, choiceLabel);
                    }}
                    className="flex w-full touch-manipulation items-center justify-between gap-3 text-start font-semibold transition-transform hover:translate-x-0.5 active:scale-[0.99]"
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
            className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10"
            style={{
              marginTop: `${Math.round(14 * unit)}px`,
              paddingTop: `${Math.round(10 * unit)}px`,
            }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={!canGoBack}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!canGoBack) return;
                  onPrevScene();
                }}
                className="inline-flex touch-manipulation items-center gap-1.5 rounded-lg border font-medium transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
                style={{
                  borderColor: `${theme.borderColor}88`,
                  color: theme.textColor,
                  padding: `${Math.round(7 * unit)}px ${Math.round(14 * unit)}px`,
                  fontSize: `${Math.round(14 * unit)}px`,
                }}
              >
                <ArrowLeft
                  className={`h-4 w-4 shrink-0 ${activeDir === 'rtl' ? 'rotate-180' : ''}`}
                />
                <span>{t('player.backBtn')}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenHistory();
                }}
                className="inline-flex touch-manipulation items-center gap-1 rounded-lg border border-white/15 bg-black/30 font-medium text-white/90 transition-colors hover:bg-white/10"
                style={{padding: quickPad, fontSize: quickFontPx}}
              >
                <History className="h-3.5 w-3.5 shrink-0" />
                <span>{t('player.historyBtn')}</span>
              </button>

              <button
                type="button"
                aria-pressed={isAutoPlay}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleAutoPlay();
                }}
                className={`inline-flex touch-manipulation items-center gap-1 rounded-lg border font-medium transition-colors ${
                  isAutoPlay ? 'font-bold' : 'border-white/15 bg-black/30 text-white/90 hover:bg-white/10'
                }`}
                style={{
                  padding: quickPad,
                  fontSize: quickFontPx,
                  ...(isAutoPlay
                    ? {
                        borderColor: theme.accentColor,
                        backgroundColor: 'rgba(245, 176, 65, 0.2)',
                        color: theme.accentColor,
                      }
                    : {}),
                }}
              >
                <Play className="h-3 w-3 shrink-0" />
                <span>{isAutoPlay ? t('player.autoPlayActive') : t('player.autoPlay')}</span>
              </button>

              <button
                type="button"
                aria-pressed={isSkipRead}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSkipRead();
                }}
                className={`inline-flex touch-manipulation items-center gap-1 rounded-lg border font-medium transition-colors ${
                  isSkipRead ? 'font-bold' : 'border-white/15 bg-black/30 text-white/90 hover:bg-white/10'
                }`}
                style={{
                  padding: quickPad,
                  fontSize: quickFontPx,
                  ...(isSkipRead
                    ? {
                        borderColor: theme.accentColor,
                        backgroundColor: 'rgba(245, 176, 65, 0.2)',
                        color: theme.accentColor,
                      }
                    : {}),
                }}
              >
                <FastForward className="h-3.5 w-3.5 shrink-0" />
                <span>{isSkipRead ? t('player.skipReadActive') : t('player.skipRead')}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSystemMenu();
                }}
                className="inline-flex touch-manipulation items-center gap-1 rounded-lg border border-white/15 bg-black/30 font-medium text-white/90 transition-colors hover:bg-white/10"
                style={{padding: quickPad, fontSize: quickFontPx}}
              >
                <Menu className="h-3.5 w-3.5 shrink-0" />
                <span>{t('player.menuBtn')}</span>
              </button>
            </div>

            {(isTyping || !hasChoices) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAdvanceOrComplete(e.detail);
                }}
                className="inline-flex touch-manipulation items-center gap-1.5 rounded-lg font-semibold text-[#070A14] transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.accentColor,
                  padding: `${Math.round(7 * unit)}px ${Math.round(16 * unit)}px`,
                  fontSize: `${Math.round(14 * unit)}px`,
                }}
              >
                <span>
                  {isTyping
                    ? t('player.completeText')
                    : linearNextResult === 'ended'
                      ? t('player.finishStory')
                      : t('player.nextScene')}
                </span>
                <ArrowRight
                  className={`h-4 w-4 shrink-0 ${activeDir === 'rtl' ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
