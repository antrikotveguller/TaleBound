export interface IconCropParams {
  /** Scale multiplier on top of cover/contain base fit (1.0 .. 3.0). */
  zoom: number;
  /** Horizontal pan offset (-1.0 .. 1.0). */
  offsetX: number;
  /** Vertical pan offset (-1.0 .. 1.0). */
  offsetY: number;
  /** Inner safe-zone padding percentage (0 .. 30) — useful for maskable icons. */
  paddingPct: number;
  /** Fit strategy before zoom: 'cover' crops tightly, 'contain' keeps full image. */
  fit: 'cover' | 'contain';
  /** Background color hex ('#RRGGBB') or 'transparent'. */
  backgroundColor: string;
}

export const DEFAULT_ICON_CROP_PARAMS: IconCropParams = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  paddingPct: 0,
  fit: 'cover',
  backgroundColor: 'transparent',
};

function loadHtmlImage(srcUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Görsel tuvale yüklenemedi.'));
    img.src = srcUrl;
  });
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function drawCroppedIconToCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  params: IconCropParams,
): void {
  const safeW = Math.max(1, Math.round(targetWidth));
  const safeH = Math.max(1, Math.round(targetHeight));
  const natW = Math.max(1, img.naturalWidth || safeW);
  const natH = Math.max(1, img.naturalHeight || safeH);

  ctx.clearRect(0, 0, safeW, safeH);

  const bg = params.backgroundColor.trim();
  if (bg && bg !== 'transparent' && /^#[0-9a-fA-F]{6}$/.test(bg)) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, safeW, safeH);
  }

  const paddingPct = clamp(params.paddingPct, 0, 30);
  const padX = (safeW * paddingPct) / 100;
  const padY = (safeH * paddingPct) / 100;
  const innerW = Math.max(1, safeW - padX * 2);
  const innerH = Math.max(1, safeH - padY * 2);

  const baseScale =
    params.fit === 'contain'
      ? Math.min(innerW / natW, innerH / natH)
      : Math.max(innerW / natW, innerH / natH);
  const zoom = clamp(params.zoom, 1, 3);
  const scale = baseScale * zoom;

  const drawW = natW * scale;
  const drawH = natH * scale;
  const maxShiftX = Math.max(0, Math.abs(drawW - innerW) / 2);
  const maxShiftY = Math.max(0, Math.abs(drawH - innerH) / 2);
  const shiftX = clamp(params.offsetX, -1, 1) * maxShiftX;
  const shiftY = clamp(params.offsetY, -1, 1) * maxShiftY;

  const dx = padX + (innerW - drawW) / 2 - shiftX;
  const dy = padY + (innerH - drawH) / 2 - shiftY;

  ctx.save();
  ctx.beginPath();
  ctx.rect(padX, padY, innerW, innerH);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

export async function renderCroppedIconFile(
  sourceUrl: string,
  targetWidth: number,
  targetHeight: number,
  fileName: string,
  params: IconCropParams,
): Promise<File> {
  const safeW = Math.max(1, Math.min(2048, Math.round(targetWidth)));
  const safeH = Math.max(1, Math.min(2048, Math.round(targetHeight)));
  const img = await loadHtmlImage(sourceUrl);

  const canvas = document.createElement('canvas');
  canvas.width = safeW;
  canvas.height = safeH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tarayıcı 2D tuval bağlamını oluşturamadı.');
  }

  try {
    drawCroppedIconToCanvas(ctx, img, safeW, safeH, params);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png'),
    );
    if (!blob) {
      throw new Error('Görsel PNG olarak dışa aktarılamadı.');
    }
    const safeFileName = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
    return new File([blob], safeFileName, {type: 'image/png'});
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
