import {useEffect, useMemo, useState} from 'react';
import {Check, ChevronDown, ChevronUp, Globe, Palette, RotateCcw, Search, Settings, X} from 'lucide-react';
import {CORE_LANGUAGE_NAMES} from '../i18n/runtime';
import {useI18n} from '../i18n/I18nContext';
import {
  CORE_UI_LANGUAGES,
  detectSystemUiLanguage,
  sortUiLanguagesWithTurkishFirst,
} from '../i18n/languageDetection';
import {UiLanguageCode, UiThemeId} from '../types/project';
import {CLASSIC_UI_THEMES, PASTEL_UI_THEMES, UiThemeMeta} from '../utils/uiThemes';

interface EditorSettingsModalProps {
  isOpen: boolean;
  uiLanguage: UiLanguageCode;
  uiTheme: UiThemeId;
  onChangeUiLanguage: (lang: UiLanguageCode) => void;
  onResetUiLanguageToSystem: () => void;
  onChangeUiTheme: (theme: UiThemeId) => void;
  onClose: () => void;
}

export function EditorSettingsModal({
  isOpen,
  uiLanguage,
  uiTheme,
  onChangeUiLanguage,
  onResetUiLanguageToSystem,
  onChangeUiTheme,
  onClose,
}: EditorSettingsModalProps) {
  const {t} = useI18n();
  const [langSearch, setLangSearch] = useState('');
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const unifiedLanguages = useMemo(() => {
    const list = CORE_UI_LANGUAGES.map((c) => {
      const names = CORE_LANGUAGE_NAMES[c.code];
      return {
        code: c.code,
        nativeName: c.nativeName,
        nameTr: names.nameTr,
        nameEn: names.nameEn,
      };
    });
    return sortUiLanguagesWithTurkishFirst(list);
  }, []);

  const filteredLanguages = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return unifiedLanguages;
    return unifiedLanguages.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.nativeName.toLowerCase().includes(q) ||
        item.nameTr.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q),
    );
  }, [unifiedLanguages, langSearch]);

  if (!isOpen) return null;

  const detectedSystemLang = detectSystemUiLanguage();
  const detectedLangMeta =
    CORE_UI_LANGUAGES.find((l) => l.code === detectedSystemLang) ?? CORE_UI_LANGUAGES[0];
  const activeLangItem =
    unifiedLanguages.find((l) => l.code === uiLanguage) ?? unifiedLanguages[0];

  const renderThemeCard = (theme: UiThemeMeta) => {
    const active = uiTheme === theme.id;
    return (
      <button
        key={theme.id}
        type="button"
        onClick={() => onChangeUiTheme(theme.id)}
        aria-pressed={active}
        className={`group flex flex-col justify-between gap-2.5 rounded-xl border p-3 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] ${
          active
            ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]'
            : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-hover)]'
        }`}
      >
        {/* Mini UI Palette Preview Strip */}
        <div
          aria-hidden="true"
          style={{
            backgroundColor: theme.swatches.bg,
            borderColor: theme.swatches.border,
          }}
          className="flex w-full items-center justify-between gap-2 rounded-lg border p-2"
        >
          <div className="flex items-center gap-1.5">
            <span
              style={{
                backgroundColor: theme.swatches.surface,
                borderColor: theme.swatches.border,
              }}
              className="h-5 w-7 rounded border"
            />
            <span
              style={{backgroundColor: theme.swatches.text}}
              className="h-2 w-8 rounded-sm opacity-75"
            />
          </div>
          <span
            style={{backgroundColor: theme.swatches.accent}}
            className="h-4 w-4 shrink-0 rounded"
          />
        </div>

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div dir="auto" className="text-xs font-semibold text-[var(--ui-text)]">
              {t(`header.uiThemes.${theme.id}`)}
            </div>
            <p dir="auto" className="mt-0.5 text-[11px] leading-snug text-[var(--ui-text-muted)]">
              {t(`settingsModal.themeDescriptions.${theme.id}`)}
            </p>
          </div>
          {active && (
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--ui-accent)] text-[var(--ui-accent-text)]">
              <Check className="h-3 w-3" aria-hidden="true" />
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-settings-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ui-scrim)] p-3 sm:p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-text)]"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]">
              <Settings className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="editor-settings-title"
                className="font-display truncate text-base font-bold text-[var(--ui-text)]"
              >
                {t('settingsModal.title')}
              </h2>
              <p className="truncate text-xs text-[var(--ui-text-muted)]">
                {t('settingsModal.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('settingsModal.closeAria')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-w-0 flex-1 space-y-6 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {/* 1. Interface Language Section */}
          <section aria-labelledby="settings-lang-heading" className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3
                  id="settings-lang-heading"
                  className="flex items-center gap-2 text-sm font-semibold text-[var(--ui-text)]"
                >
                  <Globe className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
                  <span>{t('settingsModal.languageHeading')}</span>
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ui-text-muted)]">
                  {t('settingsModal.languageHint')}
                </p>
              </div>

              <button
                type="button"
                onClick={onResetUiLanguageToSystem}
                className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
                <span className="truncate">
                  {t('settingsModal.useSystemLang', {
                    lang: `\u2066${detectedLangMeta.nativeName} (${detectedLangMeta.shortCode})\u2069`,
                  })}
                </span>
              </button>
            </div>

            {/* Collapsible Searchable 7-Language Menu */}
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setIsLangDropdownOpen((prev) => !prev)}
                aria-expanded={isLangDropdownOpen}
                aria-haspopup="listbox"
                className="flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3.5 py-3 text-start transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] sm:px-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Globe className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-[var(--ui-text-muted)]">
                      {t('settingsModal.languageHeading')}
                    </div>
                    <div className="truncate text-xs font-semibold text-[var(--ui-text)]">
                      <span>{activeLangItem?.nativeName}</span>{' '}
                      <span dir="ltr" className="bidi-isolate font-studio-mono text-[11px] opacity-80">
                        ({activeLangItem?.code.toUpperCase()})
                      </span>
                    </div>
                  </div>
                </div>
                {isLangDropdownOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" />
                )}
              </button>

              {isLangDropdownOpen && (
                <div
                  role="listbox"
                  aria-label={t('settingsModal.languageHeading')}
                  className="absolute top-full right-0 left-0 z-50 mt-2 max-h-[360px] overflow-y-auto rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-2 shadow-2xl"
                >
                  <div className="sticky top-0 z-10 bg-[var(--ui-surface)] pb-2">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute top-1/2 start-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-text-subtle)]"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={langSearch}
                        onChange={(e) => setLangSearch(e.target.value)}
                        placeholder={t('settingsModal.searchLanguagePlaceholder')}
                        aria-label={t('settingsModal.searchLanguagePlaceholder')}
                        className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] py-2 pe-8 ps-9 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                      {langSearch && (
                        <button
                          type="button"
                          onClick={() => setLangSearch('')}
                          aria-label={t('settingsModal.close')}
                          className="absolute top-1/2 end-2.5 -translate-y-1/2 rounded p-0.5 text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {filteredLanguages.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--ui-text-muted)]">
                      {t('settingsModal.noLanguageResults')}
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {filteredLanguages.map((item) => {
                        const active = uiLanguage === item.code;
                        return (
                          <button
                            key={item.code}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => {
                              onChangeUiLanguage(item.code as UiLanguageCode);
                              setIsLangDropdownOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] ${
                              active
                                ? 'bg-[var(--ui-accent-soft)] font-semibold text-[var(--ui-text)]'
                                : 'text-[var(--ui-text)] hover:bg-[var(--ui-surface-hover)]'
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                              <span dir="auto" className="min-w-0 truncate font-semibold">
                                {item.nativeName}
                              </span>
                              <span
                                dir="ltr"
                                className="shrink-0 font-studio-mono text-[10px] text-[var(--ui-text-muted)] uppercase bidi-isolate"
                              >
                                {item.code}
                              </span>
                            </div>
                            {active && (
                              <Check
                                className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* 2. Editor Theme Section (5 Pastel Themes + 3 Classic Themes) */}
          <section
            aria-labelledby="settings-theme-heading"
            className="space-y-4 border-t border-[var(--ui-border)] pt-5"
          >
            <div>
              <h3
                id="settings-theme-heading"
                className="flex items-center gap-2 text-sm font-semibold text-[var(--ui-text)]"
              >
                <Palette className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
                <span>{t('settingsModal.themeHeading')}</span>
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ui-text-muted)]">
                {t('settingsModal.themeHint')}
              </p>
            </div>

            {/* 5 Creative Pastel Themes */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold tracking-wide text-[var(--ui-text-muted)] uppercase">
                {t('settingsModal.pastelGroup')}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {PASTEL_UI_THEMES.map(renderThemeCard)}
              </div>
            </div>

            {/* 3 Classic Themes */}
            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-semibold tracking-wide text-[var(--ui-text-muted)] uppercase">
                {t('settingsModal.classicGroup')}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {CLASSIC_UI_THEMES.map(renderThemeCard)}
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-3 sm:px-6">
          <span className="min-w-0 truncate text-[11px] text-[var(--ui-text-muted)]">
            {t('settingsModal.systemDetectedTag', {
              lang: `\u2066${detectedLangMeta.nativeName} (${detectedLangMeta.shortCode})\u2069`,
            })}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)]"
          >
            {t('settingsModal.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
