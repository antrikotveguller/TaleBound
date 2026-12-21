import {Fragment, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FileText,
  Globe,
  Lock,
  Mail,
  Scale,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getLegalDocument,
  LEGAL_METADATA,
  LegalBlock,
  LegalTabId,
} from '../data/legalContent';
import {useI18n} from '../i18n/I18nContext';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type LegalViewTab = 'all' | LegalTabId;

const INLINE_TOKEN_RE =
  /(\*\*[^*]+\*\*|`[^`]+`|Antrikotveguller@gmail\.com|https:\/\/antrikotveguller\.itch\.io\/)/g;

function renderRichInline(text: string) {
  const parts = text.split(INLINE_TOKEN_RE);
  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--ui-text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-0.5 font-studio-mono text-[11px] text-[var(--ui-accent-fg)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part === LEGAL_METADATA.email) {
      return (
        <a
          key={idx}
          href={`mailto:${LEGAL_METADATA.email}`}
          className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent-fg)] underline decoration-[var(--ui-accent-border)] underline-offset-2 transition-colors hover:text-[var(--ui-accent)]"
        >
          <span>{part}</span>
        </a>
      );
    }

    if (part === LEGAL_METADATA.website) {
      return (
        <a
          key={idx}
          href={LEGAL_METADATA.website}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent-fg)] underline decoration-[var(--ui-accent-border)] underline-offset-2 transition-colors hover:text-[var(--ui-accent)]"
        >
          <span>{part}</span>
          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
        </a>
      );
    }

    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function renderTabIcon(id: LegalTabId) {
  switch (id) {
    case 'terms':
      return <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'disclaimer':
      return <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'privacy-security':
      return <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'general-contact':
      return <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

function renderLegalBlock(block: LegalBlock, idx: number) {
  switch (block.kind) {
    case 'paragraph':
      return (
        <p
          key={idx}
          className={`text-xs leading-relaxed text-[var(--ui-text-muted)] sm:text-[13px] ${
            block.italic ? 'italic' : ''
          }`}
        >
          {renderRichInline(block.text)}
        </p>
      );

    case 'bullets':
      return (
        <ul key={idx} className="space-y-1.5 text-xs leading-relaxed text-[var(--ui-text-muted)] sm:text-[13px]">
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-sm bg-[var(--ui-accent-fg)]"
              />
              <span>{renderRichInline(item)}</span>
            </li>
          ))}
        </ul>
      );

    case 'ordered':
      return (
        <ol key={idx} className="space-y-2 text-xs leading-relaxed text-[var(--ui-text-muted)] sm:text-[13px]">
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] font-studio-mono text-[11px] font-semibold tabular-nums text-[var(--ui-accent-fg)]">
                {itemIdx + 1}
              </span>
              <span className="pt-0.5">{renderRichInline(item)}</span>
            </li>
          ))}
        </ol>
      );

    case 'table':
      return (
        <div
          key={idx}
          className="overflow-x-auto rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)]"
        >
          <table className="w-full border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)]">
                {block.headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    scope="col"
                    className="px-3.5 py-2.5 text-[11px] font-semibold tracking-wide text-[var(--ui-text)]"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ui-border)]">
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx} className="align-top">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ui-text-muted)]"
                    >
                      {renderRichInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export function LegalModal({isOpen, onClose}: LegalModalProps) {
  const {lang, t} = useI18n();
  const legalDoc = getLegalDocument(lang);
  const [activeTab, setActiveTab] = useState<LegalViewTab>('all');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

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

  if (!isOpen) return null;

  const visibleTabSections =
    activeTab === 'all'
      ? legalDoc.tabSections
      : legalDoc.tabSections.filter((sec) => sec.id === activeTab);

  const activeTabIndex =
    activeTab === 'all'
      ? -1
      : legalDoc.tabSections.findIndex((sec) => sec.id === activeTab);

  const handleSelectTab = (tab: LegalViewTab) => {
    setActiveTab(tab);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="talebound-legal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ui-scrim)] p-3 sm:p-5 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-text)]"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="talebound-legal-title"
                className="font-display truncate text-base font-bold text-[var(--ui-text)]"
              >
                {t('legalModal.title')}
              </h2>
              <p className="truncate text-xs text-[var(--ui-text-muted)]">
                {t('legalModal.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="inline-flex items-center rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent-fg)] whitespace-nowrap">
              {t('legalModal.effectiveBadge')}
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label={t('legalModal.closeAria')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-[var(--ui-border)] bg-[var(--ui-bg-subtle)] px-5 py-3 sm:px-6">
          <div
            role="tablist"
            aria-label={t('legalModal.title')}
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              onClick={() => handleSelectTab('all')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'all'
                  ? 'border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                  : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]'
              }`}
            >
              <span>{t('legalModal.allTab')}</span>
            </button>

            {legalDoc.tabSections.map((sec) => {
              const selected = activeTab === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectTab(sec.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[var(--ui-accent-text)] font-semibold'
                      : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]'
                  }`}
                >
                  {renderTabIcon(sec.id)}
                  <span className="font-studio-mono text-[10px] opacity-80">{sec.badge}</span>
                  <span>{t(`legalModal.tabs.${sec.id}`)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Legal Document Body */}
        <div
          ref={scrollContainerRef}
          className="flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7"
        >
          {/* Document Summary & Preamble */}
          <section className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-sm font-bold text-[var(--ui-text)] sm:text-base">
                {legalDoc.metadata.documentTitle}
              </h3>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--ui-text-muted)]">
                <span>
                  <strong className="text-[var(--ui-text)]">
                    {t('legalModal.lastUpdatedLabel')}
                  </strong>{' '}
                  {legalDoc.metadata.lastUpdatedDate}
                </span>
                <span>
                  <strong className="text-[var(--ui-text)]">
                    {t('legalModal.effectiveDateLabel')}
                  </strong>{' '}
                  {legalDoc.metadata.effectiveDate}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 border-y border-[var(--ui-border)] py-3 text-xs sm:grid-cols-3">
              <div>
                <div className="text-[11px] font-medium text-[var(--ui-text-subtle)]">
                  {t('legalModal.ownerLabel')}
                </div>
                <div className="mt-0.5 font-semibold text-[var(--ui-text)]">
                  {legalDoc.metadata.owner}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-[var(--ui-text-subtle)]">
                  {t('legalModal.jurisdictionLabel')}
                </div>
                <div className="mt-0.5 font-semibold text-[var(--ui-text)]">
                  {legalDoc.metadata.jurisdiction}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--ui-text-subtle)]">
                  {t('legalModal.contactLabel')}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <a
                    href={`mailto:${legalDoc.metadata.email}`}
                    className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent-fg)] underline decoration-[var(--ui-accent-border)] underline-offset-2 hover:text-[var(--ui-accent)]"
                  >
                    <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{legalDoc.metadata.email}</span>
                  </a>
                  <a
                    href={legalDoc.metadata.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent-fg)] underline decoration-[var(--ui-accent-border)] underline-offset-2 hover:text-[var(--ui-accent)]"
                  >
                    <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>antrikotveguller.itch.io</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {legalDoc.preamble.map((paragraph, pIdx) => (
                <p
                  key={pIdx}
                  className="text-xs leading-relaxed text-[var(--ui-text-muted)] sm:text-[13px]"
                >
                  {renderRichInline(paragraph)}
                </p>
              ))}
            </div>
          </section>

          {/* Sections */}
          {visibleTabSections.map((tabSection) =>
            tabSection.parts.map((part) => (
              <section
                key={part.id}
                aria-labelledby={`legal-part-${part.id}`}
                className="space-y-4 border-t border-[var(--ui-border)] pt-6"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-studio-mono text-xs font-bold tabular-nums text-[var(--ui-accent-fg)]">
                    {part.number}
                  </span>
                  <h3
                    id={`legal-part-${part.id}`}
                    className="font-display text-sm font-bold tracking-tight text-[var(--ui-text)] sm:text-base"
                  >
                    {part.title}
                  </h3>
                </div>

                <div className="space-y-4">
                  {part.subsections.map((sub) => (
                    <article
                      key={sub.id}
                      className="space-y-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5"
                    >
                      {sub.heading && (
                        <h4 className="text-xs font-semibold text-[var(--ui-text)] sm:text-sm">
                          {sub.heading}
                        </h4>
                      )}
                      <div className="space-y-3">
                        {sub.blocks.map((block, bIdx) => renderLegalBlock(block, bIdx))}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )),
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-5 py-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {activeTabIndex >= 0 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeTabIndex <= 0}
                  onClick={() => handleSelectTab(legalDoc.tabSections[activeTabIndex - 1].id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                  <span>{t('legalModal.prevSection')}</span>
                </button>
                <button
                  type="button"
                  disabled={activeTabIndex >= legalDoc.tabSections.length - 1}
                  onClick={() => handleSelectTab(legalDoc.tabSections[activeTabIndex + 1].id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <span>{t('legalModal.nextSection')}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <span className="truncate text-[11px] text-[var(--ui-text-muted)]">
                {t('legalModal.footerTip')}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap"
          >
            {t('legalModal.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
