import {Home, Languages, Maximize2, Menu, Minimize2, Volume2, VolumeX, X} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import {CustomGameLanguage, GameResolutionSpec} from '../../types/project';

export type PlayerScreen =
  | 'engine-intro'
  | 'dev-intro'
  | 'menu'
  | 'settings'
  | 'credits'
  | 'playing'
  | 'ended';

interface PlayerTopBarProps {
  gameTitle: string;
  screen: PlayerScreen;
  settingsButtonLabel: string;
  creditsTitleLabel: string;
  activeSpeaker?: string;
  resSpec: GameResolutionSpec;
  allGameLanguages: CustomGameLanguage[];
  activePlayerLang: string;
  onSelectLanguage: (code: string) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenSystemMenu: () => void;
  onReturnToMenu: () => void;
  onClose: () => void;
}

export function PlayerTopBar({
  gameTitle,
  screen,
  settingsButtonLabel,
  creditsTitleLabel,
  activeSpeaker,
  resSpec,
  allGameLanguages,
  activePlayerLang,
  onSelectLanguage,
  isFullscreen,
  onToggleFullscreen,
  isMuted,
  onToggleMute,
  onOpenSystemMenu,
  onReturnToMenu,
  onClose,
}: PlayerTopBarProps) {
  const {t} = useI18n();

  const subtitleText =
    screen === 'engine-intro'
      ? t('player.openingLabel')
      : screen === 'dev-intro'
        ? t('player.devIntroLabel')
        : screen === 'menu'
          ? t('player.menuLabel')
          : screen === 'settings'
            ? settingsButtonLabel || t('player.settingsTitle')
            : screen === 'credits'
              ? creditsTitleLabel || t('player.creditsTitleFallback')
              : screen === 'ended'
                ? t('player.endLabel')
                : activeSpeaker?.trim() || '';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 sm:gap-3 sm:px-6 sm:py-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <span className="truncate font-display text-sm font-semibold text-[var(--ui-text)]">
          {gameTitle || t('appName')}
        </span>
        {subtitleText && (
          <>
            <span aria-hidden="true" className="hidden text-[var(--ui-text-subtle)] sm:inline">
              ·
            </span>
            <span className="hidden truncate text-xs text-[var(--ui-text-muted)] whitespace-nowrap sm:inline">
              {subtitleText}
            </span>
          </>
        )}
        <span className="font-studio-mono hidden rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-1.5 py-0.5 text-[11px] text-[var(--ui-accent-fg)] tabular-nums sm:inline-block">
          {resSpec.width}×{resSpec.height} ({resSpec.aspectRatioLabel})
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {allGameLanguages.length > 1 && (
          <div className="hidden items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 md:flex">
            <Languages className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <select
              aria-label={t('player.languageLabel')}
              value={activePlayerLang}
              onChange={(e) => onSelectLanguage(e.target.value)}
              className="bg-transparent text-xs font-medium text-[var(--ui-text)] focus:outline-none"
            >
              {allGameLanguages.map((lang) => (
                <option
                  key={lang.code}
                  value={lang.code}
                  className="bg-[var(--ui-surface)] text-[var(--ui-text)]"
                >
                  {lang.name} ({lang.code.toUpperCase()})
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? t('resolution.exitFullscreen') : t('resolution.fullscreen')}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap sm:min-w-0 sm:px-3"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" aria-hidden="true" />
              <span className="hidden sm:inline">{t('resolution.exitFullscreen')}</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" aria-hidden="true" />
              <span className="hidden sm:inline">{t('resolution.fullscreen')}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? t('player.unmute') : t('player.mute')}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap sm:min-w-0 sm:px-3"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-[var(--ui-text-muted)]" aria-hidden="true" />
              <span className="hidden sm:inline">{t('player.unmute')}</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" aria-hidden="true" />
              <span className="hidden sm:inline">{t('player.mute')}</span>
            </>
          )}
        </button>

        {screen === 'playing' && (
          <button
            type="button"
            onClick={onOpenSystemMenu}
            aria-label={t('player.menuBtn')}
            data-testid="player-topbar-menu-btn"
            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
          >
            <Menu className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('player.menuBtn')}</span>
          </button>
        )}

        {(screen === 'settings' || screen === 'credits' || screen === 'ended') && (
          <button
            type="button"
            onClick={onReturnToMenu}
            aria-label={t('player.backToMenu')}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap sm:min-w-0 sm:px-3"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('player.backToMenu')}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label={t('player.close')}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] whitespace-nowrap sm:min-w-0 sm:px-3"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{t('player.close')}</span>
        </button>
      </div>
    </div>
  );
}
