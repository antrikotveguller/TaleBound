import {memo, useEffect, useId, useRef, useState} from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Coffee,
  Download,
  FilePlus2,
  Loader2,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Play,
  Settings,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import {useFullscreen} from '../hooks/useFullscreen';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {useI18n} from '../i18n/I18nContext';
import {SaveStatus, UiThemeId} from '../types/project';

interface StudioHeaderProps {
  saveStatus: SaveStatus;
  uiTheme: UiThemeId;
  onChangeUiTheme: (theme: UiThemeId) => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  onOpenGuide: () => void;
  onOpenLegal: () => void;
  onOpenPlayer: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onRequestNewProject: () => void;
}

const LOGO_SRC = `${import.meta.env.BASE_URL}icons/icon-192.png`;

const QUICK_THEME_OPTIONS: Array<{
  id: UiThemeId;
  icon: typeof Moon;
}> = [
  {id: 'dark', icon: Moon},
  {id: 'light', icon: Sun},
  {id: 'warm-earth', icon: Coffee},
];

function renderBidiSafeLabel(label: string) {
  const parts = label.split(/(\.(?:talebound\.zip|zip|html|json))/gi);
  if (parts.length === 1) return label;
  return parts.map((part, idx) =>
    /^\.(?:talebound\.zip|zip|html|json)$/i.test(part) ? (
      <span key={idx} dir="ltr" className="bidi-isolate inline-block">
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export const StudioHeader = memo(function StudioHeader({
  saveStatus,
  uiTheme,
  onChangeUiTheme,
  onOpenSettings,
  onOpenAbout,
  onOpenGuide,
  onOpenLegal,
  onOpenPlayer,
  onExportJson,
  onImportJson,
  onRequestNewProject,
}: StudioHeaderProps) {
  const {t} = useI18n();
  const isOnline = useOnlineStatus();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isIOSGuideOpen, setIsIOSGuideOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const documentRootRef = useRef<HTMLElement | null>(
    typeof document !== 'undefined' ? document.documentElement : null,
  );
  const {isFullscreen, toggleFullscreen} = useFullscreen(documentRootRef);
  const {isInstallable, isIOS, install} = usePWAInstall();
  const canShowInstall = isInstallable || isIOS;
  const menuId = useId();

  useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (menuContainerRef.current && target && !menuContainerRef.current.contains(target)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJson(file);
    }
    e.target.value = '';
  };

  const runMenuAction = (action: () => void) => {
    setIsMenuOpen(false);
    action();
  };

  const handleInstallClick = () => {
    if (isInstallable) {
      void install();
      return;
    }
    if (isIOS) {
      setIsIOSGuideOpen(true);
    }
  };

  useEffect(() => {
    if (!isIOSGuideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsIOSGuideOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isIOSGuideOpen]);

  return (
    <header className="relative z-40 border-b border-[var(--ui-border)] bg-[var(--ui-surface)]">
      {/* Keep file input mounted at header root so closing the dropdown never cancels selection */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".zip,.talebound.zip,.json,application/zip,application/x-zip-compressed,application/json"
        onChange={handleFileChange}
        className="sr-only"
        aria-label={t('header.importJsonAria')}
      />

      <div className="mx-auto flex w-full max-w-[1680px] flex-nowrap items-center justify-between gap-1.5 px-3 py-2.5 sm:gap-2 sm:px-6 sm:py-3 lg:px-8">
        {/* Start Group: Brand + Calm Non-Button Save Status */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[#070A14] p-0.5 sm:h-9 sm:w-9">
            <img
              src={LOGO_SRC}
              alt={t('splash.logoAlt')}
              referrerPolicy="no-referrer"
              className="pixelated-art h-full w-full rounded object-contain"
            />
          </div>
          <span
            dir="ltr"
            className="font-display shrink-0 text-[15px] font-bold tracking-tight text-[var(--ui-text)] whitespace-nowrap bidi-isolate sm:text-lg"
          >
            {t('appName')}
          </span>

          {(() => {
            const statusLabel =
              saveStatus === 'saving'
                ? t('header.saving')
                : saveStatus === 'saved'
                  ? t('header.saved')
                  : saveStatus === 'error'
                    ? t('header.saveError')
                    : undefined;
            return (
              <div
                aria-live="polite"
                title={statusLabel}
                aria-label={statusLabel}
                className="hidden min-[430px]:inline-flex min-w-0 items-center gap-1 rounded-md bg-[var(--ui-surface-2)]/70 px-1.5 py-0.5 text-[11px] font-medium text-[var(--ui-text-muted)] whitespace-nowrap sm:gap-1.5 sm:px-2 sm:text-xs"
              >
                {saveStatus === 'saving' && (
                  <>
                    <Loader2 className="h-3 w-3 shrink-0 animate-spin text-[var(--ui-accent-fg)] sm:h-3.5 sm:w-3.5" />
                    <span className="hidden text-[var(--ui-text)] sm:inline">{t('header.saving')}</span>
                  </>
                )}
                {saveStatus === 'saved' && (
                  <>
                    <Check className="h-3 w-3 shrink-0 text-[var(--ui-success)] sm:h-3.5 sm:w-3.5" />
                    <span className="hidden sm:inline">{t('header.saved')}</span>
                  </>
                )}
                {saveStatus === 'error' && (
                  <>
                    <AlertCircle className="h-3 w-3 shrink-0 text-[var(--ui-danger)] sm:h-3.5 sm:w-3.5" />
                    <span className="hidden text-[var(--ui-danger-text)] sm:inline">
                      {t('header.saveError')}
                    </span>
                  </>
                )}
              </div>
            );
          })()}

          {!isOnline && (
            <div
              role="status"
              aria-live="polite"
              title={t('header.offlineBadgeAria')}
              aria-label={t('header.offlineBadgeAria')}
              className="inline-flex min-w-0 items-center gap-1 rounded-md border border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ui-warning-text)] whitespace-nowrap sm:px-2 sm:text-xs"
            >
              <WifiOff className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">{t('header.offlineBadge')}</span>
            </div>
          )}
        </div>

        {/* Right Group: Primary CTA + Fullscreen + Organized Dropdown Menu */}
        <div className="flex shrink-0 flex-nowrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenPlayer}
            className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] sm:px-3.5 sm:py-2 sm:text-xs"
          >
            <Play className="h-3.5 w-3.5 shrink-0" />
            <span>{t('header.previewGame')}</span>
          </button>

          {canShowInstall && (
            <button
              type="button"
              onClick={handleInstallClick}
              aria-label={t('header.installAppAria')}
              title={t('header.installApp')}
              className="hidden min-[430px]:inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2 py-1.5 text-[11px] font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] sm:px-2.5 sm:py-2 sm:text-xs"
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">{t('header.installApp')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? t('resolution.exitFullscreen') : t('resolution.fullscreen')}
            title={isFullscreen ? t('resolution.exitFullscreen') : t('resolution.fullscreen')}
            className={`inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] sm:px-2.5 sm:py-2 sm:text-xs ${
              isFullscreen
                ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
            )}
            <span className="hidden md:inline">
              {isFullscreen ? t('resolution.exitFullscreen') : t('resolution.fullscreen')}
            </span>
          </button>

          <div ref={menuContainerRef} className="relative shrink-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
              aria-controls={menuId}
              aria-label={t('header.menuAria')}
              className={`inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] sm:px-3 sm:py-2 sm:text-xs ${
                isMenuOpen
                  ? 'border-[var(--ui-accent)] bg-[var(--ui-surface-hover)] text-[var(--ui-text)]'
                  : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]'
              }`}
            >
              <Menu className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
              <span className="hidden min-[430px]:inline">{t('header.menuBtn')}</span>
            </button>

            {isMenuOpen && (
              <div
                id={menuId}
                role="menu"
                aria-label={t('header.menuBtn')}
                className="tb-header-menu z-50 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1.5 shadow-2xl"
              >
                {/* 1. Proje */}
                <div role="group" aria-label={t('header.menuSectionProject')}>
                  <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--ui-text-subtle)] uppercase">
                    {t('header.menuSectionProject')}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runMenuAction(onExportJson)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left tb-text-left text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0 text-[var(--ui-text-muted)]" />
                    <span>{renderBidiSafeLabel(t('header.exportJson'))}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runMenuAction(() => fileInputRef.current?.click())}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left tb-text-left text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
                  >
                    <Upload className="h-3.5 w-3.5 shrink-0 text-[var(--ui-text-muted)]" />
                    <span>{t('header.importJson')}</span>
                  </button>

                  <div className="my-1 border-t border-[var(--ui-border)]" role="separator" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runMenuAction(onRequestNewProject)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left tb-text-left text-xs font-medium text-[var(--ui-danger-text)] transition-colors hover:bg-[var(--ui-danger-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-danger)]"
                  >
                    <FilePlus2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{t('header.newProject')}</span>
                  </button>
                </div>

                <div className="my-1.5 border-t border-[var(--ui-border)]" role="separator" />

                {/* 2. Tercihler */}
                <div role="group" aria-label={t('header.menuSectionPreferences')}>
                  <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--ui-text-subtle)] uppercase">
                    {t('header.menuSectionPreferences')}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    aria-label={t('header.settingsAria')}
                    onClick={() => runMenuAction(onOpenSettings)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left tb-text-left text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
                  >
                    <Settings className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
                    <span>{t('header.settings')}</span>
                  </button>

                  <div className="mt-1 flex items-center justify-between gap-2 px-2.5 py-1.5">
                    <span className="text-[11px] font-medium text-[var(--ui-text-muted)]">
                      {t('header.themeSwitcherLabel')}
                    </span>
                    <div
                      role="group"
                      aria-label={t('header.themeSwitcherLabel')}
                      className="inline-flex shrink-0 items-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-0.5"
                    >
                      {QUICK_THEME_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        const active = uiTheme === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => runMenuAction(() => onChangeUiTheme(opt.id))}
                            aria-pressed={active}
                            aria-label={t(`header.uiThemes.${opt.id}`)}
                            title={t(`header.uiThemes.${opt.id}`)}
                            className={`inline-flex items-center justify-center rounded-md px-2 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] ${
                              active
                                ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                                : 'text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="my-1.5 border-t border-[var(--ui-border)]" role="separator" />

                {/* 3. Yardım & Bilgi */}
                <div role="group" aria-label={t('header.menuSectionHelp')}>
                  <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--ui-text-subtle)] uppercase">
                    {t('header.menuSectionHelp')}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    aria-label={t('header.guideAria')}
                    onClick={() => runMenuAction(onOpenGuide)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left tb-text-left text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
                    <span>{t('header.guide')}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    aria-label={t('header.legalTermsAria')}
                    onClick={() => runMenuAction(onOpenLegal)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left tb-text-left text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
                    <span>{t('header.legalTerms')}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    aria-label={t('header.aboutContactAria')}
                    onClick={() => runMenuAction(onOpenAbout)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left tb-text-left text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
                  >
                    <User className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
                    <span>{t('header.aboutContact')}</span>
                  </button>
                  {canShowInstall && (
                    <>
                      <div className="my-1 border-t border-[var(--ui-border)]" role="separator" />
                      <button
                        type="button"
                        role="menuitem"
                        aria-label={t('header.installAppAria')}
                        onClick={() => runMenuAction(handleInstallClick)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left tb-text-left text-xs font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
                      >
                        <Smartphone className="h-3.5 w-3.5 shrink-0" />
                        <span>{t('header.installApp')}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {isIOSGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-pwa-install-title"
          onClick={() => setIsIOSGuideOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ui-scrim)] p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{boxShadow: 'var(--ui-modal-shadow)'}}
            className="w-full max-w-sm rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-5 text-[var(--ui-text)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
                <h2 id="ios-pwa-install-title" className="font-display text-sm font-bold">
                  {t('header.iosInstallTitle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsIOSGuideOpen(false)}
                aria-label={t('header.iosInstallClose')}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[var(--ui-text-muted)]">
              <li>{t('header.iosInstallStep1')}</li>
              <li>{t('header.iosInstallStep2')}</li>
            </ol>
            <button
              type="button"
              onClick={() => setIsIOSGuideOpen(false)}
              className="mt-4 w-full rounded-lg bg-[var(--ui-accent)] py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)]"
            >
              {t('header.iosInstallClose')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
});
