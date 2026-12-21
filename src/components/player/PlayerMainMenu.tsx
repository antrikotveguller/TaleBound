import {useState} from 'react';
import {Award, Play, SlidersHorizontal} from 'lucide-react';
import {getLanguageDirection} from '../../data/turkicLanguages';
import {useI18n} from '../../i18n/I18nContext';
import {
  CustomGameLanguage,
  GameResolutionSpec,
  LanguageSwitcherLayout,
  MainMenuSettings,
  ThemeSettings,
} from '../../types/project';
import {ResolvedMainMenuTexts} from '../../utils/gameLanguages';
import {getMenuButtonGroupAlignItems, getMenuButtonStyle} from '../../utils/menuButtonStyle';
import {StageTypographyMetrics} from '../../utils/resolution';
import {unlockTypewriterAudio} from '../../utils/typewriterAudio';
import {GenreStageBackdrop} from '../ScenePreviewStage';
import {PlayerLanguageSwitcher} from './PlayerLanguageSwitcher';

interface PlayerMainMenuProps {
  mainMenu: MainMenuSettings;
  theme: ThemeSettings;
  resSpec: GameResolutionSpec;
  metrics: StageTypographyMetrics;
  unit: number;
  resolvedMenu: ResolvedMainMenuTexts;
  processedMenuBgUrl?: string;
  isMenuBgCrisp: boolean;
  allGameLanguages: CustomGameLanguage[];
  activePlayerLang: string;
  languageSwitcherLayout: LanguageSwitcherLayout;
  langMenuOpen: boolean;
  onSetLangMenuOpen: (updater: boolean | ((open: boolean) => boolean)) => void;
  onSelectLanguage: (code: string) => void;
  isAudioPlaying: boolean;
  isMuted: boolean;
  audioHint: string | null;
  onStartGame: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onUnlockMenuMusic: (assetId: string | null) => void;
}

export function PlayerMainMenu({
  mainMenu,
  theme,
  resSpec,
  metrics,
  unit,
  resolvedMenu,
  processedMenuBgUrl,
  isMenuBgCrisp,
  allGameLanguages,
  activePlayerLang,
  languageSwitcherLayout,
  langMenuOpen,
  onSetLangMenuOpen,
  onSelectLanguage,
  isAudioPlaying,
  isMuted,
  audioHint,
  onStartGame,
  onOpenSettings,
  onOpenCredits,
  onUnlockMenuMusic,
}: PlayerMainMenuProps) {
  const {t} = useI18n();
  const [failedBgUrl, setFailedBgUrl] = useState<string | null>(null);
  const canShowMenuBg = Boolean(processedMenuBgUrl && processedMenuBgUrl !== failedBgUrl);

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
        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/35"
      />

      {allGameLanguages.length > 1 && (
        <div
          dir={getLanguageDirection(activePlayerLang)}
          className="pointer-events-none absolute inset-0 z-20"
        >
          <div
            className="pointer-events-auto absolute"
            style={{
              top: `${Math.round(20 * unit)}px`,
              insetInlineEnd: `${Math.round(22 * unit)}px`,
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

      <div
        dir={getLanguageDirection(activePlayerLang)}
        className="relative z-10 flex h-full flex-col items-center justify-center text-center"
        style={{padding: `0 ${Math.round(resSpec.width * 0.07)}px`}}
      >
        {resolvedMenu.gameTitle.trim() && (
          <h1
            className="max-w-[85%] font-bold tracking-tight"
            style={{
              color: theme.textColor,
              textWrap: 'balance',
              fontSize: `${metrics.menuTitlePx}px`,
              lineHeight: 1.15,
            }}
          >
            {resolvedMenu.gameTitle}
          </h1>
        )}

        {resolvedMenu.gameSubtitle.trim() && (
          <p
            className="max-w-[78%] leading-relaxed opacity-90"
            style={{
              color: theme.textColor,
              fontSize: `${metrics.menuSubtitlePx}px`,
              marginTop: `${Math.round(14 * unit)}px`,
            }}
          >
            {resolvedMenu.gameSubtitle}
          </p>
        )}

        <div
          className="flex w-full flex-col"
          style={{
            marginTop: `${Math.round(36 * unit)}px`,
            alignItems: getMenuButtonGroupAlignItems(mainMenu.buttonAlign),
          }}
        >
          <div
            className="flex flex-col items-stretch"
            style={{
              gap: `${Math.round(14 * unit)}px`,
              minWidth: `${Math.round(240 * unit)}px`,
              maxWidth: `${Math.round(400 * unit)}px`,
            }}
          >
            <button
              type="button"
              onClick={onStartGame}
              className="tb-menu-btn flex items-center justify-center whitespace-nowrap font-semibold active:scale-95"
              style={{
                ...getMenuButtonStyle({
                  mainMenu,
                  theme,
                  unit,
                  isPrimary: true,
                }),
                padding: `${metrics.menuBtnPadY}px ${metrics.menuBtnPadX}px`,
                fontSize: `${metrics.menuBtnFontPx}px`,
              }}
            >
              {resolvedMenu.startButtonText.trim() || t('preview.defaultStartBtn')}
            </button>

            {mainMenu.showSettingsButton && (
              <button
                type="button"
                onClick={() => {
                  unlockTypewriterAudio();
                  onOpenSettings();
                }}
                className="tb-menu-btn inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium active:scale-95"
                style={{
                  ...getMenuButtonStyle({
                    mainMenu,
                    theme,
                    unit,
                    isPrimary: false,
                  }),
                  padding: `${metrics.menuBtnPadY}px ${Math.round(22 * unit)}px`,
                  fontSize: `${Math.round(17 * unit)}px`,
                }}
              >
                <SlidersHorizontal
                  style={{
                    width: `${Math.round(18 * unit)}px`,
                    height: `${Math.round(18 * unit)}px`,
                    color: 'currentColor',
                  }}
                />
                <span>
                  {resolvedMenu.settingsButtonText.trim() || t('player.settingsTitle')}
                </span>
              </button>
            )}

            {mainMenu.showCreditsButton && (
              <button
                type="button"
                onClick={() => {
                  unlockTypewriterAudio();
                  onOpenCredits();
                }}
                className="tb-menu-btn inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium active:scale-95"
                style={{
                  ...getMenuButtonStyle({
                    mainMenu,
                    theme,
                    unit,
                    isPrimary: false,
                  }),
                  padding: `${metrics.menuBtnPadY}px ${Math.round(22 * unit)}px`,
                  fontSize: `${Math.round(17 * unit)}px`,
                }}
              >
                <Award
                  style={{
                    width: `${Math.round(18 * unit)}px`,
                    height: `${Math.round(18 * unit)}px`,
                    color: 'currentColor',
                  }}
                />
                <span>
                  {resolvedMenu.creditsButtonText.trim() || t('player.creditsTitleFallback')}
                </span>
              </button>
            )}

            {mainMenu.musicAssetId && !isAudioPlaying && !isMuted && (
              <button
                type="button"
                onClick={() => onUnlockMenuMusic(mainMenu.musicAssetId)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-black/55 font-medium text-white transition-colors hover:bg-black/75"
                style={{
                  padding: `${metrics.menuBtnPadY}px ${Math.round(20 * unit)}px`,
                  fontSize: `${Math.round(16 * unit)}px`,
                }}
              >
                <Play className="h-4 w-4 text-[#F5B041]" />
                <span>{t('player.startMenuMusic')}</span>
              </button>
            )}
          </div>
        </div>

        {audioHint && (
          <p
            className="rounded-lg bg-black/70 text-amber-200"
            style={{
              marginTop: `${Math.round(18 * unit)}px`,
              padding: `${Math.round(8 * unit)}px ${Math.round(16 * unit)}px`,
              fontSize: `${Math.round(15 * unit)}px`,
            }}
          >
            {audioHint}
          </p>
        )}
      </div>
    </>
  );
}
