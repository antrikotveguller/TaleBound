import {useState} from 'react';
import {
  Award,
  FolderOpen,
  Image as ImageIcon,
  LogOut,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {getLanguageDirection} from '../../utils/gameLanguages';
import {useI18n} from '../../i18n/I18nContext';
import {
  CustomGameLanguage,
  GameResolutionSpec,
  LanguageSwitcherLayout,
  MainMenuSettings,
  MenuElementAction,
  MenuElementLayout,
  ThemeSettings,
} from '../../types/project';
import {ResolvedMainMenuTexts} from '../../utils/gameLanguages';
import {getMenuButtonGroupAlignItems, getMenuButtonStyle} from '../../utils/menuButtonStyle';
import {computeMenuElementCssBox, sanitizeMenuLayout} from '../../utils/menuLayout';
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
  logoUrl?: string;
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
  hasSavedGames?: boolean;
  onStartGame: () => void;
  onContinueGame?: () => void;
  onOpenLoadModal?: () => void;
  onOpenSaveModal?: () => void;
  onOpenGallery?: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onExitGame?: () => void;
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
  logoUrl,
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
  hasSavedGames,
  onStartGame,
  onContinueGame,
  onOpenLoadModal,
  onOpenSaveModal,
  onOpenGallery,
  onOpenSettings,
  onOpenCredits,
  onExitGame,
  onUnlockMenuMusic,
}: PlayerMainMenuProps) {
  const {t} = useI18n();
  const [failedBgUrl, setFailedBgUrl] = useState<string | null>(null);
  const canShowMenuBg = Boolean(processedMenuBgUrl && processedMenuBgUrl !== failedBgUrl);

  const customLayout = mainMenu.menuLayout?.enabled
    ? sanitizeMenuLayout(mainMenu.menuLayout)
    : null;

  const triggerAction = (action: MenuElementAction | undefined) => {
    unlockTypewriterAudio();
    switch (action) {
      case 'play':
      case 'new-game':
        onStartGame();
        break;
      case 'continue':
        if (hasSavedGames && onContinueGame) onContinueGame();
        break;
      case 'load':
        onOpenLoadModal?.();
        break;
      case 'save':
        onOpenSaveModal?.();
        break;
      case 'settings':
        onOpenSettings();
        break;
      case 'gallery':
        onOpenGallery?.();
        break;
      case 'about':
        onOpenCredits();
        break;
      case 'quit':
        onExitGame?.();
        break;
      default:
        break;
    }
  };

  const getElementLabel = (el: MenuElementLayout): string => {
    if (el.kind === 'custom' && el.label && el.label.trim()) return el.label.trim();
    switch (el.kind) {
      case 'title':
        return resolvedMenu.gameTitle.trim();
      case 'subtitle':
        return resolvedMenu.gameSubtitle.trim();
      case 'play':
        return resolvedMenu.startButtonText.trim() || t('preview.defaultStartBtn');
      case 'continue':
        return resolvedMenu.continueButtonText.trim() || t('player.continueBtn');
      case 'new-game':
        return resolvedMenu.newGameButtonText.trim() || t('player.newGameBtn');
      case 'load':
        return resolvedMenu.loadButtonText.trim() || t('player.loadBtn');
      case 'save':
        return resolvedMenu.saveButtonText.trim() || t('player.saveBtn');
      case 'settings':
        return resolvedMenu.settingsButtonText.trim() || t('player.settingsTitle');
      case 'gallery':
        return resolvedMenu.galleryButtonText.trim() || t('player.galleryBtn');
      case 'about':
        return resolvedMenu.creditsButtonText.trim() || t('player.creditsTitleFallback');
      case 'quit':
        return resolvedMenu.exitButtonText.trim() || t('player.exitBtn');
      default:
        return el.label || '';
    }
  };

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
          className="pointer-events-none absolute inset-0 z-30"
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

      {customLayout ? (
        <div
          dir={getLanguageDirection(activePlayerLang)}
          data-testid="custom-menu-stage"
          className="absolute inset-0 z-10"
        >
          {customLayout.elements
            .filter((el) => el.visible)
            .map((el) => {
              const box = computeMenuElementCssBox(el, resSpec.width, resSpec.height);
              const labelText = getElementLabel(el);

              if (el.kind === 'logo') {
                if (!logoUrl) return null;
                return (
                  <div key={el.id} style={box} className="flex items-center justify-center">
                    <img
                      src={logoUrl}
                      alt={mainMenu.gameTitle}
                      className="h-full w-full object-contain"
                    />
                  </div>
                );
              }

              if (el.kind === 'title') {
                if (!labelText) return null;
                return (
                  <h1
                    key={el.id}
                    style={{
                      ...box,
                      color: theme.textColor,
                      fontSize: `${metrics.menuTitlePx}px`,
                      lineHeight: 1.15,
                    }}
                    className="flex items-center justify-center text-center font-bold tracking-tight"
                  >
                    {labelText}
                  </h1>
                );
              }

              if (el.kind === 'subtitle') {
                if (!labelText) return null;
                return (
                  <p
                    key={el.id}
                    style={{
                      ...box,
                      color: theme.textColor,
                      fontSize: `${metrics.menuSubtitlePx}px`,
                    }}
                    className="flex items-center justify-center text-center leading-relaxed opacity-90"
                  >
                    {labelText}
                  </p>
                );
              }

              const resolvedAction: MenuElementAction =
                el.kind === 'custom'
                  ? el.action ?? 'none'
                  : (el.kind as MenuElementAction);
              const isContinueDisabled = resolvedAction === 'continue' && !hasSavedGames;

              return (
                <button
                  key={el.id}
                  type="button"
                  data-menu-item-id={el.id}
                  disabled={isContinueDisabled}
                  onClick={() => triggerAction(resolvedAction)}
                  className="tb-menu-btn flex items-center justify-center whitespace-nowrap font-semibold active:scale-95 disabled:cursor-not-allowed disabled:opacity-70 disabled:saturate-50"
                  style={{
                    ...box,
                    ...getMenuButtonStyle({
                      mainMenu,
                      theme,
                      unit,
                      isPrimary: el.kind === 'play',
                    }),
                    fontSize: `${el.kind === 'play' ? metrics.menuBtnFontPx : Math.round(17 * unit)}px`,
                  }}
                >
                  {labelText}
                </button>
              );
            })}
        </div>
      ) : (
        <div
          dir={getLanguageDirection(activePlayerLang)}
          className="relative z-10 flex h-full flex-col items-center justify-center text-center"
          style={{padding: `0 ${Math.round(resSpec.width * 0.07)}px`}}
        >
          {logoUrl && (
            <img
              src={logoUrl}
              alt={mainMenu.gameTitle}
              style={{
                maxHeight: `${Math.round(110 * unit)}px`,
                marginBottom: `${Math.round(14 * unit)}px`,
              }}
              className="object-contain"
            />
          )}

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
              marginTop: `${Math.round(32 * unit)}px`,
              alignItems: getMenuButtonGroupAlignItems(mainMenu.buttonAlign),
            }}
          >
            <div
              className="flex flex-col items-stretch"
              style={{
                gap: `${Math.round(12 * unit)}px`,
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

              {mainMenu.showContinueButton !== false && onContinueGame && (
                <button
                  type="button"
                  disabled={!hasSavedGames}
                  onClick={() => {
                    unlockTypewriterAudio();
                    onContinueGame();
                  }}
                  className="tb-menu-btn inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium active:scale-95 disabled:cursor-not-allowed disabled:opacity-70 disabled:saturate-50"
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
                  <Play
                    style={{
                      width: `${Math.round(17 * unit)}px`,
                      height: `${Math.round(17 * unit)}px`,
                    }}
                  />
                  <span>{resolvedMenu.continueButtonText.trim() || t('player.continueBtn')}</span>
                </button>
              )}

              {mainMenu.showNewGameButton && (
                <button
                  type="button"
                  onClick={onStartGame}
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
                  <RotateCcw
                    style={{
                      width: `${Math.round(17 * unit)}px`,
                      height: `${Math.round(17 * unit)}px`,
                    }}
                  />
                  <span>{resolvedMenu.newGameButtonText.trim() || t('player.newGameBtn')}</span>
                </button>
              )}

              {mainMenu.showLoadButton !== false && onOpenLoadModal && (
                <button
                  type="button"
                  onClick={() => {
                    unlockTypewriterAudio();
                    onOpenLoadModal();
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
                  <FolderOpen
                    style={{
                      width: `${Math.round(18 * unit)}px`,
                      height: `${Math.round(18 * unit)}px`,
                      color: 'currentColor',
                    }}
                  />
                  <span>{resolvedMenu.loadButtonText.trim() || t('player.loadBtn')}</span>
                </button>
              )}

              {mainMenu.showGalleryButton && onOpenGallery && (
                <button
                  type="button"
                  onClick={() => {
                    unlockTypewriterAudio();
                    onOpenGallery();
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
                  <ImageIcon
                    style={{
                      width: `${Math.round(18 * unit)}px`,
                      height: `${Math.round(18 * unit)}px`,
                    }}
                  />
                  <span>{resolvedMenu.galleryButtonText.trim() || t('player.galleryBtn')}</span>
                </button>
              )}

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

              {mainMenu.showExitButton && onExitGame && (
                <button
                  type="button"
                  onClick={onExitGame}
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
                  <LogOut
                    style={{
                      width: `${Math.round(17 * unit)}px`,
                      height: `${Math.round(17 * unit)}px`,
                    }}
                  />
                  <span>{resolvedMenu.exitButtonText.trim() || t('player.exitBtn')}</span>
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
      )}
    </>
  );
}
