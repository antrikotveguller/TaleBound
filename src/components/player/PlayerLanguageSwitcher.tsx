import {useEffect, useRef} from 'react';
import {ChevronDown, Languages} from 'lucide-react';
import {getLanguageDirection} from '../../data/turkicLanguages';
import {useI18n} from '../../i18n/I18nContext';
import {CustomGameLanguage, LanguageSwitcherLayout, ThemeSettings} from '../../types/project';

interface PlayerLanguageSwitcherProps {
  allGameLanguages: CustomGameLanguage[];
  activePlayerLang: string;
  layout: LanguageSwitcherLayout;
  langMenuOpen: boolean;
  onSetLangMenuOpen: (updater: boolean | ((open: boolean) => boolean)) => void;
  onSelectLanguage: (code: string) => void;
  theme: ThemeSettings;
  unit: number;
  compact?: boolean;
}

export function PlayerLanguageSwitcher({
  allGameLanguages,
  activePlayerLang,
  layout,
  langMenuOpen,
  onSetLangMenuOpen,
  onSelectLanguage,
  theme,
  unit,
  compact = true,
}: PlayerLanguageSwitcherProps) {
  const {t} = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node | null)) {
        onSetLangMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onSetLangMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [langMenuOpen, onSetLangMenuOpen]);

  const handleOptionKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') {
      return;
    }
    const items = Array.from(
      listboxRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [],
    );
    if (items.length === 0) return;
    event.preventDefault();
    const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIdx = 0;
    if (event.key === 'ArrowDown') {
      nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % items.length;
    } else if (event.key === 'ArrowUp') {
      nextIdx = currentIdx <= 0 ? items.length - 1 : currentIdx - 1;
    } else if (event.key === 'End') {
      nextIdx = items.length - 1;
    }
    items[nextIdx]?.focus();
  };

  if (allGameLanguages.length <= 1) return null;

  if (layout === 'dropdown') {
    const currentLangObj =
      allGameLanguages.find((l) => l.code === activePlayerLang) ?? allGameLanguages[0];
    return (
      <div ref={containerRef} className="relative inline-block">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={langMenuOpen}
          aria-label={t('player.languageLabel')}
          onClick={() => onSetLangMenuOpen((open) => !open)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              onSetLangMenuOpen(true);
              requestAnimationFrame(() => {
                const first = listboxRef.current?.querySelector<HTMLButtonElement>('[role="option"]');
                first?.focus();
              });
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border bg-black/80 font-semibold text-white transition-colors hover:bg-black/90"
          style={{
            borderColor: langMenuOpen ? theme.accentColor : `${theme.borderColor}aa`,
            color: theme.textColor,
            padding: compact
              ? `${Math.round(5 * unit)}px ${Math.round(10 * unit)}px`
              : `${Math.round(8 * unit)}px ${Math.round(14 * unit)}px`,
            fontSize: `${Math.max(12, Math.round((compact ? 14 : 16) * unit))}px`,
          }}
        >
          <Languages
            style={{
              width: `${Math.round((compact ? 14 : 16) * unit)}px`,
              height: `${Math.round((compact ? 14 : 16) * unit)}px`,
              color: theme.accentColor,
            }}
          />
          <span>
            {currentLangObj
              ? `${currentLangObj.name} (${currentLangObj.code.toUpperCase()})`
              : activePlayerLang.toUpperCase()}
          </span>
          <ChevronDown
            className={`transition-transform ${langMenuOpen ? 'rotate-180' : ''}`}
            style={{
              width: `${Math.round((compact ? 14 : 16) * unit)}px`,
              height: `${Math.round((compact ? 14 : 16) * unit)}px`,
            }}
          />
        </button>

        {langMenuOpen && (
          <div
            ref={listboxRef}
            role="listbox"
            aria-label={t('player.languageLabel')}
            onKeyDown={handleOptionKeyDown}
            className="absolute end-0 z-40 mt-1.5 min-w-full overflow-hidden rounded-lg border shadow-2xl"
            style={{
              backgroundColor: '#0B0F1A',
              borderColor: theme.borderColor,
            }}
          >
            {allGameLanguages.map((lang) => {
              const active = activePlayerLang === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onSelectLanguage(lang.code);
                    onSetLangMenuOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className="flex w-full items-center justify-between gap-3 text-start font-medium transition-colors whitespace-nowrap hover:bg-white/10 focus:bg-white/15 focus:outline-none"
                  style={{
                    padding: `${Math.round(7 * unit)}px ${Math.round(12 * unit)}px`,
                    fontSize: `${Math.max(12, Math.round((compact ? 14 : 15) * unit))}px`,
                    backgroundColor: active ? theme.accentColor : 'transparent',
                    color: active ? '#070A14' : theme.textColor,
                  }}
                >
                  <span dir={getLanguageDirection(lang.code)}>{lang.name}</span>
                  <span dir="ltr" className="text-[0.8em] opacity-75 bidi-isolate">
                    {lang.code.toUpperCase()}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {allGameLanguages.map((lang) => {
        const active = activePlayerLang === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            title={lang.name}
            onClick={() => onSelectLanguage(lang.code)}
            className="rounded-lg border font-semibold transition-colors"
            style={{
              borderColor: active ? theme.accentColor : `${theme.borderColor}88`,
              backgroundColor: active ? theme.accentColor : 'rgba(7,10,20,0.72)',
              color: active ? '#070A14' : theme.textColor,
              padding: compact
                ? `${Math.round(5 * unit)}px ${Math.round(10 * unit)}px`
                : `${Math.round(7 * unit)}px ${Math.round(14 * unit)}px`,
              fontSize: `${Math.max(11, Math.round((compact ? 13 : 15) * unit))}px`,
            }}
          >
            {compact ? lang.code.toUpperCase() : `${lang.name} (${lang.code.toUpperCase()})`}
          </button>
        );
      })}
    </div>
  );
}
