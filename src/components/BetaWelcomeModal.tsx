import {useEffect, useRef} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {
  ExternalLink,
  Github,
  HeartHandshake,
  Instagram,
  Linkedin,
  Mail,
  Sparkles,
  X,
} from 'lucide-react';

interface BetaWelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BETA_LINKS = {
  instagram: 'https://www.instagram.com/antrikotveguller/',
  linkedin: 'https://www.linkedin.com/in/antrikotveguller/',
  email: 'mailto:antrikotveguller@gmail.com',
  github: 'https://antrikotveguller.github.io/TaleBound/',
  fiuby: 'https://fiuby.com/project/953/talebound-beta',
} as const;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function BetaWelcomeModal({isOpen, onClose}: BetaWelcomeModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into the dialog container on mount so keyboard users start inside the modal
    const focusTimer = window.requestAnimationFrame(() => {
      panelRef.current?.focus({preventScroll: true});
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (event.repeat) return;
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusables.length === 0) {
          event.preventDefault();
          panelRef.current.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!active || !panelRef.current.contains(active)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
          return;
        }

        if (event.shiftKey && active === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevBodyOverflow;
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus({preventScroll: true});
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="beta-welcome-title"
      aria-describedby="beta-welcome-intro"
      lang="tr"
      onClick={onClose}
      initial={prefersReducedMotion ? {opacity: 1} : {opacity: 0}}
      animate={{opacity: 1}}
      transition={{duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut'}}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ui-scrim)] p-3 backdrop-blur-[2px] sm:p-5"
    >
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        initial={prefersReducedMotion ? {opacity: 1, scale: 1, y: 0} : {opacity: 0, scale: 0.96, y: 8}}
        animate={{opacity: 1, scale: 1, y: 0}}
        transition={{duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1]}}
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-text)] focus:outline-none sm:max-h-[85vh]"
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="beta-welcome-title"
                className="font-display text-sm font-bold tracking-tight text-[var(--ui-text)] sm:text-base"
              >
                TaleBound — Beta Sürümü
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            title="Kapat"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
          {/* Welcome & Beta Notice */}
          <div
            id="beta-welcome-intro"
            className="space-y-1.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3 sm:p-3.5"
          >
            <p className="font-display text-[13px] font-semibold text-[var(--ui-accent-fg)] sm:text-sm">
              TaleBound’ın beta sürümüne hoş geldiniz!
            </p>
            <p className="text-xs leading-relaxed text-[var(--ui-text-muted)]">
              TaleBound hâlâ geliştirme aşamasındadır. Bu nedenle uygulamayı kullanırken bazı
              hatalarla, eksik özelliklerle veya beklenmeyen sorunlarla karşılaşabilirsiniz.
            </p>
            <p className="text-xs leading-relaxed text-[var(--ui-text-muted)]">
              Karşılaştığınız hataları veya önerilerinizi bana iletmeniz, TaleBound’ın gelişmesine
              büyük katkı sağlayacaktır.
            </p>
          </div>

          {/* Bug Report & Contact Section */}
          <section aria-labelledby="beta-contact-heading" className="space-y-2">
            <h3
              id="beta-contact-heading"
              className="text-xs font-semibold tracking-wide text-[var(--ui-text)]"
            >
              Hata Bildirimi ve İletişim
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={BETA_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-left transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Instagram
                    className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-[var(--ui-text)]">
                      Instagram
                    </span>
                    <span className="block truncate font-studio-mono text-[10px] text-[var(--ui-text-muted)]">
                      @antrikotveguller
                    </span>
                  </span>
                </span>
                <ExternalLink
                  className="h-3 w-3 shrink-0 text-[var(--ui-text-subtle)] transition-colors group-hover:text-[var(--ui-accent-fg)]"
                  aria-hidden="true"
                />
              </a>

              <a
                href={BETA_LINKS.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-left transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Linkedin
                    className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-[var(--ui-text)]">
                      LinkedIn
                    </span>
                    <span className="block truncate font-studio-mono text-[10px] text-[var(--ui-text-muted)]">
                      /in/antrikotveguller
                    </span>
                  </span>
                </span>
                <ExternalLink
                  className="h-3 w-3 shrink-0 text-[var(--ui-text-subtle)] transition-colors group-hover:text-[var(--ui-accent-fg)]"
                  aria-hidden="true"
                />
              </a>

              <a
                href={BETA_LINKS.email}
                className="group flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-left transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] sm:col-span-2"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Mail
                    className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-[var(--ui-text)]">
                      E-posta
                    </span>
                    <span className="block truncate font-studio-mono text-[10px] text-[var(--ui-text-muted)]">
                      antrikotveguller@gmail.com
                    </span>
                  </span>
                </span>
                <ExternalLink
                  className="h-3 w-3 shrink-0 text-[var(--ui-text-subtle)] transition-colors group-hover:text-[var(--ui-accent-fg)]"
                  aria-hidden="true"
                />
              </a>
            </div>
          </section>

          {/* Support Section */}
          <section
            aria-labelledby="beta-support-heading"
            className="space-y-2 border-t border-[var(--ui-border)] pt-3.5"
          >
            <h3
              id="beta-support-heading"
              className="text-xs font-semibold tracking-wide text-[var(--ui-text)]"
            >
              TaleBound’a Destek Olun
            </h3>
            <div className="space-y-1.5 text-xs leading-relaxed text-[var(--ui-text-muted)]">
              <p>
                TaleBound’ı GitHub üzerinden ücretsiz olarak kullanabilir ve geliştirme sürecini
                takip edebilirsiniz.
              </p>
              <p>
                Eğer projeyi beğeniyor ve geliştirme sürecinin tamamlanmasına katkıda bulunmak
                istiyorsanız, Fiuby üzerinden satın alarak bana destek olabilirsiniz.
              </p>
              <p className="text-[var(--ui-text)]">
                Her geri bildirim, her paylaşım ve her destek benim için çok değerli. TaleBound’ı
                birlikte daha iyi bir noktaya taşımak için teşekkür ederim!
              </p>
            </div>

            {/* Primary External Link Buttons */}
            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <a
                href={BETA_LINKS.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] px-3 py-2 text-center text-xs font-semibold text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
              >
                <Github className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" aria-hidden="true" />
                <span>Ücretsiz Kullanım — GitHub</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
              </a>

              <a
                href={BETA_LINKS.fiuby}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-3 py-2 text-center text-xs font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
              >
                <HeartHandshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Projeye Destek Ol — Fiuby</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-85" aria-hidden="true" />
              </a>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-2.5 sm:px-5">
          <span className="text-[11px] font-medium text-[var(--ui-text-muted)]">
            Geliştirici: <strong className="font-semibold text-[var(--ui-text)]">Arif Kılıç</strong>
          </span>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-8 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-accent)] px-4 py-1.5 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
          >
            Kapat
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
