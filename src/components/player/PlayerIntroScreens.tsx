import {motion, useReducedMotion} from 'motion/react';
import {useI18n} from '../../i18n/I18nContext';
import {AssetMeta} from '../../types/project';
import {ENGINE_INTRO_LOGO_SRC} from '../../utils/introSequence';
import {PlayerScreen} from './PlayerTopBar';

interface PlayerIntroScreensProps {
  screen: PlayerScreen;
  introFadingOut: boolean;
  engineLogoError: boolean;
  onEngineLogoError: () => void;
  devIntroUrl?: string;
  devIntroMeta?: AssetMeta;
  unit: number;
  onSkipCurrentIntro: () => void;
}

export function PlayerIntroScreens({
  screen,
  introFadingOut,
  engineLogoError,
  onEngineLogoError,
  devIntroUrl,
  devIntroMeta,
  unit,
  onSkipCurrentIntro,
}: PlayerIntroScreensProps) {
  const {t} = useI18n();
  const prefersReducedMotion = useReducedMotion();

  if (screen === 'engine-intro') {
    return (
      <div
        aria-label="TaleBound Engine Intro"
        onClick={onSkipCurrentIntro}
        style={{
          backgroundColor: '#080809',
          fontFamily: '"Plus Jakarta Sans", sans-serif',
        }}
        className={`absolute inset-0 z-30 flex cursor-pointer flex-col items-center justify-center transition-opacity duration-[800ms] ease-out select-none ${
          introFadingOut ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="relative flex flex-col items-center text-center">
          <motion.div
            initial={prefersReducedMotion ? {opacity: 1, scale: 1} : {opacity: 0, scale: 0.94}}
            animate={{opacity: 1, scale: 1}}
            transition={{duration: prefersReducedMotion ? 0 : 1.2, ease: [0.16, 1, 0.3, 1]}}
            className="mix-blend-lighten flex items-center justify-center"
          >
            {engineLogoError ? (
              <div
                style={{
                  width: `${Math.round(300 * unit)}px`,
                  height: `${Math.round(300 * unit)}px`,
                }}
                className="flex flex-col items-center justify-center rounded-xl border border-[#2E2821] bg-[#11100F] px-6"
              >
                <span
                  style={{fontSize: `${Math.round(30 * unit)}px`}}
                  className="font-bold tracking-tight text-[#EED9B7]"
                >
                  TaleBound
                </span>
                <span
                  style={{fontSize: `${Math.round(12 * unit)}px`}}
                  className="mt-2 text-[#CE975A]"
                >
                  Visual Novel Engine
                </span>
              </div>
            ) : (
              <img
                src={ENGINE_INTRO_LOGO_SRC}
                alt="TaleBound pixel art logo"
                referrerPolicy="no-referrer"
                onError={onEngineLogoError}
                style={{
                  width: `${Math.round(310 * unit)}px`,
                  height: `${Math.round(310 * unit)}px`,
                }}
                className="pixelated-art object-contain"
              />
            )}
          </motion.div>
        </div>

        <div
          className="pointer-events-none absolute inset-x-0 text-center tracking-wide text-[#EED9B7]/65"
          style={{
            bottom: `${Math.max(14, Math.round(22 * unit))}px`,
            fontSize: `${Math.max(11, Math.round(13 * unit))}px`,
          }}
        >
          {t('player.introSkipHint')}
        </div>
      </div>
    );
  }

  if (screen === 'dev-intro' && devIntroUrl) {
    return (
      <div
        aria-label={t('player.devIntroLabel')}
        onClick={onSkipCurrentIntro}
        style={{backgroundColor: '#080809'}}
        className={`absolute inset-0 z-30 flex cursor-pointer items-center justify-center transition-opacity duration-[400ms] ease-out select-none ${
          introFadingOut ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <img
          key={devIntroUrl}
          src={devIntroUrl}
          alt={devIntroMeta?.fileName || t('player.devIntroLabel')}
          referrerPolicy="no-referrer"
          onError={onSkipCurrentIntro}
          style={{imageRendering: devIntroMeta?.pixelArt ? 'pixelated' : 'auto'}}
          className="h-full w-full object-contain"
        />
        <div
          className="pointer-events-none absolute inset-x-0 text-center tracking-wide text-white/70 drop-shadow"
          style={{
            bottom: `${Math.max(14, Math.round(22 * unit))}px`,
            fontSize: `${Math.max(11, Math.round(13 * unit))}px`,
          }}
        >
          {t('player.introSkipHint')}
        </div>
      </div>
    );
  }

  return null;
}
