import {useState} from 'react';
import {
  ChevronDown,
  ChevronRight,
  Columns2,
  Eye,
  Layers,
  Pipette,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import {useBufferedRange} from '../hooks/useBufferedRange';
import {useI18n} from '../i18n/I18nContext';
import {ErrorBoundary} from './ErrorBoundary';
import {
  DitherAlgorithm,
  DitherPaletteId,
  GenreId,
  VisualEffectConfig,
  VisualEffectScope,
  VisualEffectTarget,
} from '../types/project';
import {extractPaletteFromVisual} from '../utils/ditherCache';
import {
  createDefaultVisualEffect,
  DEFAULT_VISUAL_EFFECT,
  DITHER_ALGORITHMS,
  DITHER_PALETTES,
  DITHER_PRESETS,
  isVisualEffectActive,
  normalizeVisualEffect,
  resolvePaletteColors,
} from '../utils/ditherCatalog';

export interface EffectCompareState {
  holdOriginal: boolean;
  splitEnabled: boolean;
  splitPercent: number;
}

interface DitherLabPanelProps {
  target: VisualEffectTarget;
  effect?: VisualEffectConfig;
  sourceUrl?: string;
  hasAsset?: boolean;
  fallbackBackdrop?: {
    genreId: GenreId;
    accentColor: string;
    width: number;
    height: number;
  };
  defaultOpen?: boolean;
  compareState: EffectCompareState;
  onChangeCompareState: (patch: Partial<EffectCompareState>) => void;
  onApplyEffect: (
    target: VisualEffectTarget,
    effect: VisualEffectConfig,
    scope: VisualEffectScope,
  ) => void;
  onNotify?: (type: 'info' | 'success' | 'error', text: string) => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step?: number;
  formatValue: (val: number) => string;
  hint?: string;
  onChange: (val: number) => void;
}

function SliderRow({
  id,
  label,
  value,
  defaultValue,
  min,
  max,
  step = 1,
  formatValue,
  hint,
  onChange,
}: SliderRowProps) {
  const {t} = useI18n();
  const {displayValue, inputProps} = useBufferedRange({
    value,
    onCommit: onChange,
    throttleMs: 64,
  });
  const isModified = Math.abs(displayValue - defaultValue) > 0.001;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[11px] font-medium text-[var(--ui-text)]">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <span className="font-studio-mono text-[11px] font-medium text-[var(--ui-accent-fg)] tabular-nums">
            {formatValue(displayValue)}
          </span>
          {isModified && (
            <button
              type="button"
              onClick={() => onChange(defaultValue)}
              aria-label={t('dither.resetSliderAria', {label})}
              className="rounded p-0.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        {...inputProps}
        className="touch-none h-1.5 w-full cursor-pointer accent-[var(--ui-accent)]"
      />
      {hint && <p className="text-[10px] leading-snug text-[var(--ui-text-muted)]">{hint}</p>}
    </div>
  );
}

function DitherLabPanelInner({
  target,
  effect,
  sourceUrl,
  hasAsset = false,
  fallbackBackdrop,
  defaultOpen = false,
  compareState,
  onChangeCompareState,
  onApplyEffect,
  onNotify,
}: DitherLabPanelProps) {
  const {t} = useI18n();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isExtracting, setIsExtracting] = useState(false);
  const splitRange = useBufferedRange({
    value: compareState.splitPercent,
    onCommit: (nextVal) => onChangeCompareState({splitPercent: Math.round(nextVal)}),
  });

  const current = normalizeVisualEffect(effect);
  const active = isVisualEffectActive(current);
  const resolvedPalette = resolvePaletteColors(current);
  const selectedAlgMeta = DITHER_ALGORITHMS.find((a) => a.id === current.algorithm);
  const canExtract = Boolean(sourceUrl || fallbackBackdrop);

  const idPrefix =
    target.kind === 'menu-bg'
      ? 'dither-menu'
      : target.kind === 'scene-bg'
        ? `dither-scenebg-${target.sceneId}`
        : `dither-char-${target.sceneId}-${target.characterId}`;

  const updateSingle = (patch: Partial<VisualEffectConfig>) => {
    onApplyEffect(target, {...current, ...patch}, 'single');
  };

  const handleResetAll = () => {
    onApplyEffect(target, createDefaultVisualEffect(), 'single');
  };

  const handleExtractPalette = async () => {
    if (!canExtract || isExtracting) return;
    setIsExtracting(true);
    try {
      const colors = await extractPaletteFromVisual({
        sourceUrl,
        fallbackBackdrop,
        count: 8,
      });
      if (colors.length > 0) {
        updateSingle({
          paletteId: 'custom',
          customPalette: colors,
          algorithm: current.algorithm === 'none' ? 'floyd-steinberg' : current.algorithm,
        });
      }
    } catch {
      onNotify?.('error', t('dither.extractPaletteError'));
    } finally {
      setIsExtracting(false);
    }
  };

  const handleApplyScope = (scope: VisualEffectScope) => {
    onApplyEffect(target, current, scope);
    if (!onNotify) return;
    if (scope === 'same-asset') {
      onNotify('success', t('dither.scopeAppliedSameAsset'));
    } else if (scope === 'all-backgrounds') {
      onNotify('success', t('dither.scopeAppliedAllBg'));
    } else if (scope === 'all-characters') {
      onNotify('success', t('dither.scopeAppliedAllChar'));
    }
  };

  const orderedAlgs = DITHER_ALGORITHMS.filter((a) => a.category === 'ordered');
  const errorAlgs = DITHER_ALGORITHMS.filter((a) => a.category === 'error-diffusion');
  const stylizedAlgs = DITHER_ALGORITHMS.filter((a) => a.category === 'stylized');

  return (
    <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)]">
      {/* Accordion Header */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-start transition-colors hover:bg-[var(--ui-surface-hover)]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Sliders className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--ui-text)]">
                {t('dither.title')}
              </span>
              <span
                className={`text-[11px] font-medium ${
                  active ? 'text-[var(--ui-accent-fg)]' : 'text-[var(--ui-text-muted)]'
                }`}
              >
                ·{' '}
                {active
                  ? `${t(`dither.algorithms.${current.algorithm}`)} · ${t(`dither.palettes.${current.paletteId}`)}`
                  : t('dither.originalStatus')}
              </span>
            </div>
          </div>
        </div>
        {isOpen ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ui-text-muted)]" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ui-text-muted)] rtl:rotate-180" />
        )}
      </button>

      {isOpen && (
        <div className="space-y-4 border-t border-[var(--ui-border)] p-3.5">
          {/* Subtitle & Compare / Reset Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[var(--ui-text-muted)]">{t('dither.subtitle')}</p>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Hold-to-Compare Before/After */}
              <button
                type="button"
                onMouseDown={() => onChangeCompareState({holdOriginal: true})}
                onMouseUp={() => onChangeCompareState({holdOriginal: false})}
                onMouseLeave={() => {
                  if (compareState.holdOriginal) {
                    onChangeCompareState({holdOriginal: false});
                  }
                }}
                onTouchStart={() => onChangeCompareState({holdOriginal: true})}
                onTouchEnd={() => onChangeCompareState({holdOriginal: false})}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    onChangeCompareState({holdOriginal: true});
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    onChangeCompareState({holdOriginal: false});
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap select-none ${
                  compareState.holdOriginal
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>
                  {compareState.holdOriginal
                    ? t('dither.showingOriginal')
                    : t('dither.holdBeforeAfter')}
                </span>
              </button>

              {/* Split-View Compare */}
              <button
                type="button"
                aria-pressed={compareState.splitEnabled}
                onClick={() => onChangeCompareState({splitEnabled: !compareState.splitEnabled})}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  compareState.splitEnabled
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>{t('dither.splitCompare')}</span>
              </button>

              {active && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-danger-border)] hover:text-[var(--ui-danger-text)] whitespace-nowrap"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{t('dither.resetAll')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Split Divider Slider */}
          {compareState.splitEnabled && (
            <div className="rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-surface-2)] px-3 py-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[var(--ui-text)]">
                  {t('dither.beforeLabel')} / {t('dither.afterLabel')}
                </span>
                <span className="font-studio-mono text-[var(--ui-accent-fg)] tabular-nums">
                  {Math.round(splitRange.displayValue)}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                {...splitRange.inputProps}
                aria-label={t('dither.splitPosition')}
                className="touch-none mt-1 h-1.5 w-full cursor-pointer accent-[var(--ui-accent)]"
              />
            </div>
          )}

          {/* 8 One-Click Presets */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ui-text)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
              <span>{t('dither.presetsHeading')}</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {DITHER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onApplyEffect(
                      target,
                      {
                        ...preset.config,
                        alphaCutout:
                          target.kind === 'character' ? preset.config.alphaCutout : 0,
                      },
                      'single',
                    )
                  }
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-start text-[11px] font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]"
                >
                  <span className="truncate">{t(`dither.presets.${preset.id}`)}</span>
                  <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
                    {preset.swatchColors.map((c, idx) => (
                      <span
                        key={`${preset.id}-${idx}`}
                        className="h-2.5 w-2.5 rounded-xs border border-[var(--ui-swatch-border)]"
                        style={{backgroundColor: c}}
                      />
                    ))}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Algorithm & Palette */}
          <div className="grid grid-cols-1 gap-3 border-t border-[var(--ui-border)] pt-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${idPrefix}-alg`}
                className="block text-[11px] font-medium text-[var(--ui-text)]"
              >
                {t('dither.algorithmLabel')}
              </label>
              <select
                id={`${idPrefix}-alg`}
                value={current.algorithm}
                onChange={(e) => updateSingle({algorithm: e.target.value as DitherAlgorithm})}
                className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-2 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                <option value="none">{t('dither.algorithms.none')}</option>
                <optgroup label={t('dither.categories.ordered')}>
                  {orderedAlgs.map((a) => (
                    <option key={a.id} value={a.id}>
                      {t(`dither.algorithms.${a.id}`)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t('dither.categories.error-diffusion')}>
                  {errorAlgs.map((a) => (
                    <option key={a.id} value={a.id}>
                      {t(`dither.algorithms.${a.id}`)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t('dither.categories.stylized')}>
                  {stylizedAlgs.map((a) => (
                    <option key={a.id} value={a.id}>
                      {t(`dither.algorithms.${a.id}`)}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`${idPrefix}-pal`}
                  className="block text-[11px] font-medium text-[var(--ui-text)]"
                >
                  {t('dither.paletteLabel')}
                </label>
                {canExtract && (
                  <button
                    type="button"
                    disabled={isExtracting}
                    onClick={handleExtractPalette}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-accent-fg)] transition-colors hover:underline disabled:opacity-50 whitespace-nowrap"
                  >
                    <Pipette className="h-3 w-3" />
                    <span>
                      {isExtracting
                        ? t('dither.extractingPalette')
                        : t('dither.extractPalette')}
                    </span>
                  </button>
                )}
              </div>
              <select
                id={`${idPrefix}-pal`}
                value={current.paletteId}
                onChange={(e) => updateSingle({paletteId: e.target.value as DitherPaletteId})}
                className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-2 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                {DITHER_PALETTES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {t(`dither.palettes.${p.id}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Palette Strip & Mode-Specific Controls */}
          {resolvedPalette.length > 0 && (
            <div className="flex flex-wrap items-center gap-1" aria-hidden="true">
              {resolvedPalette.map((hex, i) => (
                <span
                  key={`${hex}-${i}`}
                  className="h-3.5 w-5 rounded-xs border border-[var(--ui-swatch-border)]"
                  style={{backgroundColor: hex}}
                  title={hex}
                />
              ))}
            </div>
          )}

          {current.paletteId === 'original-rgb' && (
            <SliderRow
              id={`${idPrefix}-rgb-levels`}
              label={t('dither.rgbLevelsLabel')}
              value={current.rgbLevels}
              defaultValue={DEFAULT_VISUAL_EFFECT.rgbLevels}
              min={2}
              max={64}
              formatValue={(v) => `${Math.round(v)}`}
              onChange={(val) => updateSingle({rgbLevels: Math.round(val)})}
            />
          )}

          {current.paletteId === 'mono-1bit' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5">
                <label
                  htmlFor={`${idPrefix}-ink`}
                  className="text-[11px] font-medium text-[var(--ui-text)]"
                >
                  {t('dither.inkColorLabel')}
                </label>
                <input
                  id={`${idPrefix}-ink`}
                  type="color"
                  value={current.inkColor}
                  onChange={(e) => updateSingle({inkColor: e.target.value.toUpperCase()})}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5">
                <label
                  htmlFor={`${idPrefix}-paper`}
                  className="text-[11px] font-medium text-[var(--ui-text)]"
                >
                  {t('dither.paperColorLabel')}
                </label>
                <input
                  id={`${idPrefix}-paper`}
                  type="color"
                  value={current.paperColor}
                  onChange={(e) => updateSingle({paperColor: e.target.value.toUpperCase()})}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </div>
            </div>
          )}

          {current.paletteId === 'custom' && (
            <div className="space-y-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[var(--ui-text)]">
                  {t('dither.customPaletteLabel')} ({current.customPalette.length}/16)
                </span>
                <div className="flex items-center gap-2">
                  {current.customPalette.length < 16 ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateSingle({
                          customPalette: [...current.customPalette, '#D99B26'],
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ui-text)] hover:border-[var(--ui-accent-border)]"
                    >
                      <Plus className="h-3 w-3 text-[var(--ui-accent-fg)]" />
                      <span>{t('dither.addColor')}</span>
                    </button>
                  ) : (
                    <span className="text-[10px] text-[var(--ui-text-muted)]">
                      {t('dither.maxColorsHint')}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {current.customPalette.map((hex, idx) => (
                  <div
                    key={`${idx}-${hex}`}
                    className="flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1 py-0.5"
                  >
                    <input
                      type="color"
                      value={hex}
                      aria-label={`${t('dither.customPaletteLabel')} #${idx + 1}`}
                      onChange={(e) => {
                        const next = [...current.customPalette];
                        next[idx] = e.target.value.toUpperCase();
                        updateSingle({customPalette: next});
                      }}
                      className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    {current.customPalette.length > 2 && (
                      <button
                        type="button"
                        aria-label={t('dither.removeColorAria', {color: hex})}
                        onClick={() => {
                          const next = current.customPalette.filter((_, i) => i !== idx);
                          updateSingle({customPalette: next});
                        }}
                        className="rounded p-0.5 text-[var(--ui-text-subtle)] hover:text-[var(--ui-danger-text)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pre-Processing & Pixel Signal Controls */}
          <div className="space-y-3 border-t border-[var(--ui-border)] pt-3">
            <h3 className="text-[11px] font-semibold text-[var(--ui-text)]">
              {t('dither.signalHeading')}
            </h3>

            <div className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
              <SliderRow
                id={`${idPrefix}-pixel`}
                label={t('dither.pixelSizeLabel')}
                value={current.pixelSize}
                defaultValue={DEFAULT_VISUAL_EFFECT.pixelSize}
                min={1}
                max={16}
                formatValue={(v) => `${Math.round(v)}×`}
                onChange={(val) => updateSingle({pixelSize: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-strength`}
                label={t('dither.ditherStrengthLabel')}
                value={current.ditherStrength}
                defaultValue={DEFAULT_VISUAL_EFFECT.ditherStrength}
                min={0}
                max={150}
                formatValue={(v) => `${Math.round(v)}%`}
                onChange={(val) => updateSingle({ditherStrength: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-brightness`}
                label={t('dither.brightnessLabel')}
                value={current.brightness}
                defaultValue={DEFAULT_VISUAL_EFFECT.brightness}
                min={-100}
                max={100}
                formatValue={(v) => {
                  const r = Math.round(v);
                  return `${r > 0 ? '+' : ''}${r}`;
                }}
                onChange={(val) => updateSingle({brightness: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-contrast`}
                label={t('dither.contrastLabel')}
                value={current.contrast}
                defaultValue={DEFAULT_VISUAL_EFFECT.contrast}
                min={-100}
                max={100}
                formatValue={(v) => {
                  const r = Math.round(v);
                  return `${r > 0 ? '+' : ''}${r}`;
                }}
                onChange={(val) => updateSingle({contrast: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-gamma`}
                label={t('dither.gammaLabel')}
                value={current.gamma}
                defaultValue={DEFAULT_VISUAL_EFFECT.gamma}
                min={0.3}
                max={2.5}
                step={0.05}
                formatValue={(v) => v.toFixed(2)}
                onChange={(val) => updateSingle({gamma: Number(val.toFixed(2))})}
              />
              <SliderRow
                id={`${idPrefix}-saturation`}
                label={t('dither.saturationLabel')}
                value={current.saturation}
                defaultValue={DEFAULT_VISUAL_EFFECT.saturation}
                min={-100}
                max={100}
                formatValue={(v) => {
                  const r = Math.round(v);
                  return `${r > 0 ? '+' : ''}${r}`;
                }}
                onChange={(val) => updateSingle({saturation: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-bias`}
                label={t('dither.thresholdBiasLabel')}
                value={current.thresholdBias}
                defaultValue={DEFAULT_VISUAL_EFFECT.thresholdBias}
                min={-128}
                max={128}
                formatValue={(v) => {
                  const r = Math.round(v);
                  return `${r > 0 ? '+' : ''}${r}`;
                }}
                onChange={(val) => updateSingle({thresholdBias: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-alpha`}
                label={t('dither.alphaCutoutLabel')}
                value={current.alphaCutout}
                defaultValue={DEFAULT_VISUAL_EFFECT.alphaCutout}
                min={0}
                max={255}
                formatValue={(v) => `${Math.round(v)}`}
                hint={t('dither.alphaCutoutHint')}
                onChange={(val) => updateSingle({alphaCutout: Math.round(val)})}
              />
            </div>

            {selectedAlgMeta?.supportsSerpentine && (
              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-2 text-[11px] text-[var(--ui-text)]">
                <input
                  type="checkbox"
                  checked={current.serpentine}
                  onChange={(e) => updateSingle({serpentine: e.target.checked})}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-[var(--ui-accent)]"
                />
                <span>
                  <span className="font-medium text-[var(--ui-text)]">
                    {t('dither.serpentineLabel')}
                  </span>{' '}
                  <span className="text-[var(--ui-text-muted)]">
                    · {t('dither.serpentineHint')}
                  </span>
                </span>
              </label>
            )}
          </div>

          {/* Optional Retro Overlays */}
          <div className="space-y-3 border-t border-[var(--ui-border)] pt-3">
            <h3 className="text-[11px] font-semibold text-[var(--ui-text)]">
              {t('dither.overlaysHeading')}
            </h3>
            <div className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
              <SliderRow
                id={`${idPrefix}-scanline`}
                label={t('dither.scanlineIntensityLabel')}
                value={current.scanlineIntensity}
                defaultValue={DEFAULT_VISUAL_EFFECT.scanlineIntensity}
                min={0}
                max={100}
                formatValue={(v) => `${Math.round(v)}%`}
                onChange={(val) => updateSingle({scanlineIntensity: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-scanline-gap`}
                label={t('dither.scanlineSpacingLabel')}
                value={current.scanlineSpacing}
                defaultValue={DEFAULT_VISUAL_EFFECT.scanlineSpacing}
                min={2}
                max={8}
                formatValue={(v) => `${Math.round(v)}px`}
                onChange={(val) => updateSingle({scanlineSpacing: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-chroma`}
                label={t('dither.chromaticShiftLabel')}
                value={current.chromaticShift}
                defaultValue={DEFAULT_VISUAL_EFFECT.chromaticShift}
                min={0}
                max={12}
                formatValue={(v) => `${Math.round(v)}px`}
                onChange={(val) => updateSingle({chromaticShift: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-vignette`}
                label={t('dither.vignetteLabel')}
                value={current.vignetteIntensity}
                defaultValue={DEFAULT_VISUAL_EFFECT.vignetteIntensity}
                min={0}
                max={100}
                formatValue={(v) => `${Math.round(v)}%`}
                onChange={(val) => updateSingle({vignetteIntensity: Math.round(val)})}
              />
              <SliderRow
                id={`${idPrefix}-grain`}
                label={t('dither.filmGrainLabel')}
                value={current.filmGrain}
                defaultValue={DEFAULT_VISUAL_EFFECT.filmGrain}
                min={0}
                max={100}
                formatValue={(v) => `${Math.round(v)}%`}
                onChange={(val) => updateSingle({filmGrain: Math.round(val)})}
              />
            </div>
          </div>

          {/* Scoped Batch Application Controls */}
          <div className="space-y-2 border-t border-[var(--ui-border)] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ui-text)]">
                <Layers className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                <span>{t('dither.scopeHeading')}</span>
              </div>
              <span className="text-[11px] text-[var(--ui-text-muted)]">
                {t('dither.scopeSingleHint')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasAsset && (
                <button
                  type="button"
                  onClick={() => handleApplyScope('same-asset')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] whitespace-nowrap"
                >
                  <span>{t('dither.scopeSameAsset')}</span>
                </button>
              )}

              {target.kind === 'character' ? (
                <button
                  type="button"
                  onClick={() => handleApplyScope('all-characters')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)] whitespace-nowrap"
                >
                  <span>{t('dither.scopeAllCharacters')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleApplyScope('all-backgrounds')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)] whitespace-nowrap"
                >
                  <span>{t('dither.scopeAllBackgrounds')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DitherLabPanel(props: DitherLabPanelProps) {
  const {target} = props;
  const targetSceneId = target.kind === 'menu-bg' ? '' : target.sceneId;
  const targetCharId = target.kind === 'character' ? target.characterId : '';
  return (
    <ErrorBoundary
      compact
      scopeLabel="DitherLabPanel"
      resetKeys={[target.kind, targetSceneId, targetCharId]}
    >
      <DitherLabPanelInner {...props} />
    </ErrorBoundary>
  );
}

