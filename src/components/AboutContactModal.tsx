import {useEffect} from 'react';
import {
  Calendar,
  ExternalLink,
  Film,
  Gamepad2,
  Github,
  Globe,
  GraduationCap,
  Instagram,
  Linkedin,
  Mail,
  User,
  X,
  Youtube,
} from 'lucide-react';
import {sanitizeExternalUrl} from '../data/aboutDefaults';
import {useI18n} from '../i18n/I18nContext';
import {AboutContactProfile, SocialPlatformId} from '../types/project';

interface AboutContactModalProps {
  isOpen: boolean;
  profile: AboutContactProfile;
  onClose: () => void;
}

function renderPlatformIcon(platform: SocialPlatformId) {
  switch (platform) {
    case 'github':
      return <Github className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'itch':
      return <Gamepad2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'youtube':
      return <Youtube className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'instagram':
      return <Instagram className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'linkedin':
      return <Linkedin className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'letterboxd':
      return <Film className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'email':
      return <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'website':
    default:
      return <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

export function AboutContactModal({
  isOpen,
  profile,
  onClose,
}: AboutContactModalProps) {
  const {t} = useI18n();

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-contact-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ui-scrim)] p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-text)]"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]">
              <User className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="about-contact-title"
                className="font-display truncate text-base font-bold text-[var(--ui-text)]"
              >
                {t('aboutModal.title')}
              </h2>
              <p className="truncate text-xs text-[var(--ui-text-muted)]">
                {t('aboutModal.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('aboutModal.closeAria')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {/* 1. Top Profile Card */}
          <section className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] font-display text-lg font-bold text-[var(--ui-accent-fg)]">
                  {(profile.name.trim().charAt(0) || 'A').toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold tracking-tight text-[var(--ui-text)]">
                    {profile.name}
                  </h3>
                  <p className="text-xs font-medium text-[var(--ui-text-muted)]">{profile.role}</p>
                </div>
              </div>

              {profile.badge.trim() && (
                <span className="inline-flex items-center rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent-fg)] whitespace-nowrap">
                  {profile.badge}
                </span>
              )}
            </div>

            {/* 2. Core Info Rows (Birthplace/Date & Education/Background) */}
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--ui-border)] pt-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[var(--ui-text-subtle)]">
                    {profile.birthInfoLabel}
                  </div>
                  <div className="text-xs font-semibold text-[var(--ui-text)]">
                    {profile.birthInfoValue}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <GraduationCap
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[var(--ui-text-subtle)]">
                    {profile.educationLabel}
                  </div>
                  <div className="text-xs font-semibold text-[var(--ui-text)]">
                    {profile.educationValue}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Biography & Creative Approach */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-[var(--ui-text)]">
              {profile.bioHeading}
            </h3>
            <p className="text-xs leading-relaxed text-[var(--ui-text-muted)] sm:text-[13px]">
              {profile.bioText}
            </p>
          </section>

          {/* 4. Production Areas (2x2 Card Grid) */}
          <section className="space-y-3 border-t border-[var(--ui-border)] pt-5">
            <h3 className="text-sm font-semibold text-[var(--ui-text)]">
              {profile.productionAreasHeading}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {profile.productionAreas.map((area) => (
                <div
                  key={area.id}
                  className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-baseline gap-2">
                      <span className="font-studio-mono text-xs font-bold tabular-nums text-[var(--ui-accent-fg)]">
                        {area.number}
                      </span>
                      <h4 className="text-xs font-semibold text-[var(--ui-text)] sm:text-[13px]">
                        {area.title}
                      </h4>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--ui-text-muted)]">
                      {area.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 5. Contact & Social / Project Links (2-Column Card Grid) */}
          <section className="space-y-3 border-t border-[var(--ui-border)] pt-5">
            <h3 className="text-sm font-semibold text-[var(--ui-text)]">
              {profile.linksHeading}
            </h3>

            {profile.socialLinks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--ui-border)] px-4 py-4 text-center text-xs text-[var(--ui-text-muted)]">
                {t('aboutModal.noLinksHint')}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {profile.socialLinks.map((link) => {
                  const safeHref = sanitizeExternalUrl(link.url);

                  const cardInner = (
                    <>
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-accent-fg)] transition-colors group-hover:border-[var(--ui-accent-border)]">
                        {renderPlatformIcon(link.platform)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-[var(--ui-text)]">
                          {link.title || t(`aboutModal.platforms.${link.platform}`)}
                        </div>
                        <div className="truncate font-studio-mono text-[11px] text-[var(--ui-text-muted)]">
                          {link.handle || link.url}
                        </div>
                      </div>
                      {safeHref && (
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0 text-[var(--ui-text-subtle)] transition-colors group-hover:text-[var(--ui-accent-fg)]"
                          aria-hidden="true"
                        />
                      )}
                    </>
                  );

                  if (safeHref) {
                    const isMail = safeHref.startsWith('mailto:');
                    return (
                      <a
                        key={link.id}
                        href={safeHref}
                        target={isMail ? undefined : '_blank'}
                        rel={isMail ? undefined : 'noopener noreferrer'}
                        className="group flex items-center gap-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3.5 py-2.5 transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
                      >
                        {cardInner}
                      </a>
                    );
                  }

                  return (
                    <div
                      key={link.id}
                      className="group flex items-center gap-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3.5 py-2.5 text-start"
                    >
                      {cardInner}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-5 py-3 sm:px-6">
          <span className="min-w-0 flex-1 truncate text-[11px] text-[var(--ui-text-muted)]">
            {profile.footerNote}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap shrink-0"
          >
            {t('aboutModal.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
