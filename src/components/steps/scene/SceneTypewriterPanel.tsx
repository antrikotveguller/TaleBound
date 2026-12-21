import {useEffect} from 'react';
import {Keyboard, Volume2} from 'lucide-react';
import {TYPEWRITER_SOUND_IDS, TYPEWRITER_SPEED_PRESETS} from '../../../data/genreTemplates';
import {useBufferedRange} from '../../../hooks/useBufferedRange';
import {useI18n} from '../../../i18n/I18nContext';
import {
  SceneItem,
  SceneTypewriterMode,
  ThemeSettings,
  TypewriterSoundId,
} from '../../../types/project';
import {
  playTypewriterTestBurst,
  stopTypewriterTestBurst,
  unlockTypewriterAudio,
} from '../../../utils/typewriterAudio';

interface SceneTypewriterPanelProps {
  scene: SceneItem;
  theme: ThemeSettings;
  onUpdateScene: (sceneId: string, patch: Partial<SceneItem>) => void;
}

export function SceneTypewriterPanel({
  scene,
  theme,
  onUpdateScene,
}: SceneTypewriterPanelProps) {
  const {t} = useI18n();
  useEffect(() => () => stopTypewriterTestBurst(), []);
  const speedRange = useBufferedRange({
    value: scene.typewriterSpeedMs ?? theme.typewriterSpeedMs,
    onCommit: (nextVal) => onUpdateScene(scene.id, {typewriterSpeedMs: Math.round(nextVal)}),
  });

  return (
    <div className="space-y-3 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ui-text)]">
        <Keyboard className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
        <span>{t('stepScene.typewriterHeading')}</span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {(
          [
            {
              id: 'default',
              label: t('stepScene.typewriterInherit', {
                sound: t(`typewriter.sounds.${theme.typewriterSound}.name`),
                ms: theme.typewriterSpeedMs,
              }),
            },
            {
              id: 'custom',
              label: t('stepScene.typewriterCustom'),
            },
          ] as {id: SceneTypewriterMode; label: string}[]
        ).map((opt) => {
          const isActive = (scene.typewriterMode ?? 'default') === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                onUpdateScene(scene.id, {
                  typewriterMode: opt.id,
                  typewriterSound:
                    opt.id === 'custom'
                      ? (scene.typewriterSound ?? theme.typewriterSound)
                      : scene.typewriterSound,
                  typewriterSpeedMs:
                    opt.id === 'custom'
                      ? (scene.typewriterSpeedMs ?? theme.typewriterSpeedMs)
                      : scene.typewriterSpeedMs,
                })
              }
              className={`rounded-lg border px-2.5 py-2 text-start text-xs font-medium transition-colors ${
                isActive
                  ? 'border-[var(--ui-accent)] bg-[var(--ui-surface)] text-[var(--ui-text)]'
                  : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {scene.typewriterMode === 'custom' && (
        <div className="space-y-3 border-t border-[var(--ui-border)] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-[180px] flex-1">
              <label
                htmlFor="scene-typewriter-sound"
                className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
              >
                {t('typewriter.soundLabel')}
              </label>
              <select
                id="scene-typewriter-sound"
                value={scene.typewriterSound ?? theme.typewriterSound}
                onChange={(e) => {
                  const nextSound = e.target.value as TypewriterSoundId;
                  unlockTypewriterAudio();
                  onUpdateScene(scene.id, {typewriterSound: nextSound});
                  if (nextSound !== 'none') {
                    playTypewriterTestBurst(
                      nextSound,
                      scene.typewriterSpeedMs ?? theme.typewriterSpeedMs,
                    );
                  } else {
                    stopTypewriterTestBurst();
                  }
                }}
                className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                {TYPEWRITER_SOUND_IDS.map((soundId) => (
                  <option key={soundId} value={soundId}>
                    {t(`typewriter.sounds.${soundId}.name`)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={(scene.typewriterSound ?? theme.typewriterSound) === 'none'}
              onClick={() =>
                playTypewriterTestBurst(
                  scene.typewriterSound ?? theme.typewriterSound,
                  scene.typewriterSpeedMs ?? theme.typewriterSpeedMs,
                )
              }
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            >
              <Volume2 className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
              <span>{t('typewriter.testSoundBtn')}</span>
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[var(--ui-text-muted)]">
                {t('typewriter.speedLabel')}
              </span>
              <span className="font-studio-mono text-[var(--ui-accent-fg)] tabular-nums">
                {t('typewriter.msPerChar', {
                  ms: Math.round(speedRange.displayValue),
                })}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {TYPEWRITER_SPEED_PRESETS.map((preset) => {
                const isMatch = Math.abs(speedRange.displayValue - preset.ms) <= 3;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onUpdateScene(scene.id, {typewriterSpeedMs: preset.ms})}
                    className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors tabular-nums ${
                      isMatch
                        ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-text)]'
                        : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                    }`}
                  >
                    {t(`typewriter.speeds.${preset.id}`)} ({preset.ms} ms)
                  </button>
                );
              })}
            </div>

            <input
              aria-label={t('typewriter.speedLabel')}
              type="range"
              min={10}
              max={100}
              step={2}
              {...speedRange.inputProps}
              className="touch-none h-2 w-full cursor-pointer accent-[var(--ui-accent)]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
