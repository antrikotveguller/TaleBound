import {useCallback, useEffect, useRef, useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {ArrowRight} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';
import {getEngineIntroLogoCandidates} from '../utils/introSequence';

interface IntroSplashProps {
  onComplete: () => void;
}

const SPLASH_FADE_START_MS = 2700;
const SPLASH_DURATION_MS = 3500;
const LOGO_CANDIDATES = getEngineIntroLogoCandidates();

export function IntroSplash({onComplete}: IntroSplashProps) {
  const {t} = useI18n();
  const prefersReducedMotion = useReducedMotion();
  const [isExiting, setIsExiting] = useState(false);
  const [logoCandidateIdx, setLogoCandidateIdx] = useState(0);
  const [logoError, setLogoError] = useState(false);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finishSplash = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setIsExiting(true);
    }, SPLASH_FADE_START_MS);

    const doneTimer = window.setTimeout(() => {
      finishSplash();
    }, SPLASH_DURATION_MS);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        finishSplash();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [finishSplash]);

  const handleLogoImgError = () => {
    if (logoCandidateIdx + 1 < LOGO_CANDIDATES.length) {
      setLogoCandidateIdx((prev) => prev + 1);
    } else {
      setLogoError(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('splash.dialogLabel')}
      onClick={finishSplash}
      className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[#090b11] bg-[radial-gradient(circle_at_50%_46%,rgba(206,151,90,0.08)_0%,rgba(9,11,17,0)_58%)] px-3 sm:px-6 transition-opacity duration-[800ms] ease-out select-none ${
        isExiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Top-right Skip button */}
      <button
        type="button"
        aria-label={t('splash.skipButton')}
        disabled={isExiting}
        onClick={(e) => {
          e.stopPropagation();
          finishSplash();
        }}
        className={`fixed top-6 right-6 z-10 inline-flex items-center gap-2 rounded-lg border border-[#2E2821] bg-[#11100F] px-4 py-2 text-sm font-medium text-[#EED9B7] transition-all duration-200 hover:border-[#CE975A]/80 hover:bg-[#191614] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CE975A] ${
          isExiting ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <span>{t('splash.skipButton')}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>

      {/* Center Stage: 0.0s - 1.2s logo reveal, 1.2s - 2.7s credit reveal, 2.7s - 3.5s fade-out */}
      <div
        className={`relative flex w-full max-w-xl flex-col items-center text-center transition-opacity duration-300 ${
          isExiting ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <motion.div
          initial={prefersReducedMotion ? {opacity: 1, scale: 1} : {opacity: 0, scale: 0.94}}
          animate={{opacity: 1, scale: 1}}
          transition={{duration: prefersReducedMotion ? 0 : 1.2, ease: [0.16, 1, 0.3, 1]}}
          className="flex items-center justify-center"
        >
          {logoError ? (
            <div className="flex h-64 w-64 flex-col items-center justify-center px-6 sm:h-80 sm:w-80">
              <span className="font-display text-3xl font-bold tracking-tight text-[#EED9B7]">
                TaleBound
              </span>
              <span className="mt-2 text-xs text-[#CE975A]">{t('splash.tagline')}</span>
            </div>
          ) : (
            <img
              src={LOGO_CANDIDATES[logoCandidateIdx]}
              alt={t('splash.logoAlt')}
              referrerPolicy="no-referrer"
              onError={handleLogoImgError}
              className="pixelated-art h-64 w-64 object-contain sm:h-80 sm:w-80"
            />
          )}
        </motion.div>

        <motion.div
          initial={prefersReducedMotion ? {opacity: 1, y: 0} : {opacity: 0, y: 6}}
          animate={{opacity: 1, y: 0}}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.55,
            delay: prefersReducedMotion ? 0 : 1.2,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="mt-10 flex w-full flex-col items-center sm:mt-12"
        >
          <p className="max-w-full whitespace-nowrap text-center text-[clamp(9.5px,2.7vw,13px)] font-normal leading-snug tracking-[0.01em] text-[#C8B9A3]">
            Developed by <strong className="font-bold text-[#EED9B7]">Arif Kılıç</strong>
            {' · '}
            Built with <strong className="font-bold text-[#EED9B7]">Google AI Studio</strong>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
