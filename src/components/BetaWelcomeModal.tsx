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
import {useI18n} from '../i18n/I18nContext';
import {resolveCoreUiFallback} from '../i18n/languageDetection';
import {CoreUiLanguageCode} from '../types/project';

interface BetaWelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface BetaWelcomeCopy {
  title: string;
  closeLabel: string;
  welcomeHeading: string;
  devNotice1: string;
  devNotice2: string;
  contactHeading: string;
  emailLabel: string;
  supportHeading: string;
  supportP1: string;
  supportP2: string;
  supportThanks: string;
  githubCta: string;
  fiubyCta: string;
  developerLabel: string;
}

const BETA_WELCOME_COPY: Record<CoreUiLanguageCode, BetaWelcomeCopy> = {
  tr: {
    title: 'TaleBound — Beta Sürümü',
    closeLabel: 'Kapat',
    welcomeHeading: 'TaleBound’ın beta sürümüne hoş geldiniz!',
    devNotice1:
      'TaleBound hâlâ geliştirme aşamasındadır. Bu nedenle uygulamayı kullanırken bazı hatalarla, eksik özelliklerle veya beklenmeyen sorunlarla karşılaşabilirsiniz.',
    devNotice2:
      'Karşılaştığınız hataları veya önerilerinizi bana iletmeniz, TaleBound’ın gelişmesine büyük katkı sağlayacaktır.',
    contactHeading: 'Hata Bildirimi ve İletişim',
    emailLabel: 'E-posta',
    supportHeading: 'TaleBound’a Destek Olun',
    supportP1:
      'TaleBound’ı GitHub üzerinden ücretsiz olarak kullanabilir ve geliştirme sürecini takip edebilirsiniz.',
    supportP2:
      'Eğer projeyi beğeniyor ve geliştirme sürecinin tamamlanmasına katkıda bulunmak istiyorsanız, Fiuby üzerinden satın alarak bana destek olabilirsiniz.',
    supportThanks:
      'Her geri bildirim, her paylaşım ve her destek benim için çok değerli. TaleBound’ı birlikte daha iyi bir noktaya taşımak için teşekkür ederim!',
    githubCta: 'Ücretsiz Kullanım — GitHub',
    fiubyCta: 'Projeye Destek Ol — Fiuby',
    developerLabel: 'Geliştirici:',
  },
  az: {
    title: 'TaleBound — Beta Versiyası',
    closeLabel: 'Bağla',
    welcomeHeading: 'TaleBound-un beta versiyasına xoş gəlmisiniz!',
    devNotice1:
      'TaleBound hələ inkişaf mərhələsindədir. Buna görə tətbiqdən istifadə edərkən bəzi xətalar, çatışmayan funksiyalar və ya gözlənilməz hallar ilə qarşılaşa bilərsiniz.',
    devNotice2:
      'Qarşılaşdığınız xətaları və ya təkliflərinizi mənə bildirməyiniz TaleBound-un inkişafına böyük töhfə verəcək.',
    contactHeading: 'Xəta Bildirişi və Əlaqə',
    emailLabel: 'E-poçt',
    supportHeading: 'TaleBound-a Dəstək Olun',
    supportP1:
      'TaleBound-u GitHub üzərindən ödənişsiz istifadə edə və inkişaf prosesini izləyə bilərsiniz.',
    supportP2:
      'Layihəni bəyənirsinizsə və inkişaf prosesinin tamamlanmasına dəstək olmaq istəyirsinizsə, Fiuby üzərindən əldə edərək mənə dəstək ola bilərsiniz.',
    supportThanks:
      'Hər rəy, hər paylaşım və hər dəstək mənim üçün çox dəyərlidir. TaleBound-u birlikdə daha yaxşı səviyyəyə gətirmək üçün təşəkkür edirəm!',
    githubCta: 'Pulsuz İstifadə — GitHub',
    fiubyCta: 'Layihəyə Dəstək Ol — Fiuby',
    developerLabel: 'Tərtibatçı:',
  },
  en: {
    title: 'TaleBound — Beta Release',
    closeLabel: 'Close',
    welcomeHeading: 'Welcome to the TaleBound beta release!',
    devNotice1:
      'TaleBound is still in active development. You may encounter occasional bugs, missing features, or unexpected behavior while using the studio.',
    devNotice2:
      'Sharing any bugs or suggestions you discover will greatly help improve TaleBound.',
    contactHeading: 'Bug Reports & Contact',
    emailLabel: 'Email',
    supportHeading: 'Support TaleBound',
    supportP1:
      'You can use TaleBound for free on GitHub and follow its ongoing development.',
    supportP2:
      'If you enjoy the project and want to help bring development to completion, you can support the project by purchasing it on Fiuby.',
    supportThanks:
      'Every piece of feedback, every share, and every bit of support means a lot. Thank you for helping make TaleBound better together!',
    githubCta: 'Use Free — GitHub',
    fiubyCta: 'Support Project — Fiuby',
    developerLabel: 'Developer:',
  },
  ru: {
    title: 'TaleBound — Бета-версия',
    closeLabel: 'Закрыть',
    welcomeHeading: 'Добро пожаловать в бета-версию TaleBound!',
    devNotice1:
      'TaleBound всё ещё находится в активной разработке. Во время работы вы можете столкнуться с ошибками, отсутствующими функциями или неожиданным поведением.',
    devNotice2:
      'Ваши сообщения об ошибках и предложения очень помогут в дальнейшем развитии TaleBound.',
    contactHeading: 'Сообщения об ошибках и контакты',
    emailLabel: 'Эл. почта',
    supportHeading: 'Поддержать TaleBound',
    supportP1:
      'Вы можете бесплатно пользоваться TaleBound на GitHub и следить за ходом разработки.',
    supportP2:
      'Если вам нравится проект и вы хотите помочь довести разработку до конца, вы можете поддержать его, приобретя на Fiuby.',
    supportThanks:
      'Каждый отзыв, каждая рекомендация и любая поддержка очень ценны. Спасибо, что помогаете развивать TaleBound!',
    githubCta: 'Бесплатно — GitHub',
    fiubyCta: 'Поддержать проект — Fiuby',
    developerLabel: 'Разработчик:',
  },
  es: {
    title: 'TaleBound — Versión Beta',
    closeLabel: 'Cerrar',
    welcomeHeading: '¡Te damos la bienvenida a la versión beta de TaleBound!',
    devNotice1:
      'TaleBound sigue en desarrollo activo. Es posible que encuentres errores puntuales, funciones incompletas o comportamientos inesperados al usarlo.',
    devNotice2:
      'Enviar los errores o sugerencias que encuentres ayudará enormemente al crecimiento de TaleBound.',
    contactHeading: 'Reporte de errores y contacto',
    emailLabel: 'Correo electrónico',
    supportHeading: 'Apoya a TaleBound',
    supportP1:
      'Puedes usar TaleBound gratis en GitHub y seguir de cerca su proceso de desarrollo.',
    supportP2:
      'Si te gusta el proyecto y quieres contribuir a completar su desarrollo, puedes apoyarme adquiriéndolo en Fiuby.',
    supportThanks:
      'Cada comentario, cada mención y cada muestra de apoyo es muy valiosa. ¡Gracias por ayudarnos a llevar TaleBound más lejos!',
    githubCta: 'Uso gratuito — GitHub',
    fiubyCta: 'Apoyar el proyecto — Fiuby',
    developerLabel: 'Desarrollador:',
  },
  fr: {
    title: 'TaleBound — Version Bêta',
    closeLabel: 'Fermer',
    welcomeHeading: 'Bienvenue dans la version bêta de TaleBound !',
    devNotice1:
      'TaleBound est toujours en cours de développement. Vous pouvez rencontrer certains bugs, fonctionnalités manquantes ou comportements inattendus.',
    devNotice2:
      'Me signaler les bugs rencontrés ou vos suggestions contribuera grandement à l’évolution de TaleBound.',
    contactHeading: 'Signalement de bugs et contact',
    emailLabel: 'E-mail',
    supportHeading: 'Soutenir TaleBound',
    supportP1:
      'Vous pouvez utiliser TaleBound gratuitement sur GitHub et suivre l’avancement du développement.',
    supportP2:
      'Si vous appréciez le projet et souhaitez contribuer à finaliser son développement, vous pouvez me soutenir en l’achetant sur Fiuby.',
    supportThanks:
      'Chaque retour, chaque partage et chaque soutien compte énormément. Merci d’aider à faire progresser TaleBound !',
    githubCta: 'Gratuit — GitHub',
    fiubyCta: 'Soutenir le projet — Fiuby',
    developerLabel: 'Développeur :',
  },
  ja: {
    title: 'TaleBound — ベータ版',
    closeLabel: '閉じる',
    welcomeHeading: 'TaleBound ベータ版へようこそ！',
    devNotice1:
      'TaleBound は現在も開発中です。そのため、使用中に一部 の不具合や未実装の機能、予期しない動作が発生する場合があります。',
    devNotice2:
      '見つけた不具合やご提案をお知らせいただくことで、TaleBound の改善に大きく役立ちます。',
    contactHeading: '不具合報告とお問い合わせ',
    emailLabel: 'メール',
    supportHeading: 'TaleBound を支援する',
    supportP1:
      'GitHub から TaleBound を無料で利用し、開発の進捗を追うことができます。',
    supportP2:
      'このプロジェクトを気に入っていただけたら、Fiuby から購入して開発の完成を支援していただけると幸いです。',
    supportThanks:
      'すべてのフィードバック、シェア、ご支援に心より感謝します。一緒に TaleBound をより良くしていきましょう！',
    githubCta: '無料で使う — GitHub',
    fiubyCta: 'プロジェクトを支援 — Fiuby',
    developerLabel: '開発者:',
  },
};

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
  const {lang, direction} = useI18n();
  const copy = BETA_WELCOME_COPY[resolveCoreUiFallback(lang)];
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
      lang={lang}
      dir={direction}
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
                {copy.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            title={copy.closeLabel}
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
              {copy.welcomeHeading}
            </p>
            <p className="text-xs leading-relaxed text-[var(--ui-text-muted)]">
              {copy.devNotice1}
            </p>
            <p className="text-xs leading-relaxed text-[var(--ui-text-muted)]">
              {copy.devNotice2}
            </p>
          </div>

          {/* Bug Report & Contact Section */}
          <section aria-labelledby="beta-contact-heading" className="space-y-2">
            <h3
              id="beta-contact-heading"
              className="text-xs font-semibold tracking-wide text-[var(--ui-text)]"
            >
              {copy.contactHeading}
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
                      {copy.emailLabel}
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
              {copy.supportHeading}
            </h3>
            <div className="space-y-1.5 text-xs leading-relaxed text-[var(--ui-text-muted)]">
              <p>{copy.supportP1}</p>
              <p>{copy.supportP2}</p>
              <p className="text-[var(--ui-text)]">{copy.supportThanks}</p>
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
                <span>{copy.githubCta}</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
              </a>

              <a
                href={BETA_LINKS.fiuby}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-3 py-2 text-center text-xs font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
              >
                <HeartHandshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.fiubyCta}</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-85" aria-hidden="true" />
              </a>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-2.5 sm:px-5">
          <span className="text-[11px] font-medium text-[var(--ui-text-muted)]">
            {copy.developerLabel}{' '}
            <strong className="font-semibold text-[var(--ui-text)]">Arif Kılıç</strong>
          </span>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-8 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-accent)] px-4 py-1.5 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
          >
            {copy.closeLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
