import {useState} from 'react';
import {ArrowLeft, Home, Maximize2, Minimize2, RotateCcw, Volume2, VolumeX} from 'lucide-react';
import {getLanguageDirection} from '../../data/turkicLanguages';
import {useI18n} from '../../i18n/I18nContext';
import {
  CustomGameLanguage,
  GameResolutionSpec,
  LanguageSwitcherLayout,
  MainMenuSettings,
  ThemeSettings,
} from '../../types/project';
import {getDialogueBoxCss} from '../../utils/dialogueBoxStyle';
import {ResolvedMainMenuTexts} from '../../utils/gameLanguages';
import {StageTypographyMetrics} from '../../utils/resolution';
import {GenreStageBackdrop} from '../ScenePreviewStage';
import {PlayerLanguageSwitcher} from './PlayerLanguageSwitcher';

interface CreditRow {
  label: string;
  text: string;
}

interface PlayerOverlayModalsProps {
  screen: 'settings' | 'credits' | 'ended';
  mainMenu: MainMenuSettings;
  theme: ThemeSettings;
  resSpec: GameResolutionSpec;
  metrics: StageTypographyMetrics;
  unit: number;
  dialogueBackground: string;
  resolvedMenu: ResolvedMainMenuTexts;
  processedMenuBgUrl?: string;
  isMenuBgCrisp: boolean;
  isMuted: boolean;
  volumePct: number;
  onToggleMute: () => void;
  onChangeVolume: (val: number) => void;
  allGameLanguages: CustomGameLanguage[];
  activePlayerLang: string;
  languageSwitcherLayout: LanguageSwitcherLayout;
  langMenuOpen: boolean;
  onSetLangMenuOpen: (updater: boolean | ((open: boolean) => boolean)) => void;
  onSelectLanguage: (code: string) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  creditRows: CreditRow[];
  creditsExtra: string;
  hasCreditsContent: boolean;
  onReturnToMenu: () => void;
  onStartGame: () => void;
}

export function PlayerOverlayModals({
  screen,
  mainMenu,
  theme,
  resSpec,
  metrics,
  unit,
  dialogueBackground,
  resolvedMenu,
  processedMenuBgUrl,
  isMenuBgCrisp,
  isMuted,
  volumePct,
  onToggleMute,
  onChangeVolume,
  allGameLanguages,
  activePlayerLang,
  languageSwitcherLayout,
  langMenuOpen,
  onSetLangMenuOpen,
  onSelectLanguage,
  isFullscreen,
  onToggleFullscreen,
  creditRows,
  creditsExtra,
  hasCreditsContent,
  onReturnToMenu,
  onStartGame,
}: PlayerOverlayModalsProps) {
  const {t} = useI18n();
  const [failedBgUrl, setFailedBgUrl] = useState<string | null>(null);
  const canShowMenuBg = Boolean(processedMenuBgUrl && processedMenuBgUrl !== failedBgUrl);
  const activeDir = getLanguageDirection(activePlayerLang);

  if (screen === 'settings') {
    return (
      <>
        {canShowMenuBg ? (
          <img
            src={processedMenuBgUrl}
            alt={mainMenu.gameTitle}
            referrerPolicy="no-referrer"
            onError={() => setFailedBgUrl(processedMenuBgUrl ?? null)}
            style={{imageRendering: isMenuBgCrisp ? 'pixelated' : 'auto'}}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <GenreStageBackdrop genreId={theme.genreId} accentColor={theme.accentColor} />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/65 to-black/50"
        />

        <div
          className="relative z-10 flex h-full w-full items-center justify-center"
          style={{padding: `${Math.round(24 * unit)}px`}}
        >
          <div
            dir={activeDir}
            className="w-full max-w-[78%]"
            style={{
              ...getDialogueBoxCss({
                borderStyle: theme.dialogueBorderStyle,
                borderColor: theme.borderColor,
                backgroundColor: dialogueBackground,
                unit,
                variant: 'card',
              }),
              color: theme.textColor,
              padding: `${Math.round(26 * unit)}px ${Math.round(30 * unit)}px`,
            }}
          >
            <div
              className="flex items-center justify-between border-b border-white/15"
              style={{
                paddingBottom: `${Math.round(14 * unit)}px`,
                marginBottom: `${Math.round(20 * unit)}px`,
              }}
            >
              <h2
                className="font-bold tracking-tight"
                style={{color: theme.accentColor, fontSize: `${Math.round(28 * unit)}px`}}
              >
                {resolvedMenu.settingsButtonText.trim() || t('player.settingsTitle')}
              </h2>
              <button
                type="button"
                onClick={onReturnToMenu}
                className="inline-flex items-center gap-1.5 rounded-lg border font-medium transition-opacity hover:opacity-90"
                style={{
                  borderColor: `${theme.borderColor}88`,
                  color: theme.textColor,
                  padding: `${Math.round(7 * unit)}px ${Math.round(14 * unit)}px`,
                  fontSize: `${Math.round(15 * unit)}px`,
                }}
              >
                <ArrowLeft
                  className={activeDir === 'rtl' ? 'rotate-180' : ''}
                  style={{width: `${Math.round(16 * unit)}px`, height: `${Math.round(16 * unit)}px`}}
                />
                <span>{t('player.backToMenu')}</span>
              </button>
            </div>

            <div style={{display: 'flex', flexDirection: 'column', gap: `${Math.round(16 * unit)}px`}}>
              {/* Mute / Sound Status */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                <span style={{fontSize: `${Math.round(17 * unit)}px`, fontWeight: 600}}>
                  {t('player.soundStatusLabel')}
                </span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="inline-flex items-center gap-2 rounded-lg border font-semibold transition-colors"
                  style={{
                    borderColor: isMuted ? `${theme.borderColor}88` : theme.accentColor,
                    backgroundColor: isMuted ? 'rgba(0,0,0,0.45)' : theme.accentColor,
                    color: isMuted ? theme.textColor : '#070A14',
                    padding: `${Math.round(8 * unit)}px ${Math.round(16 * unit)}px`,
                    fontSize: `${Math.round(15 * unit)}px`,
                  }}
                >
                  {isMuted ? (
                    <VolumeX style={{width: `${Math.round(16 * unit)}px`, height: `${Math.round(16 * unit)}px`}} />
                  ) : (
                    <Volume2 style={{width: `${Math.round(16 * unit)}px`, height: `${Math.round(16 * unit)}px`}} />
                  )}
                  <span>{isMuted ? t('player.soundOffLabel') : t('player.soundOnLabel')}</span>
                </button>
              </div>

              {/* Volume Slider */}
              <div className="rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                <div className="mb-2 flex items-center justify-between gap-4">
                  <span style={{fontSize: `${Math.round(17 * unit)}px`, fontWeight: 600}}>
                    {t('player.volumeLabel')}
                  </span>
                  <span
                    className="tabular-nums font-semibold"
                    style={{color: theme.accentColor, fontSize: `${Math.round(16 * unit)}px`}}
                  >
                    {isMuted ? '0%' : `${volumePct}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  aria-label={t('player.volumeLabel')}
                  value={isMuted ? 0 : volumePct}
                  onChange={(e) => onChangeVolume(Number(e.target.value))}
                  className="touch-none w-full cursor-pointer"
                  style={{accentColor: theme.accentColor}}
                />
              </div>

              {/* Language Selection */}
              {allGameLanguages.length > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                  <span style={{fontSize: `${Math.round(17 * unit)}px`, fontWeight: 600}}>
                    {t('player.languageLabel')}
                  </span>
                  <PlayerLanguageSwitcher
                    allGameLanguages={allGameLanguages}
                    activePlayerLang={activePlayerLang}
                    layout={languageSwitcherLayout}
                    langMenuOpen={langMenuOpen}
                    onSetLangMenuOpen={onSetLangMenuOpen}
                    onSelectLanguage={onSelectLanguage}
                    theme={theme}
                    unit={unit}
                    compact={false}
                  />
                </div>
              )}

              {/* Fullscreen Shortcut */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                <span style={{fontSize: `${Math.round(17 * unit)}px`, fontWeight: 600}}>
                  {t('player.fullscreenShortcut')}
                </span>
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className="inline-flex items-center gap-2 rounded-lg border font-medium transition-colors hover:bg-white/10"
                  style={{
                    borderColor: `${theme.borderColor}88`,
                    color: theme.textColor,
                    padding: `${Math.round(8 * unit)}px ${Math.round(16 * unit)}px`,
                    fontSize: `${Math.round(15 * unit)}px`,
                  }}
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 style={{width: `${Math.round(16 * unit)}px`, height: `${Math.round(16 * unit)}px`}} />
                      <span>{t('resolution.exitFullscreen')}</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 style={{width: `${Math.round(16 * unit)}px`, height: `${Math.round(16 * unit)}px`}} />
                      <span>{t('resolution.fullscreen')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (screen === 'credits') {
    return (
      <>
        {canShowMenuBg ? (
          <img
            src={processedMenuBgUrl}
            alt={mainMenu.gameTitle}
            referrerPolicy="no-referrer"
            onError={() => setFailedBgUrl(processedMenuBgUrl ?? null)}
            style={{imageRendering: isMenuBgCrisp ? 'pixelated' : 'auto'}}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <GenreStageBackdrop genreId={theme.genreId} accentColor={theme.accentColor} />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/65 to-black/50"
        />

        <div
          className="relative z-10 flex h-full w-full items-center justify-center"
          style={{padding: `${Math.round(24 * unit)}px`}}
        >
          <div
            dir={activeDir}
            className="max-h-[88%] w-full max-w-[78%] overflow-y-auto"
            style={{
              ...getDialogueBoxCss({
                borderStyle: theme.dialogueBorderStyle,
                borderColor: theme.borderColor,
                backgroundColor: dialogueBackground,
                unit,
                variant: 'card',
              }),
              color: theme.textColor,
              padding: `${Math.round(26 * unit)}px ${Math.round(30 * unit)}px`,
            }}
          >
            <div
              className="flex items-center justify-between border-b border-white/15"
              style={{
                paddingBottom: `${Math.round(14 * unit)}px`,
                marginBottom: `${Math.round(20 * unit)}px`,
              }}
            >
              <h2
                className="font-bold tracking-tight"
                style={{color: theme.accentColor, fontSize: `${Math.round(28 * unit)}px`}}
              >
                {resolvedMenu.creditsTitle.trim() || t('player.creditsTitleFallback')}
              </h2>
              <button
                type="button"
                onClick={onReturnToMenu}
                className="inline-flex items-center gap-1.5 rounded-lg border font-medium transition-opacity hover:opacity-90"
                style={{
                  borderColor: `${theme.borderColor}88`,
                  color: theme.textColor,
                  padding: `${Math.round(7 * unit)}px ${Math.round(14 * unit)}px`,
                  fontSize: `${Math.round(15 * unit)}px`,
                }}
              >
                <ArrowLeft
                  className={activeDir === 'rtl' ? 'rotate-180' : ''}
                  style={{width: `${Math.round(16 * unit)}px`, height: `${Math.round(16 * unit)}px`}}
                />
                <span>{t('player.backToMenu')}</span>
              </button>
            </div>

            {hasCreditsContent ? (
              <div style={{display: 'flex', flexDirection: 'column', gap: `${Math.round(14 * unit)}px`}}>
                {creditRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/10 bg-black/25 px-4 py-3"
                  >
                    {row.label && (
                      <div
                        className="font-semibold opacity-80"
                        style={{color: theme.accentColor, fontSize: `${Math.round(14 * unit)}px`}}
                      >
                        {row.label}
                      </div>
                    )}
                    <div
                      className="mt-1 whitespace-pre-line leading-relaxed"
                      style={{fontSize: `${Math.round(18 * unit)}px`}}
                    >
                      {row.text}
                    </div>
                  </div>
                ))}
                {creditsExtra && (
                  <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                    <p
                      className="whitespace-pre-line leading-relaxed opacity-90"
                      style={{fontSize: `${Math.round(16 * unit)}px`}}
                    >
                      {creditsExtra}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p
                className="py-8 text-center opacity-75"
                style={{fontSize: `${Math.round(17 * unit)}px`}}
              >
                {t('player.noCreditsEntered')}
              </p>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <GenreStageBackdrop genreId={theme.genreId} accentColor={theme.accentColor} />
      <div
        dir={activeDir}
        className="relative z-10 flex h-full flex-col items-center justify-center text-center"
        style={{padding: `0 ${Math.round(resSpec.width * 0.07)}px`}}
      >
        <h2
          className="font-display font-bold"
          style={{
            color: theme.textColor,
            fontSize: `${Math.round(44 * unit)}px`,
          }}
        >
          {t('player.storyFinishedTitle')}
        </h2>
        <p
          className="max-w-[78%] opacity-80"
          style={{
            color: theme.textColor,
            fontSize: `${metrics.menuSubtitlePx}px`,
            marginTop: `${Math.round(12 * unit)}px`,
          }}
        >
          {t('player.storyFinishedSubtitle')}
        </p>

        <div
          className="flex flex-wrap items-center justify-center"
          style={{marginTop: `${Math.round(32 * unit)}px`, gap: `${Math.round(14 * unit)}px`}}
        >
          <button
            type="button"
            onClick={onStartGame}
            className="inline-flex items-center gap-2 font-semibold text-[#070A14]"
            style={{
              ...getDialogueBoxCss({
                borderStyle: theme.dialogueBorderStyle,
                borderColor: theme.accentColor,
                backgroundColor: theme.accentColor,
                unit,
                variant: 'button',
                isAccentOverride: true,
              }),
              color: '#070A14',
              padding: `${metrics.menuBtnPadY}px ${metrics.menuBtnPadX}px`,
              fontSize: `${metrics.menuBtnFontPx}px`,
            }}
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t('player.replayFromStart')}</span>
          </button>

          <button
            type="button"
            onClick={onReturnToMenu}
            className="inline-flex items-center gap-2 font-medium"
            style={{
              ...getDialogueBoxCss({
                borderStyle: theme.dialogueBorderStyle,
                borderColor: theme.borderColor,
                backgroundColor: dialogueBackground,
                unit,
                variant: 'button',
              }),
              color: theme.textColor,
              padding: `${metrics.menuBtnPadY}px ${metrics.menuBtnPadX}px`,
              fontSize: `${metrics.menuBtnFontPx}px`,
            }}
          >
            <Home className="h-4 w-4" />
            <span>{t('player.backToMenu')}</span>
          </button>
        </div>
      </div>
    </>
  );
}
