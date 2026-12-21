import {useMemo, useState} from 'react';
import {Check, ChevronDown, ChevronUp, Globe, Search, X} from 'lucide-react';
import {LanguageCode} from '../types/project';
import {WORLD_PRESET_GAME_LANGUAGES, getPrimaryLanguageOption} from '../utils/gameLanguages';

interface GameLanguageSelectorProps {
  idPrefix: string;
  label: string;
  hint?: string;
  gameLanguage: LanguageCode;
  onChangeGameLanguage: (lang: LanguageCode) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export function GameLanguageSelector({
  idPrefix,
  label,
  hint,
  gameLanguage,
  onChangeGameLanguage,
  t,
}: GameLanguageSelectorProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const primaryInfo = getPrimaryLanguageOption(gameLanguage);
  const isCustomActive = gameLanguage !== 'tr' && gameLanguage !== 'en';

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredLanguages = useMemo(() => {
    if (!normalizedQuery) return WORLD_PRESET_GAME_LANGUAGES;
    return WORLD_PRESET_GAME_LANGUAGES.filter(
      (item) =>
        item.code.toLowerCase().includes(normalizedQuery) ||
        item.name.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const handleSelect = (code: LanguageCode) => {
    onChangeGameLanguage(code);
    setIsPickerOpen(false);
  };

  return (
    <div className="min-w-0 space-y-2.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3 sm:p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Globe className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
          <label
            htmlFor={`${idPrefix}-game-lang-group`}
            className="min-w-0 text-xs font-semibold text-[var(--ui-text)]"
          >
            {label}
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            id={`${idPrefix}-game-lang-group`}
            role="group"
            aria-label={label}
            className="inline-flex rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-0.5"
          >
            <button
              type="button"
              onClick={() => handleSelect('tr')}
              aria-pressed={gameLanguage === 'tr'}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                gameLanguage === 'tr'
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
              }`}
            >
              {t('stepMenu.gameLangTr')}
            </button>
            <button
              type="button"
              onClick={() => handleSelect('en')}
              aria-pressed={gameLanguage === 'en'}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                gameLanguage === 'en'
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
              }`}
            >
              {t('stepMenu.gameLangEn')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsPickerOpen((prev) => !prev)}
            aria-expanded={isPickerOpen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
          >
            <span>
              {isPickerOpen
                ? t('settingsModal.gameLangSelector.closePickerBtn')
                : t('settingsModal.gameLangSelector.openPickerBtn')}
            </span>
            {isPickerOpen ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
            )}
          </button>
        </div>
      </div>

      {/* Active Non-TR/EN Selection Summary */}
      {isCustomActive && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2.5 py-1.5 text-xs text-[var(--ui-text)]">
          <span className="font-studio-mono text-[11px] font-semibold uppercase text-[var(--ui-accent-fg)]">
            {primaryInfo.code}
          </span>
          <span className="font-semibold">{primaryInfo.name}</span>
        </div>
      )}

      {hint && <p className="text-[11px] leading-relaxed text-[var(--ui-text-muted)]">{hint}</p>}

      {/* Expandable Searchable 7-Language Picker */}
      {isPickerOpen && (
        <div className="min-w-0 space-y-3 rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 start-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-text-subtle)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('settingsModal.searchLanguagePlaceholder')}
              aria-label={t('settingsModal.searchLanguagePlaceholder')}
              className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] py-1.5 pe-8 ps-8 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t('settingsModal.gameLangSelector.closePickerBtn')}
                className="absolute top-1/2 end-2 -translate-y-1/2 rounded p-0.5 text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {filteredLanguages.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--ui-text-muted)]">
              {t('settingsModal.noLanguageResults')}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2 sm:grid-cols-3">
              {filteredLanguages.map((item) => {
                const active = gameLanguage === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleSelect(item.code)}
                    aria-pressed={active}
                    className={`flex min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-start text-xs transition-colors ${
                      active
                        ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-text)]'
                        : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{item.name}</div>
                      <div className="font-studio-mono text-[10px] text-[var(--ui-text-muted)] uppercase">
                        {item.code}
                      </div>
                    </div>
                    {active && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
