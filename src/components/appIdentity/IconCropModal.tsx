import {useEffect, useRef, useState} from 'react';
import {Crop, Loader2, X} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import type {AppIconSlotSpec} from '../../utils/appIdentity';
import {
  DEFAULT_ICON_CROP_PARAMS,
  drawCroppedIconToCanvas,
  type IconCropParams,
  renderCroppedIconFile,
} from '../../utils/appIconCanvas';

interface IconCropModalProps {
  isOpen: boolean;
  sourceUrl: string;
  slotSpec: AppIconSlotSpec;
  defaultBgColor: string;
  onApply: (file: File) => Promise<void>;
  onClose: () => void;
}

export function IconCropModal({
  isOpen,
  sourceUrl,
  slotSpec,
  defaultBgColor,
  onApply,
  onClose,
}: IconCropModalProps) {
  const {t} = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const [imgReady, setImgReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [params, setParams] = useState<IconCropParams>(() => ({
    ...DEFAULT_ICON_CROP_PARAMS,
    paddingPct: slotSpec.purpose === 'maskable' ? 12 : 0,
    backgroundColor: slotSpec.purpose === 'maskable' ? defaultBgColor : 'transparent',
  }));

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setParams({
      ...DEFAULT_ICON_CROP_PARAMS,
      paddingPct: slotSpec.purpose === 'maskable' ? 12 : 0,
      backgroundColor: slotSpec.purpose === 'maskable' ? defaultBgColor : 'transparent',
    });
  }, [isOpen, slotSpec.id, slotSpec.purpose, defaultBgColor]);

  useEffect(() => {
    if (!isOpen || !sourceUrl) return;
    let cancelled = false;
    setImgReady(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      loadedImgRef.current = img;
      setImgReady(true);
    };
    img.onerror = () => {
      if (cancelled) return;
      loadedImgRef.current = null;
      setErrorMsg(t('appIdentity.errorGeneric'));
    };
    img.src = sourceUrl;
    return () => {
      cancelled = true;
    };
  }, [isOpen, sourceUrl, t]);

  const previewMax = 240;
  const aspect = slotSpec.targetWidth / Math.max(1, slotSpec.targetHeight);
  const previewW = aspect >= 1 ? previewMax : Math.max(120, Math.round(previewMax * aspect));
  const previewH = aspect >= 1 ? Math.max(120, Math.round(previewMax / aspect)) : previewMax;

  useEffect(() => {
    if (!isOpen || !imgReady || !loadedImgRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    drawCroppedIconToCanvas(ctx, loadedImgRef.current, previewW, previewH, params);
  }, [isOpen, imgReady, params, previewW, previewH]);

  if (!isOpen) return null;

  const isTransparent = params.backgroundColor === 'transparent';

  const handleConfirm = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const file = await renderCroppedIconFile(
        sourceUrl,
        slotSpec.targetWidth,
        slotSpec.targetHeight,
        `${slotSpec.fileNameBase}.png`,
        params,
      );
      await onApply(file);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('appIdentity.errorGeneric'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="icon-crop-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--ui-border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-[var(--ui-accent-fg)]" />
            <h3 id="icon-crop-modal-title" className="font-display text-sm font-bold text-[var(--ui-text)]">
              {t('appIdentity.cropModalTitle', {
                size: `${slotSpec.targetWidth}×${slotSpec.targetHeight}`,
              })}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('appIdentity.cropCancelBtn')}
            className="rounded-lg p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-2)] hover:text-[var(--ui-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 sm:grid-cols-[260px_minmax(0,1fr)]">
          {/* Canvas Preview */}
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
            <div
              className="relative overflow-hidden rounded-lg border border-[var(--ui-border-strong)]"
              style={{
                width: previewW,
                height: previewH,
                backgroundImage:
                  'linear-gradient(45deg, rgba(148,163,184,0.18) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.18) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.18) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.18) 75%)',
                backgroundSize: '16px 16px',
                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              }}
            >
              <canvas
                ref={canvasRef}
                width={previewW}
                height={previewH}
                className="block h-full w-full"
              />
              {slotSpec.purpose === 'maskable' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-white/95 ring-1 ring-black/65"
                />
              )}
            </div>
            {slotSpec.purpose === 'maskable' && (
              <p className="text-center text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
                {t('appIdentity.cropSafeZoneHint')}
              </p>
            )}
          </div>

          {/* Controls */}
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setParams((p) => ({...p, fit: 'cover'}))}
                className={`rounded-lg border px-3 py-2 font-medium transition-colors ${
                  params.fit === 'cover'
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)]'
                }`}
              >
                {t('appIdentity.cropFitCover')}
              </button>
              <button
                type="button"
                onClick={() => setParams((p) => ({...p, fit: 'contain'}))}
                className={`rounded-lg border px-3 py-2 font-medium transition-colors ${
                  params.fit === 'contain'
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text)]'
                }`}
              >
                {t('appIdentity.cropFitContain')}
              </button>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[var(--ui-text)]">
                <span>{t('appIdentity.cropZoom')}</span>
                <span className="font-studio-mono tabular-nums">{params.zoom.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={params.zoom}
                onChange={(e) => setParams((p) => ({...p, zoom: Number(e.target.value)}))}
                className="w-full accent-[var(--ui-accent)]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[var(--ui-text)]">
                <span>{t('appIdentity.cropOffsetX')}</span>
                <span className="font-studio-mono tabular-nums">{Math.round(params.offsetX * 100)}%</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={params.offsetX}
                onChange={(e) => setParams((p) => ({...p, offsetX: Number(e.target.value)}))}
                className="w-full accent-[var(--ui-accent)]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[var(--ui-text)]">
                <span>{t('appIdentity.cropOffsetY')}</span>
                <span className="font-studio-mono tabular-nums">{Math.round(params.offsetY * 100)}%</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={params.offsetY}
                onChange={(e) => setParams((p) => ({...p, offsetY: Number(e.target.value)}))}
                className="w-full accent-[var(--ui-accent)]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[var(--ui-text)]">
                <span>{t('appIdentity.cropPadding')}</span>
                <span className="font-studio-mono tabular-nums">{params.paddingPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={25}
                step={1}
                value={params.paddingPct}
                onChange={(e) => setParams((p) => ({...p, paddingPct: Number(e.target.value)}))}
                className="w-full accent-[var(--ui-accent)]"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[var(--ui-text)]">{t('appIdentity.cropBgColor')}</span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ui-text-muted)]">
                  <input
                    type="checkbox"
                    checked={isTransparent}
                    onChange={(e) =>
                      setParams((p) => ({
                        ...p,
                        backgroundColor: e.target.checked ? 'transparent' : defaultBgColor,
                      }))
                    }
                    className="h-3.5 w-3.5 accent-[var(--ui-accent)]"
                  />
                  <span>{t('appIdentity.cropTransparent')}</span>
                </label>
              </div>
              {!isTransparent && (
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(params.backgroundColor) ? params.backgroundColor : defaultBgColor}
                  onChange={(e) => setParams((p) => ({...p, backgroundColor: e.target.value}))}
                  className="h-8 w-full cursor-pointer rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-1"
                />
              )}
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-[var(--ui-danger-border)] bg-[var(--ui-danger-soft)] px-3 py-2 text-[11px] text-[var(--ui-danger-text)]">
                {errorMsg}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--ui-border)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-2 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-surface-hover)]"
          >
            {t('appIdentity.cropCancelBtn')}
          </button>
          <button
            type="button"
            disabled={!imgReady || isSaving}
            onClick={() => void handleConfirm()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
          >
            {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{t('appIdentity.cropApplyBtn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
