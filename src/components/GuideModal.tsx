import {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  GitBranch,
  HardDrive,
  Info,
  Layers,
  LayoutTemplate,
  Lightbulb,
  Menu,
  Palette,
  Play,
  Rocket,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  getGuideSections,
  GuideCalloutTone,
  GuideSection,
  GuideSectionId,
} from '../data/guideContent';
import {useI18n} from '../i18n/I18nContext';
import type {WizardStep} from '../types/project';
import {GuideDiagram} from './GuideDiagram';

interface GuideModalProps {
  isOpen: boolean;
  onJumpToStep?: (step: WizardStep) => void;
  onClose: () => void;
}

type GuideViewTab = 'all' | GuideSectionId;

function renderSectionIcon(id: GuideSectionId) {
  const cls = 'h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]';
  switch (id) {
    case 'about':
      return <Compass className={cls} aria-hidden="true" />;
    case 'getting-started':
      return <Rocket className={cls} aria-hidden="true" />;
    case 'visual-design':
      return <Palette className={cls} aria-hidden="true" />;
    case 'main-menu':
      return <LayoutTemplate className={cls} aria-hidden="true" />;
    case 'scene-editor':
      return <Layers className={cls} aria-hidden="true" />;
    case 'branching':
      return <GitBranch className={cls} aria-hidden="true" />;
    case 'media':
      return <HardDrive className={cls} aria-hidden="true" />;
    case 'save-system':
      return <Save className={cls} aria-hidden="true" />;
    case 'preview-test':
      return <Play className={cls} aria-hidden="true" />;
    case 'export':
      return <Download className={cls} aria-hidden="true" />;
    case 'pwa':
      return <ShieldCheck className={cls} aria-hidden="true" />;
    case 'troubleshooting':
      return <Wrench className={cls} aria-hidden="true" />;
    case 'best-practices':
      return <Sparkles className={cls} aria-hidden="true" />;
  }
}

function getCalloutClasses(tone: GuideCalloutTone): string {
  if (tone === 'warning') {
    return 'border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] text-[var(--ui-warning-text)]';
  }
  if (tone === 'tip') {
    return 'border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] text-[var(--ui-success-text)]';
  }
  return 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]';
}

function renderCalloutIcon(tone: GuideCalloutTone) {
  if (tone === 'warning') return <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (tone === 'tip') return <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  return <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

export function GuideModal({isOpen, onJumpToStep, onClose}: GuideModalProps) {
  const {lang, t} = useI18n();
  const [activeTab, setActiveTab] = useState<GuideViewTab>('about');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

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

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase(lang);

  const visibleSections: GuideSection[] = useMemo(() => {
    const base =
      activeTab === 'all' || normalizedQuery.length > 0
        ? sections
        : sections.filter((sec) => sec.id === activeTab);

    if (!normalizedQuery) return base;

    return base
      .map((sec) => {
        const secHay = [sec.number, sec.shortTitle, sec.title, sec.intro, sec.diagramCaption ?? '']
          .join(' ')
          .toLocaleLowerCase(lang);
        if (secHay.includes(normalizedQuery)) return sec;

        const matchingCards = sec.cards.filter((card) => {
          const hay = [
            card.title,
            card.summary,
            ...(card.paragraphs ?? []),
            ...(card.steps ?? []),
            ...(card.bullets ?? []),
            ...(card.callouts ?? []).flatMap((c) => [c.title ?? '', c.text]),
            card.exampleLabel ?? '',
            card.exampleText ?? '',
            card.code ?? '',
          ]
            .join(' ')
            .toLocaleLowerCase(lang);
          return hay.includes(normalizedQuery);
        });
        return {...sec, cards: matchingCards};
      })
      .filter((sec) => sec.cards.length > 0);
  }, [activeTab, lang, normalizedQuery, sections]);

  const totalMatchingCards = useMemo(
    () => visibleSections.reduce((sum, sec) => sum + sec.cards.length, 0),
    [visibleSections],
  );

  if (!isOpen) return null;

  const activeSectionIndex =
    activeTab === 'all' ? -1 : sections.findIndex((sec) => sec.id === activeTab);
  const currentSectionMeta = activeSectionIndex >= 0 ? sections[activeSectionIndex] : null;

  const handleSelectTab = (tab: GuideViewTab) => {
    setActiveTab(tab);
    setMobileTocOpen(false);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  const renderCalloutTitle = (tone: GuideCalloutTone, customTitle?: string) => {
    if (customTitle) return customTitle;
    if (tone === 'warning') return t('guideModal.warningLabel');
    if (tone === 'tip') return t('guideModal.tipLabel');
    return t('guideModal.infoLabel');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="talebound-guide-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-[var(--ui-scrim)] p-0 backdrop-blur-[2px] sm:items-center sm:p-4 lg:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--ui-surface)] text-[var(--ui-text)] sm:h-[90vh] sm:max-w-6xl sm:rounded-2xl sm:border sm:border-[var(--ui-border-strong)]"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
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
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Mobile Search + Collapsible TOC Bar */}
        <div className="space-y-2 border-b border-[var(--ui-border)] bg-[var(--ui-bg-subtle)] px-4 py-2.5 md:hidden">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-text-subtle)]"
                aria-hidden="true"
              />
              <input
                type="text"
                role="searchbox"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('guideModal.searchPlaceholder')}
                aria-label={t('guideModal.searchPlaceholder')}
                className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] py-2 ps-8 pe-8 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('guideModal.clearSearch')}
                  className="absolute end-2 top-1/2 -translate-y-1/2 text-[var(--ui-text-subtle)] hover:text-[var(--ui-text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileTocOpen((v) => !v)}
              aria-expanded={mobileTocOpen}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-medium text-[var(--ui-text)]"
            >
              <Menu className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" aria-hidden="true" />
              <span className="max-w-[96px] truncate">
                {currentSectionMeta ? `${currentSectionMeta.number}` : t('guideModal.tocLabel')}
              </span>
              {mobileTocOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-[var(--ui-text-muted)]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[var(--ui-text-muted)]" />
              )}
            </button>
          </div>

          {mobileTocOpen && (
            <nav
              aria-label={t('guideModal.tocLabel')}
              className="max-h-60 space-y-1 overflow-y-auto rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2"
            >
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  handleSelectTab('all');
                }}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-start text-xs font-semibold transition-colors ${
                  activeTab === 'all' && !normalizedQuery
                    ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                    : 'text-[var(--ui-text)] hover:bg-[var(--ui-surface-hover)]'
                }`}
              >
                <span>{t('guideModal.allTab')}</span>
                <span className="font-studio-mono text-[10px] opacity-80">{sections.length}</span>
              </button>
              {sections.map((sec) => {
                const selected = activeTab === sec.id && !normalizedQuery;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      handleSelectTab(sec.id);
                    }}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-xs transition-colors ${
                      selected
                        ? 'bg-[var(--ui-accent)] font-semibold text-[var(--ui-accent-text)]'
                        : 'text-[var(--ui-text)] hover:bg-[var(--ui-surface-hover)]'
                    }`}
                  >
                    <span className="font-studio-mono text-[11px] tabular-nums opacity-75">
                      {sec.number}
                    </span>
                    <span className="truncate">{sec.shortTitle}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {/* Main Body: Sticky Sidebar TOC (Desktop/Tablet) + Reading Pane */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <aside className="hidden w-64 shrink-0 flex-col border-e border-[var(--ui-border)] bg-[var(--ui-bg-subtle)] md:flex lg:w-72">
            {/* Desktop Search */}
            <div className="border-b border-[var(--ui-border)] p-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-text-subtle)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  role="searchbox"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('guideModal.searchPlaceholder')}
                  aria-label={t('guideModal.searchPlaceholder')}
                  className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1.5 ps-8 pe-8 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t('guideModal.clearSearch')}
                    className="absolute end-2 top-1/2 -translate-y-1/2 text-[var(--ui-text-subtle)] hover:text-[var(--ui-text)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {normalizedQuery && (
                <p className="mt-1.5 px-1 text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                  {t('guideModal.resultsCount', {count: totalMatchingCards})}
                </p>
              )}
            </div>

            {/* Sidebar TOC List */}
            <nav
              aria-label={t('guideModal.tocLabel')}
              className="flex-1 space-y-1 overflow-y-auto p-2.5"
            >
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  handleSelectTab('all');
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-xs font-semibold transition-colors ${
                  activeTab === 'all' && !normalizedQuery
                    ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                    : 'text-[var(--ui-text)] hover:bg-[var(--ui-surface-hover)]'
                }`}
              >
                <span>{t('guideModal.allTab')}</span>
                <span className="font-studio-mono text-[11px] tabular-nums opacity-80">
                  {sections.length}
                </span>
              </button>

              <div className="my-2 border-t border-[var(--ui-border)]" />

              {sections.map((sec) => {
                const selected = activeTab === sec.id && !normalizedQuery;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      handleSelectTab(sec.id);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-start text-xs transition-colors ${
                      selected
                        ? 'bg-[var(--ui-accent-soft)] font-semibold text-[var(--ui-accent-fg)] ring-1 ring-inset ring-[var(--ui-accent-border)]'
                        : 'text-[var(--ui-text)] hover:bg-[var(--ui-surface-hover)]'
                    }`}
                  >
                    <span className="font-studio-mono w-5 shrink-0 text-[11px] tabular-nums text-[var(--ui-text-subtle)]">
                      {sec.number}
                    </span>
                    <span className="truncate">{sec.shortTitle}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Scrollable Reading Area */}
          <div
            ref={scrollContainerRef}
            className="min-w-0 flex-1 space-y-8 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-7 sm:py-6"
          >
            {normalizedQuery && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3.5 py-2 text-xs text-[var(--ui-text-muted)]">
                <span>{t('guideModal.resultsCount', {count: totalMatchingCards})}</span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="font-semibold text-[var(--ui-accent-fg)] hover:underline"
                >
                  {t('guideModal.clearSearch')}
                </button>
              </div>
            )}

            {visibleSections.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-6 py-14 text-center">
                <p className="text-sm text-[var(--ui-text-muted)]">{t('guideModal.noResults')}</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)]"
                >
                  {t('guideModal.clearSearch')}
                </button>
              </div>
            ) : (
              visibleSections.map((section, sectionIdx) => (
                <section
                  key={section.id}
                  aria-labelledby={`guide-sec-${section.id}`}
                  className={`space-y-5 ${
                    sectionIdx > 0 ? 'border-t border-[var(--ui-border)] pt-8' : ''
                  }`}
                >
                  {/* Section Heading */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)]">
                        {renderSectionIcon(section.id)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-studio-mono text-xs font-bold tabular-nums text-[var(--ui-accent-fg)]">
                            {section.number}
                          </span>
                          <h3
                            id={`guide-sec-${section.id}`}
                            className="font-display text-lg font-bold text-[var(--ui-text)] sm:text-xl"
                          >
                            {section.title}
                          </h3>
                        </div>
                        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[var(--ui-text-muted)] sm:text-sm">
                          {section.intro}
                        </p>
                      </div>
                    </div>

                    {section.targetStep && onJumpToStep && (
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToStep(section.targetStep!);
                          onClose();
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)] whitespace-nowrap"
                      >
                        <span>{t('guideModal.jumpToStep', {step: section.targetStep})}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Optional Minimal Schematic Diagram */}
                  {section.diagram && (
                    <GuideDiagram
                      kind={section.diagram}
                      caption={section.diagramCaption}
                      lang={lang}
                    />
                  )}

                  {/* Section Cards */}
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {section.cards.map((card) => (
                      <article
                        key={card.id}
                        className={`flex flex-col gap-3.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5 ${
                          section.cards.length === 1 ? 'xl:col-span-2' : ''
                        }`}
                      >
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
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-accent-fg)] hover:border-[var(--ui-accent-border)] whitespace-nowrap"
                            >
                              <span>{t('guideModal.jumpToStep', {step: card.targetStep})}</span>
                              <ArrowRight className="h-3 w-3 shrink-0 rtl:rotate-180" aria-hidden="true" />
                            </button>
                          )}
                        </div>

                        <p className="text-xs leading-relaxed text-[var(--ui-text-muted)]">
                          {card.summary}
                        </p>

                        {card.paragraphs?.map((para, idx) => (
                          <p key={idx} className="text-xs leading-relaxed text-[var(--ui-text)]">
                            {para}
                          </p>
                        ))}

                        {card.steps && card.steps.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ui-accent-fg)]">
                              {t('guideModal.stepsLabel')}
                            </div>
                            <ol className="space-y-2 text-xs leading-relaxed text-[var(--ui-text)]">
                              {card.steps.map((stepText, idx) => (
                                <li key={idx} className="flex items-start gap-2.5">
                                  <span className="font-studio-mono mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[10px] font-bold text-[var(--ui-accent-fg)] tabular-nums">
                                    {idx + 1}
                                  </span>
                                  <span>{stepText}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}

                        {card.bullets && card.bullets.length > 0 && (
                          <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--ui-text)]">
                            {card.bullets.map((bullet, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span
                                  aria-hidden="true"
                                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-sm bg-[var(--ui-accent-fg)]"
                                />
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {card.callouts?.map((callout, idx) => (
                          <div
                            key={idx}
                            className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${getCalloutClasses(callout.tone)}`}
                          >
                            {renderCalloutIcon(callout.tone)}
                            <div className="min-w-0">
                              <span className="font-semibold">
                                {renderCalloutTitle(callout.tone, callout.title)}:{' '}
                              </span>
                              <span className="text-[var(--ui-text)]">{callout.text}</span>
                            </div>
                          </div>
                        ))}

                        {card.exampleText && (
                          <div className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2.5">
                            <div className="text-[11px] font-semibold text-[var(--ui-accent-fg)]">
                              {card.exampleLabel ?? t('guideModal.exampleLabel')}
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-[var(--ui-text-muted)]">
                              {card.exampleText}
                            </p>
                          </div>
                        )}

                        {card.code && (
                          <pre className="overflow-x-auto rounded-lg border border-[var(--ui-border)] bg-[var(--ui-bg-subtle)] p-3 font-studio-mono text-[11px] leading-relaxed text-[var(--ui-text)]">
                            <code>{card.code}</code>
                          </pre>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {activeSectionIndex >= 0 && !normalizedQuery ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeSectionIndex <= 0}
                  onClick={() => handleSelectTab(sections[activeSectionIndex - 1].id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('guideModal.prevSection')}</span>
                </button>
                <span className="font-studio-mono text-[11px] tabular-nums text-[var(--ui-text-muted)]">
                  {sections[activeSectionIndex].number} / {String(sections.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  disabled={activeSectionIndex >= sections.length - 1}
                  onClick={() => handleSelectTab(sections[activeSectionIndex + 1].id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <span className="hidden sm:inline">{t('guideModal.nextSection')}</span>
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
            className="shrink-0 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap"
          >
            {t('guideModal.close')}
          </button>
        </footer>
      </div>
    </div>
  );
}
