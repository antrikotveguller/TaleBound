import {useEffect} from 'react';
import {Gamepad2, Keyboard, RotateCcw, Terminal, Volume2, VolumeX} from 'lucide-react';
import {
  AVAILABLE_FONTS,
  GENRE_TEMPLATES,
  getGenreTemplate,
  TYPEWRITER_SOUND_IDS,
  TYPEWRITER_SPEED_PRESETS,
} from '../../data/genreTemplates';
import {useBufferedRange} from '../../hooks/useBufferedRange';
import {useI18n} from '../../i18n/I18nContext';
import {GenreId, ThemeSettings, TypewriterSoundId} from '../../types/project';
import {
  playTypewriterTestBurst,
  stopTypewriterTestBurst,
  unlockTypewriterAudio,
} from '../../utils/typewriterAudio';
import {
  DEFAULT_DIALOGUE_BORDER_STYLE,
  DIALOGUE_BORDER_STYLES,
  getDialogueBoxCss,
  getGameFontStack,
} from '../../utils/dialogueBoxStyle';

interface StepThemeEditorProps {
  theme: ThemeSettings;
  onSelectGenre: (nextTheme: ThemeSettings) => void;
  onUpdateTheme: (patch: Partial<ThemeSettings>) => void;
}

interface ColorFieldProps {
  id: string;
  label: string;
  value: string;
  colorCodeAria: string;
  onChange: (value: string) => void;
}

function ColorField({id, label, value, colorCodeAria, onChange}: ColorFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-[var(--ui-text)]">
        {label}
      </label>
      <div className="flex items-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 focus-within:border-[var(--ui-accent)]">
        <input
          id={id}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-8 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={value.toUpperCase()}
          aria-label={colorCodeAria}
          onChange={(e) => {
            const next = e.target.value.trim();
            if (/^#[0-9A-Fa-f]{0,6}$/.test(next)) {
              onChange(next);
            }
          }}
          onBlur={(e) => {
            if (!/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
              onChange(value);
            }
          }}
          className="font-studio-mono w-full bg-transparent text-xs text-[var(--ui-text)] focus:outline-none"
        />
      </div>
    </div>
  );
}

export function StepThemeEditor({
  theme,
  onSelectGenre,
  onUpdateTheme,
}: StepThemeEditorProps) {
  const {t} = useI18n();
  useEffect(() => () => stopTypewriterTestBurst(), []);
  const activeTemplate = getGenreTemplate(theme.genreId);
  const opacityRange = useBufferedRange({
    value: theme.dialogueOpacity,
    onCommit: (nextVal) => onUpdateTheme({dialogueOpacity: nextVal}),
  });
  const speedRange = useBufferedRange({
    value: theme.typewriterSpeedMs,
    onCommit: (nextVal) => onUpdateTheme({typewriterSpeedMs: Math.round(nextVal)}),
  });

  const handleChooseTemplate = (genreId: GenreId) => {
    unlockTypewriterAudio();
    const preset = getGenreTemplate(genreId);
    onSelectGenre({...preset.theme});
  };

  const renderSoundIcon = (soundId: TypewriterSoundId) => {
    if (soundId === 'none') return <VolumeX className="h-4 w-4 text-[var(--ui-text-muted)]" />;
    if (soundId === 'classic-typewriter')
      return <Terminal className="h-4 w-4 text-[var(--ui-accent-fg)]" />;
    if (soundId === 'retro-8bit')
      return <Gamepad2 className="h-4 w-4 text-[var(--ui-accent-fg)]" />;
    return <Keyboard className="h-4 w-4 text-[var(--ui-accent-fg)]" />;
  };

  return (
    <section aria-labelledby="step-1-heading" className="space-y-6">
      <div>
        <h1
          id="step-1-heading"
          dir="auto"
          className="font-display text-xl font-bold text-[var(--ui-text)] sm:text-2xl"
        >
          {t('stepTheme.heading')}
        </h1>
        <p dir="auto" className="mt-1 text-sm text-[var(--ui-text-muted)]">{t('stepTheme.subheading')}</p>
      </div>

      {/* 4 Genre Preset Cards */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 dir="auto" className="text-xs font-semibold tracking-wide text-[var(--ui-text)]">
            {t('stepTheme.presetsHeading')}
          </h2>
          <button
            type="button"
            onClick={() => onSelectGenre({...activeTemplate.theme})}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ui-text-muted)] transition-colors hover:text-[var(--ui-accent-fg)] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>{t('stepTheme.resetPreset')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {GENRE_TEMPLATES.map((preset) => {
            const isSelected = theme.genreId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleChooseTemplate(preset.id)}
                aria-pressed={isSelected}
                className={`tb-text-left flex h-full min-w-0 flex-col justify-between rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] ${
                  isSelected
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-surface-2)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-2)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <span dir="auto" className="font-display shrink-0 text-base font-semibold whitespace-nowrap text-[var(--ui-text)]">
                      {t(`genres.${preset.id}.name`)}
                    </span>
                    <span
                      dir="auto"
                      className={`text-[11px] font-medium ${
                        isSelected ? 'text-[var(--ui-accent-fg)]' : 'text-[var(--ui-text-muted)]'
                      }`}
                    >
                      {t(`genres.${preset.id}.shortTag`)}
                    </span>
                  </div>
                  <p dir="auto" className="mt-1.5 text-xs leading-relaxed text-[var(--ui-text-muted)]">
                    {t(`genres.${preset.id}.description`)}
                  </p>
                </div>

                {/* Palette & Font signature line */}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--ui-border)] pt-3">
                  <span
                    dir="ltr"
                    className="truncate text-xs text-[var(--ui-text)] bidi-isolate"
                    style={{fontFamily: getGameFontStack(preset.theme.fontFamily)}}
                  >
                    {preset.theme.fontFamily}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                    {[
                      preset.theme.dialogueBgColor,
                      preset.theme.borderColor,
                      preset.theme.textColor,
                      preset.theme.accentColor,
                    ].map((swatch, idx) => (
                      <span
                        key={`${preset.id}-${idx}`}
                        className="h-3.5 w-3.5 rounded-sm border border-[var(--ui-swatch-border)]"
                        style={{backgroundColor: swatch}}
                      />
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Typography & Color Customization */}
      <div className="space-y-5 border-t border-[var(--ui-border)] pt-6">
        <h2 className="text-xs font-semibold tracking-wide text-[var(--ui-text)]">
          {t('stepTheme.customizeHeading')}
        </h2>

        {/* Font Selector */}
        <div>
          <label
            htmlFor="theme-font-select"
            className="block text-xs font-medium text-[var(--ui-text)]"
          >
            {t('stepTheme.fontLabel')}
          </label>
          <select
            id="theme-font-select"
            value={theme.fontFamily}
            onChange={(e) => onUpdateTheme({fontFamily: e.target.value})}
            className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2.5 text-sm text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
          >
            {AVAILABLE_FONTS.map((font) => (
              <option key={font.value} value={font.value}>
                {font.label} — {t(`fonts.${font.value}`)}
              </option>
            ))}
          </select>
        </div>

        {/* Dialogue Box Border Style Selector */}
        <div>
          <span className="block text-xs font-medium text-[var(--ui-text)]">
            {t('stepTheme.dialogueBorderLabel')}
          </span>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DIALOGUE_BORDER_STYLES.map((borderStyle) => {
              const activeStyle = theme.dialogueBorderStyle ?? DEFAULT_DIALOGUE_BORDER_STYLE;
              const isSelected = activeStyle === borderStyle;
              const miniBoxStyle = getDialogueBoxCss({
                borderStyle,
                borderColor: theme.borderColor,
                backgroundColor: theme.dialogueBgColor,
                unit: 0.75,
                variant: 'button',
              });
              return (
                <button
                  key={borderStyle}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onUpdateTheme({dialogueBorderStyle: borderStyle})}
                  className={`tb-text-left flex h-full min-w-0 items-center gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[var(--ui-accent)] bg-[var(--ui-surface-2)]'
                      : 'border-[var(--ui-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-2)]'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="flex h-9 w-12 shrink-0 items-center justify-center text-[11px] font-bold"
                    style={{
                      ...miniBoxStyle,
                      color: theme.textColor,
                      fontFamily: getGameFontStack(theme.fontFamily),
                    }}
                  >
                    Aa
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--ui-text)]">
                      {t(`dialogueBorders.${borderStyle}.name`)}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-snug text-[var(--ui-text-muted)]">
                      {t(`dialogueBorders.${borderStyle}.desc`)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Opacity Slider */}
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="dialogue-opacity"
              className="text-xs font-medium text-[var(--ui-text)]"
            >
              {t('stepTheme.opacityLabel')}
            </label>
            <span className="font-studio-mono text-xs font-medium text-[var(--ui-accent-fg)] tabular-nums">
              {Math.round(opacityRange.displayValue * 100)}%
            </span>
          </div>
          <input
            id="dialogue-opacity"
            type="range"
            min={0.2}
            max={1}
            step={0.02}
            {...opacityRange.inputProps}
            className="touch-none mt-2 h-2 w-full cursor-pointer accent-[var(--ui-accent)]"
          />
        </div>

        {/* Color Pickers Grid */}
        <div className="grid grid-cols-1 gap-3.5 min-[400px]:grid-cols-2">
          <ColorField
            id="color-dialogue-bg"
            label={t('stepTheme.bgColorLabel')}
            colorCodeAria={t('stepTheme.colorCodeAria', {label: t('stepTheme.bgColorLabel')})}
            value={theme.dialogueBgColor}
            onChange={(val) => onUpdateTheme({dialogueBgColor: val})}
          />
          <ColorField
            id="color-border"
            label={t('stepTheme.borderColorLabel')}
            colorCodeAria={t('stepTheme.colorCodeAria', {label: t('stepTheme.borderColorLabel')})}
            value={theme.borderColor}
            onChange={(val) => onUpdateTheme({borderColor: val})}
          />
          <ColorField
            id="color-text"
            label={t('stepTheme.textColorLabel')}
            colorCodeAria={t('stepTheme.colorCodeAria', {label: t('stepTheme.textColorLabel')})}
            value={theme.textColor}
            onChange={(val) => onUpdateTheme({textColor: val})}
          />
          <ColorField
            id="color-accent"
            label={t('stepTheme.accentColorLabel')}
            colorCodeAria={t('stepTheme.colorCodeAria', {label: t('stepTheme.accentColorLabel')})}
            value={theme.accentColor}
            onChange={(val) => onUpdateTheme({accentColor: val})}
          />
        </div>
      </div>

      {/* Typewriter Effect & Key Sound Settings */}
      <div className="space-y-4 border-t border-[var(--ui-border)] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wide text-[var(--ui-text)]">
            {t('typewriter.sectionHeading')}
          </h2>
          <button
            type="button"
            disabled={theme.typewriterSound === 'none'}
            onClick={() => playTypewriterTestBurst(theme.typewriterSound, theme.typewriterSpeedMs)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              theme.typewriterSound === 'none'
                ? 'cursor-not-allowed border-[var(--ui-border)] opacity-45 text-[var(--ui-text-subtle)]'
                : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)] hover:border-[var(--ui-accent-border)]'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{t('typewriter.testSoundBtn')}</span>
          </button>
        </div>

        {/* Key Sound Cards */}
        <div>
          <span className="block text-xs font-medium text-[var(--ui-text)]">
            {t('typewriter.soundLabel')}
          </span>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {TYPEWRITER_SOUND_IDS.map((soundId) => {
              const selected = theme.typewriterSound === soundId;
              return (
                <button
                  key={soundId}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    unlockTypewriterAudio();
                    onUpdateTheme({typewriterSound: soundId});
                    if (soundId !== 'none') {
                      playTypewriterTestBurst(soundId, theme.typewriterSpeedMs);
                    } else {
                      stopTypewriterTestBurst();
                    }
                  }}
                  className={`tb-text-left flex h-full min-w-0 items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                    selected
                      ? 'border-[var(--ui-accent)] bg-[var(--ui-surface-2)]'
                      : 'border-[var(--ui-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-2)]'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">{renderSoundIcon(soundId)}</div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--ui-text)]">
                      {t(`typewriter.sounds.${soundId}.name`)}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-snug text-[var(--ui-text-muted)]">
                      {t(`typewriter.sounds.${soundId}.desc`)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Typing Speed Presets & Fine Slider */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="theme-typewriter-speed"
              className="text-xs font-medium text-[var(--ui-text)]"
            >
              {t('typewriter.speedLabel')}
            </label>
            <span className="font-studio-mono text-xs font-medium text-[var(--ui-accent-fg)] tabular-nums">
              {t('typewriter.msPerChar', {ms: Math.round(speedRange.displayValue)})}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-3">
            {TYPEWRITER_SPEED_PRESETS.map((preset) => {
              const isMatch = Math.abs(speedRange.displayValue - preset.ms) <= 3;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    unlockTypewriterAudio();
                    onUpdateTheme({typewriterSpeedMs: preset.ms});
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                    isMatch
                      ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-text)]'
                      : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text-muted)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]'
                  }`}
                >
                  {t(`typewriter.speeds.${preset.id}`)} ({preset.ms} ms)
                </button>
              );
            })}
          </div>

          <input
            id="theme-typewriter-speed"
            type="range"
            min={10}
            max={100}
            step={2}
            {...speedRange.inputProps}
            className="touch-none h-2 w-full cursor-pointer accent-[var(--ui-accent)]"
          />
          <p className="text-[11px] text-[var(--ui-text-muted)]">
            {t('typewriter.punctuationNote')}
          </p>
        </div>
      </div>
    </section>
  );
}
