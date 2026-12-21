import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Languages,
  Layers,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  getGuideSections,
  GuideSection,
  GuideSectionId,
} from '../data/guideContent';
import {useI18n} from '../i18n/I18nContext';
import {WizardStep} from '../types/project';

interface GuideModalProps {
  isOpen: boolean;
  onJumpToStep?: (step: WizardStep) => void;
  onClose: () => void;
}

type GuideViewTab = 'all' | GuideSectionId;

function renderSectionIcon(id: GuideSectionId) {
  switch (id) {
    case 'quickstart':
      return <Compass className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />;
    case 'media-scenes':
      return <Layers className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />;
    case 'dither-audio':
      return (
        <SlidersHorizontal
          className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]"
          aria-hidden="true"
        />
      );
    case 'i18n-export':
      return (
        <Languages className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
      );
  }
}

export function GuideModal({isOpen, onJumpToStep, onClose}: GuideModalProps) {
  const {lang, t} = useI18n();
  const [activeTab, setActiveTab] = useState<GuideViewTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Partial<Record<GuideSectionId, HTMLElement | null>>>({});

  const sections = useMemo(() => getGuideSections(lang), [lang]);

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

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();

  const visibleSections: GuideSection[] = useMemo(() => {
    const base =
      activeTab === 'all' || normalizedQuery.length > 0
        ? sections
        : sections.filter((sec) => sec.id === activeTab);

    if (!normalizedQuery) return base;

    return base
      .map((sec) => {
        const secMatch =
          sec.title.toLocaleLowerCase().includes(normalizedQuery) ||
          sec.intro.toLocaleLowerCase().includes(normalizedQuery);
        if (secMatch) return sec;

        const matchingCards = sec.cards.filter((card) => {
          const hay = [
            card.title,
            card.summary,
            ...card.bullets,
            card.exampleLabel,
            card.exampleText,
          ]
            .join(' ')
            .toLocaleLowerCase();
          return hay.includes(normalizedQuery);
        });
        return {...sec, cards: matchingCards};
      })
      .filter((sec) => sec.cards.length > 0);
  }, [activeTab, normalizedQuery, sections]);

  if (!isOpen) return null;

  const activeSectionIndex =
    activeTab === 'all' ? -1 : sections.findIndex((sec) => sec.id === activeTab);

  const handleSelectTab = (tab: GuideViewTab) => {
    setActiveTab(tab);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  const handleJumpAnchor = (id: GuideSectionId) => {
    const el = sectionRefs.current[id];
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="talebound-guide-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ui-scrim)] p-3 sm:p-5 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-text)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="talebound-guide-title"
                className="font-display truncate text-base font-bold text-[var(--ui-text)]"
              >
                {t('guideModal.title')}
              </h2>
              <p className="truncate text-xs text-[var(--ui-text-muted)]">
                {t('guideModal.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('guideModal.closeAria')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs & Topic Search */}
        <div className="space-y-3 border-b border-[var(--ui-border)] bg-[var(--ui-bg-subtle)] px-5 py-3.5 sm:px-6">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            {/* Section Tabs */}
            <div
              role="tablist"
              aria-label={t('guideModal.title')}
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all' && !normalizedQuery}
                onClick={() => {
                  setSearchQuery('');
                  handleSelectTab('all');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'all' && !normalizedQuery
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]'
                }`}
              >
                <span>{t('guideModal.allTab')}</span>
              </button>

              {sections.map((sec) => {
                const selected = activeTab === sec.id && !normalizedQuery;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      setSearchQuery('');
                      handleSelectTab(sec.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                        : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]'
                    }`}
                  >
                    <span className="font-studio-mono text-[11px] tabular-nums opacity-80">
                      {sec.number}
                    </span>
                    <span>{sec.shortTitle}</span>
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72 shrink-0">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-text-subtle)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('guideModal.searchPlaceholder')}
                aria-label={t('guideModal.searchPlaceholder')}
                className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1.5 ps-8 pe-3 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Section Jump Strip when reading All from start to finish */}
          {activeTab === 'all' && !normalizedQuery && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px] text-[var(--ui-text-muted)]">
              {sections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleJumpAnchor(sec.id)}
                  className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[var(--ui-accent-fg)] whitespace-nowrap"
                >
                  <span className="font-studio-mono tabular-nums text-[var(--ui-accent-fg)]">
                    {sec.number}.
                  </span>
                  <span className="underline decoration-transparent underline-offset-4 hover:decoration-current">
                    {sec.shortTitle}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable Guide Body */}
        <div
          ref={scrollContainerRef}
          className="flex-1 space-y-8 overflow-y-auto px-5 py-6 sm:px-7"
        >
          {visibleSections.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-6 py-12 text-center">
              <p className="text-sm text-[var(--ui-text-muted)]">{t('guideModal.noResults')}</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)]"
              >
                {t('guideModal.clearSearch')}
              </button>
            </div>
          ) : (
            visibleSections.map((section, sectionIdx) => (
              <section
                key={section.id}
                ref={(el) => {
                  sectionRefs.current[section.id] = el;
                }}
                aria-labelledby={`guide-sec-${section.id}`}
                className={`space-y-4 ${
                  sectionIdx > 0 ? 'border-t border-[var(--ui-border)] pt-7' : ''
                }`}
              >
                {/* Section Header */}
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)]">
                    {renderSectionIcon(section.id)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-studio-mono text-xs font-bold tabular-nums text-[var(--ui-accent-fg)]">
                        {section.number}
                      </span>
                      <h3
                        id={`guide-sec-${section.id}`}
                        className="font-display text-base font-bold text-[var(--ui-text)] sm:text-lg"
                      >
                        {section.title}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ui-text-muted)] sm:text-[13px]">
                      {section.intro}
                    </p>
                  </div>
                </div>

                {/* Cards Grid */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {section.cards.map((card) => (
                    <article
                      key={card.id}
                      className="flex flex-col justify-between gap-3.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold leading-snug text-[var(--ui-text)]">
                            {card.title}
                          </h4>
                          {card.targetStep && onJumpToStep && (
                            <button
                              type="button"
                              onClick={() => {
                                onJumpToStep(card.targetStep!);
                                onClose();
                              }}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-accent-fg)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-accent-soft)] whitespace-nowrap"
                            >
                              <span>{t('guideModal.jumpToStep', {step: card.targetStep})}</span>
                              <ArrowRight className="h-3 w-3 shrink-0 rtl:rotate-180" aria-hidden="true" />
                            </button>
                          )}
                        </div>

                        <p className="text-xs leading-relaxed text-[var(--ui-text-muted)]">
                          {card.summary}
                        </p>

                        <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--ui-text)]">
                          {card.bullets.map((bullet, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1 w-1 shrink-0 rounded-sm bg-[var(--ui-accent-fg)]"
                              />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Practical Example Box */}
                      <div className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2.5">
                        <div className="text-[11px] font-semibold text-[var(--ui-accent-fg)]">
                          {card.exampleLabel}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[var(--ui-text-muted)]">
                          {card.exampleText}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {activeSectionIndex >= 0 && !normalizedQuery ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeSectionIndex <= 0}
                  onClick={() => handleSelectTab(sections[activeSectionIndex - 1].id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                  <span>{t('guideModal.prevSection')}</span>
                </button>
                <button
                  type="button"
                  disabled={activeSectionIndex >= sections.length - 1}
                  onClick={() => handleSelectTab(sections[activeSectionIndex + 1].id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <span>{t('guideModal.nextSection')}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <span className="truncate text-[11px] text-[var(--ui-text-muted)]">
                {t('guideModal.footerTip')}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap shrink-0"
          >
            {t('guideModal.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
