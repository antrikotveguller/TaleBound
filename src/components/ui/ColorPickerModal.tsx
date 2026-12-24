import {useEffect, useId, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Check, Copy, RotateCcw, X} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import {
  clampByte,
  clampNumber,
  CURATED_COLOR_PALETTES,
  getContrastRatio,
  getReadableTextColor,
  hexToHsl,
  hexToHsv,
  hexToRgb,
  hslToHex,
  hsvToHex,
  normalizeHex,
  rgbToHex,
  safeHex,
  type ColorPalettePreset,
  type HsvColor,
} from '../../utils/colorMath';

type ColorFormatTab = 'hex' | 'rgb' | 'hsl';

export interface ColorPickerModalProps {
  isOpen: boolean;
  label: string;
  initialColor: string;
  fallbackColor?: string;
  onApply: (hex: string) => void;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ColorPickerModal({
  isOpen,
  label,
  initialColor,
  fallbackColor = '#181B20',
  onApply,
  onClose,
}: ColorPickerModalProps) {
  const {t} = useI18n();
  const titleId = useId();
  const descId = useId();
  const hexInputId = useId();

  const dialogRef = useRef<HTMLDivElement>(null);
  const svAreaRef = useRef<HTMLDivElement>(null);
  const hexInputRef = useRef<HTMLInputElement>(null);
  const isDraggingSvRef = useRef(false);
  const lastAppliedOriginalRef = useRef(safeHex(initialColor, fallbackColor));

  const [currentHex, setCurrentHex] = useState<string>(() => safeHex(initialColor, fallbackColor));
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(safeHex(initialColor, fallbackColor)));
  const [hexDraft, setHexDraft] = useState<string>(() => safeHex(initialColor, fallbackColor));
  const [hexError, setHexError] = useState(false);
  const [formatTab, setFormatTab] = useState<ColorFormatTab>('hex');
  const [activePaletteId, setActivePaletteId] =
    useState<ColorPalettePreset['id']>('vnDark');
  const [copied, setCopied] = useState(false);

  // Sync draft state cleanly whenever opened with a new color
  useEffect(() => {
    if (!isOpen) return;
    const startHex = safeHex(initialColor, fallbackColor);
    lastAppliedOriginalRef.current = startHex;
    setCurrentHex(startHex);
    setHsv(hexToHsv(startHex));
    setHexDraft(startHex);
    setHexError(false);
    setCopied(false);
  }, [isOpen, initialColor, fallbackColor]);

  // Body scroll lock & Escape / Focus trap handling
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    // Focus dialog container cleanly without forcing mobile keyboard popup immediately
    const focusTimer = window.setTimeout(() => {
      dialogRef.current?.focus({preventScroll: true});
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown, true);
      document.body.style.overflow = prevOverflow;
      prevFocused?.focus?.({preventScroll: true});
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const originalHex = lastAppliedOriginalRef.current;
  const currentRgb = hexToRgb(currentHex);
  const currentHsl = hexToHsl(currentHex);
  const huePreviewHex = hsvToHex({h: hsv.h, s: 100, v: 100});
  const activePalette =
    CURATED_COLOR_PALETTES.find((p) => p.id === activePaletteId) ?? CURATED_COLOR_PALETTES[0];
  const readableOnNew = getReadableTextColor(currentHex);
  const contrastAgainstDark = getContrastRatio(currentHex, '#111317').toFixed(1);

  const commitHsv = (nextHsv: HsvColor) => {
    const normalizedHsv: HsvColor = {
      h: Math.round(((nextHsv.h % 360) + 360) % 360),
      s: Math.round(clampNumber(nextHsv.s, 0, 100)),
      v: Math.round(clampNumber(nextHsv.v, 0, 100)),
    };
    const nextHex = hsvToHex(normalizedHsv);
    setHsv(normalizedHsv);
    setCurrentHex(nextHex);
    setHexDraft(nextHex);
    setHexError(false);
  };

  const commitHex = (hex: string, preserveHue?: number) => {
    const normalized = normalizeHex(hex);
    if (!normalized) return;
    const nextHsv = hexToHsv(normalized);
    if (nextHsv.s === 0 && preserveHue !== undefined) {
      nextHsv.h = preserveHue;
    }
    setCurrentHex(normalized);
    setHsv(nextHsv);
    setHexDraft(normalized);
    setHexError(false);
  };

  const updateSvFromClientPoint = (clientX: number, clientY: number) => {
    const rect = svAreaRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = clampNumber((clientX - rect.left) / rect.width, 0, 1);
    const y = clampNumber((clientY - rect.top) / rect.height, 0, 1);
    commitHsv({
      h: hsv.h,
      s: Math.round(x * 100),
      v: Math.round((1 - y) * 100),
    });
  };

  const handleSvPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    isDraggingSvRef.current = true;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // ignore synthetic events
    }
    updateSvFromClientPoint(e.clientX, e.clientY);
  };

  const handleSvPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSvRef.current) return;
    updateSvFromClientPoint(e.clientX, e.clientY);
  };

  const handleSvPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingSvRef.current = false;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore synthetic events
    }
  };

  const handleSvKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitHsv({...hsv, s: hsv.s + step});
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitHsv({...hsv, s: hsv.s - step});
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      commitHsv({...hsv, v: hsv.v + step});
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      commitHsv({...hsv, v: hsv.v - step});
    }
  };

  const handleHexInputChange = (raw: string) => {
    const sanitized = raw.trim().toUpperCase().replace(/[^#0-9A-F]/g, '');
    const withHash = sanitized.startsWith('#') ? sanitized.slice(0, 7) : `#${sanitized.slice(0, 6)}`;
    setHexDraft(withHash);
    const normalized = normalizeHex(withHash);
    if (normalized) {
      const nextHsv = hexToHsv(normalized);
      if (nextHsv.s === 0) nextHsv.h = hsv.h;
      setCurrentHex(normalized);
      setHsv(nextHsv);
      setHexError(false);
    } else {
      setHexError(withHash.length > 1);
    }
  };

  const handleRgbChange = (channel: 'r' | 'g' | 'b', raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    const nextRgb = {
      ...currentRgb,
      [channel]: clampByte(parsed),
    };
    commitHex(rgbToHex(nextRgb));
  };

  const handleHslChange = (channel: 'h' | 's' | 'l', raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    const nextHsl = {
      ...currentHsl,
      [channel]:
        channel === 'h' ? clampNumber(parsed, 0, 360) : clampNumber(parsed, 0, 100),
    };
    commitHex(hslToHex(nextHsl));
  };

  const handleCopyHex = async () => {
    try {
      await navigator.clipboard?.writeText(currentHex);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      hexInputRef.current?.select();
    }
  };

  const handleApply = () => {
    const normalized = normalizeHex(hexDraft) ?? currentHex;
    onApply(normalized);
    onClose();
  };

  const handleRevert = () => {
    commitHex(originalHex);
  };

  const modalContent = (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[120] flex h-[100dvh] w-full items-stretch justify-center bg-[var(--ui-scrim)] p-0 backdrop-blur-[2px] sm:items-center sm:p-4 md:p-6"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        data-testid="color-picker-modal"
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        className="flex h-[100dvh] w-full min-w-0 max-w-full flex-col overflow-hidden bg-[var(--ui-surface)] text-[var(--ui-text)] outline-none sm:h-auto sm:max-h-[90dvh] sm:max-w-[680px] sm:rounded-2xl sm:border sm:border-[var(--ui-border-strong)] lg:max-w-[760px]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-display truncate text-sm font-bold text-[var(--ui-text)] sm:text-base"
            >
              {label || t('colorPicker.title')}
            </h2>
            <p id={descId} className="mt-0.5 truncate text-[11px] text-[var(--ui-text-muted)]">
              {t('colorPicker.title')} · {currentHex}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('colorPicker.cancel')}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)] sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] sm:gap-6">
            {/* LEFT COLUMN: 2D Color Area + Sliders + Comparison */}
            <div className="min-w-0 space-y-4">
              {/* Interactive Saturation / Value Area */}
              <div
                ref={svAreaRef}
                role="slider"
                tabIndex={0}
                aria-label={t('colorPicker.saturationValueAria')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={hsv.s}
                aria-valuetext={`S ${hsv.s}%, V ${hsv.v}%`}
                data-testid="color-picker-sv-area"
                onPointerDown={handleSvPointerDown}
                onPointerMove={handleSvPointerMove}
                onPointerUp={handleSvPointerUp}
                onPointerCancel={handleSvPointerUp}
                onKeyDown={handleSvKeyDown}
                style={{
                  backgroundColor: huePreviewHex,
                  backgroundImage:
                    'linear-gradient(to top, #000000, rgba(0,0,0,0)), linear-gradient(to right, #FFFFFF, rgba(255,255,255,0))',
                }}
                className="relative h-44 w-full cursor-crosshair touch-none select-none overflow-hidden rounded-xl border border-[var(--ui-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] sm:h-52 lg:h-56"
              >
                <span
                  aria-hidden="true"
                  style={{
                    left: `${hsv.s}%`,
                    top: `${100 - hsv.v}%`,
                    backgroundColor: currentHex,
                  }}
                  className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,0.65),0_2px_6px_rgba(0,0,0,0.5)]"
                />
              </div>

              {/* Sliders: Hue, Saturation, Lightness */}
              <div className="space-y-3">
                {/* Hue */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label
                      htmlFor={`${titleId}-hue`}
                      className="font-medium text-[var(--ui-text)]"
                    >
                      {t('colorPicker.hueLabel')}
                    </label>
                    <span className="font-studio-mono text-[var(--ui-text-muted)] tabular-nums">
                      {hsv.h}°
                    </span>
                  </div>
                  <div className="relative flex h-7 items-center">
                    <div
                      aria-hidden="true"
                      style={{
                        background:
                          'linear-gradient(to right, #FF0000, #FFFF00, #00FF00, #00FFFF, #0000FF, #FF00FF, #FF0000)',
                      }}
                      className="h-3.5 w-full rounded-full border border-[var(--ui-border-strong)]"
                    />
                    <input
                      id={`${titleId}-hue`}
                      type="range"
                      min={0}
                      max={360}
                      step={1}
                      value={hsv.h}
                      onChange={(e) => commitHsv({...hsv, h: Number(e.target.value)})}
                      className="absolute inset-0 h-full w-full cursor-pointer touch-none appearance-none bg-transparent [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[var(--ui-surface)] [&::-moz-range-thumb]:shadow-[0_0_0_1px_rgba(0,0,0,0.55)] [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[var(--ui-surface)] [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgba(0,0,0,0.55)]"
                    />
                  </div>
                </div>

                {/* Saturation (HSL) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label
                      htmlFor={`${titleId}-sat`}
                      className="font-medium text-[var(--ui-text)]"
                    >
                      {t('colorPicker.saturationLabel')}
                    </label>
                    <span className="font-studio-mono text-[var(--ui-text-muted)] tabular-nums">
                      {currentHsl.s}%
                    </span>
                  </div>
                  <div className="relative flex h-7 items-center">
                    <div
                      aria-hidden="true"
                      style={{
                        background: `linear-gradient(to right, ${hslToHex({h: currentHsl.h, s: 0, l: currentHsl.l})}, ${hslToHex({h: currentHsl.h, s: 100, l: currentHsl.l})})`,
                      }}
                      className="h-3.5 w-full rounded-full border border-[var(--ui-border-strong)]"
                    />
                    <input
                      id={`${titleId}-sat`}
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={currentHsl.s}
                      onChange={(e) =>
                        commitHex(
                          hslToHex({
                            h: currentHsl.h,
                            s: Number(e.target.value),
                            l: currentHsl.l,
                          }),
                          currentHsl.h,
                        )
                      }
                      className="absolute inset-0 h-full w-full cursor-pointer touch-none appearance-none bg-transparent [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[var(--ui-surface)] [&::-moz-range-thumb]:shadow-[0_0_0_1px_rgba(0,0,0,0.55)] [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[var(--ui-surface)] [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgba(0,0,0,0.55)]"
                    />
                  </div>
                </div>

                {/* Lightness (HSL) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label
                      htmlFor={`${titleId}-light`}
                      className="font-medium text-[var(--ui-text)]"
                    >
                      {t('colorPicker.lightnessLabel')}
                    </label>
                    <span className="font-studio-mono text-[var(--ui-text-muted)] tabular-nums">
                      {currentHsl.l}%
                    </span>
                  </div>
                  <div className="relative flex h-7 items-center">
                    <div
                      aria-hidden="true"
                      style={{
                        background: `linear-gradient(to right, #000000, ${hslToHex({h: currentHsl.h, s: currentHsl.s, l: 50})}, #FFFFFF)`,
                      }}
                      className="h-3.5 w-full rounded-full border border-[var(--ui-border-strong)]"
                    />
                    <input
                      id={`${titleId}-light`}
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={currentHsl.l}
                      onChange={(e) =>
                        commitHex(
                          hslToHex({
                            h: currentHsl.h,
                            s: currentHsl.s,
                            l: Number(e.target.value),
                          }),
                          currentHsl.h,
                        )
                      }
                      className="absolute inset-0 h-full w-full cursor-pointer touch-none appearance-none bg-transparent [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[var(--ui-surface)] [&::-moz-range-thumb]:shadow-[0_0_0_1px_rgba(0,0,0,0.55)] [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[var(--ui-surface)] [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgba(0,0,0,0.55)]"
                    />
                  </div>
                </div>
              </div>

              {/* Previous vs New Comparison */}
              <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-[var(--ui-border-strong)]">
                <button
                  type="button"
                  onClick={handleRevert}
                  title={t('colorPicker.revertHint')}
                  data-testid="color-picker-previous"
                  style={{
                    backgroundColor: originalHex,
                    color: getReadableTextColor(originalHex),
                  }}
                  className="flex min-h-[54px] flex-col items-start justify-center gap-0.5 px-3 py-2 text-left transition-opacity hover:opacity-90"
                >
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide opacity-85">
                    <RotateCcw className="h-3 w-3 shrink-0" />
                    <span>{t('colorPicker.previousColor')}</span>
                  </span>
                  <span className="font-studio-mono text-xs font-bold tabular-nums">
                    {originalHex}
                  </span>
                </button>
                <div
                  data-testid="color-picker-new"
                  style={{
                    backgroundColor: currentHex,
                    color: readableOnNew,
                  }}
                  className="flex min-h-[54px] flex-col items-start justify-center gap-0.5 border-l border-black/15 px-3 py-2"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wide opacity-85">
                    {t('colorPicker.newColor')}
                  </span>
                  <span className="font-studio-mono text-xs font-bold tabular-nums">
                    {currentHex}
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: HEX/RGB/HSL Inputs + Curated Palettes */}
            <div className="min-w-0 space-y-4">
              {/* Format Tabs & Editors */}
              <div className="space-y-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div
                    role="tablist"
                    className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-0.5"
                  >
                    {(['hex', 'rgb', 'hsl'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={formatTab === tab}
                        onClick={() => setFormatTab(tab)}
                        className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold uppercase transition-colors ${
                          formatTab === tab
                            ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                            : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                  <span className="font-studio-mono text-[10px] text-[var(--ui-text-muted)] tabular-nums">
                    {t('colorPicker.contrastLabel')} {contrastAgainstDark}:1
                  </span>
                </div>

                {formatTab === 'hex' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor={hexInputId}
                      className="sr-only"
                    >
                      HEX
                    </label>
                    <div
                      className={`flex items-center gap-2 rounded-lg border bg-[var(--ui-surface)] px-3 py-2 focus-within:border-[var(--ui-accent)] ${
                        hexError ? 'border-[var(--ui-danger)]' : 'border-[var(--ui-border-strong)]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        style={{backgroundColor: currentHex}}
                        className="h-6 w-6 shrink-0 rounded-md border border-[var(--ui-swatch-border)]"
                      />
                      <input
                        ref={hexInputRef}
                        id={hexInputId}
                        type="text"
                        inputMode="text"
                        autoCapitalize="characters"
                        autoCorrect="off"
                        spellCheck={false}
                        maxLength={7}
                        value={hexDraft}
                        onChange={(e) => handleHexInputChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !hexError) {
                            e.preventDefault();
                            handleApply();
                          }
                        }}
                        className="font-studio-mono min-w-0 flex-1 bg-transparent text-sm font-semibold text-[var(--ui-text)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCopyHex()}
                        aria-label={t('colorPicker.copyHexAria')}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-[var(--ui-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    {hexError ? (
                      <p className="text-[11px] text-[var(--ui-danger-text)]">
                        {t('colorPicker.invalidHex')}
                      </p>
                    ) : copied ? (
                      <p className="text-[11px] text-[var(--ui-success-text)]">
                        {t('colorPicker.copiedHex')}
                      </p>
                    ) : (
                      <p className="font-studio-mono text-[10px] text-[var(--ui-text-muted)] tabular-nums">
                        RGB({currentRgb.r}, {currentRgb.g}, {currentRgb.b}) · HSL({currentHsl.h}°,{' '}
                        {currentHsl.s}%, {currentHsl.l}%)
                      </p>
                    )}
                  </div>
                )}

                {formatTab === 'rgb' && (
                  <div className="grid grid-cols-3 gap-2">
                    {(['r', 'g', 'b'] as const).map((channel) => (
                      <label key={channel} className="flex flex-col gap-1">
                        <span className="text-[10px] font-semibold uppercase text-[var(--ui-text-muted)]">
                          {channel}
                        </span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={255}
                          value={currentRgb[channel]}
                          onChange={(e) => handleRgbChange(channel, e.target.value)}
                          className="font-studio-mono min-h-[40px] w-full min-w-0 rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-sm text-[var(--ui-text)] tabular-nums focus:border-[var(--ui-accent)] focus:outline-none"
                        />
                      </label>
                    ))}
                  </div>
                )}

                {formatTab === 'hsl' && (
                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] font-semibold uppercase text-[var(--ui-text-muted)]">
                        H (°)
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={360}
                        value={currentHsl.h}
                        onChange={(e) => handleHslChange('h', e.target.value)}
                        className="font-studio-mono min-h-[40px] w-full min-w-0 rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-sm text-[var(--ui-text)] tabular-nums focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] font-semibold uppercase text-[var(--ui-text-muted)]">
                        S (%)
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={100}
                        value={currentHsl.s}
                        onChange={(e) => handleHslChange('s', e.target.value)}
                        className="font-studio-mono min-h-[40px] w-full min-w-0 rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-sm text-[var(--ui-text)] tabular-nums focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] font-semibold uppercase text-[var(--ui-text-muted)]">
                        L (%)
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={100}
                        value={currentHsl.l}
                        onChange={(e) => handleHslChange('l', e.target.value)}
                        className="font-studio-mono min-h-[40px] w-full min-w-0 rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-sm text-[var(--ui-text)] tabular-nums focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Curated Preset Palettes */}
              <div className="space-y-2.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3.5">
                <div className="text-[11px] font-semibold text-[var(--ui-text)]">
                  {t('colorPicker.presetsTitle')}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {CURATED_COLOR_PALETTES.map((palette) => {
                    const selected = palette.id === activePaletteId;
                    return (
                      <button
                        key={palette.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setActivePaletteId(palette.id)}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          selected
                            ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-text)]'
                            : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]'
                        }`}
                      >
                        {t(`colorPicker.paletteNames.${palette.id}`)}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-4 gap-2 pt-0.5 sm:grid-cols-4">
                  {activePalette.colors.map((swatch) => {
                    const isMatch = currentHex === swatch;
                    return (
                      <button
                        key={swatch}
                        type="button"
                        aria-label={swatch}
                        aria-pressed={isMatch}
                        title={swatch}
                        onClick={() => commitHex(swatch)}
                        style={{backgroundColor: swatch}}
                        className={`relative flex h-10 w-full items-center justify-center rounded-lg border transition-transform active:scale-95 ${
                          isMatch
                            ? 'border-[var(--ui-accent)] ring-2 ring-[var(--ui-accent)] ring-offset-2 ring-offset-[var(--ui-surface-2)]'
                            : 'border-[var(--ui-swatch-border)] hover:scale-[1.04]'
                        }`}
                      >
                        {isMatch && (
                          <Check
                            className="h-4 w-4 drop-shadow"
                            style={{color: getReadableTextColor(swatch)}}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:justify-end sm:px-5 sm:py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-4 py-2 text-xs font-semibold text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] sm:min-h-[38px] sm:flex-none sm:px-5"
          >
            {t('colorPicker.cancel')}
          </button>
          <button
            type="button"
            disabled={hexError}
            onClick={handleApply}
            data-testid="color-picker-apply"
            className="min-h-[44px] flex-1 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] disabled:opacity-50 sm:min-h-[38px] sm:flex-none sm:px-6"
          >
            {t('colorPicker.apply')}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
