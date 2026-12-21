import {GenreId, VisualEffectConfig} from '../types/project';

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : (v + 0.5) | 0;
}

function parseHexRgb(hex: string): [number, number, number] {
  let s = String(hex || '#000000').replace('#', '');
  if (s.length === 3) {
    s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
  }
  const num = parseInt(s.slice(0, 6), 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function buildBayer(size: number): Float32Array {
  let m = [0, 2, 3, 1];
  let dim = 2;
  while (dim < size) {
    const nextDim = dim * 2;
    const next = new Array<number>(nextDim * nextDim);
    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        const v = m[y * dim + x] * 4;
        next[y * nextDim + x] = v;
        next[y * nextDim + (x + dim)] = v + 2;
        next[(y + dim) * nextDim + x] = v + 3;
        next[(y + dim) * nextDim + (x + dim)] = v + 1;
      }
    }
    m = next;
    dim = nextDim;
  }
  const total = size * size;
  const out = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    out[i] = (m[i] + 0.5) / total - 0.5;
  }
  return out;
}

let BAYER2: Float32Array | null = null;
let BAYER4: Float32Array | null = null;
let BAYER8: Float32Array | null = null;
let BAYER16: Float32Array | null = null;
let CLUSTER8: Float32Array | null = null;
let BLUENOISE64: Float32Array | null = null;

function getOrderedMatrix(alg: string): {size: number; data: Float32Array} | null {
  if (alg === 'bayer2x2') {
    if (!BAYER2) BAYER2 = buildBayer(2);
    return {size: 2, data: BAYER2};
  }
  if (alg === 'bayer4x4') {
    if (!BAYER4) BAYER4 = buildBayer(4);
    return {size: 4, data: BAYER4};
  }
  if (alg === 'bayer8x8') {
    if (!BAYER8) BAYER8 = buildBayer(8);
    return {size: 8, data: BAYER8};
  }
  if (alg === 'bayer16x16') {
    if (!BAYER16) BAYER16 = buildBayer(16);
    return {size: 16, data: BAYER16};
  }
  if (alg === 'clustered-dot') {
    if (!CLUSTER8) {
      const raw = [
        24, 10, 12, 26, 35, 47, 49, 37,
        8, 0, 2, 14, 45, 59, 61, 51,
        22, 6, 4, 16, 43, 57, 63, 53,
        30, 20, 18, 28, 33, 41, 55, 39,
        34, 46, 48, 36, 25, 11, 13, 27,
        44, 58, 60, 50, 9, 1, 3, 15,
        42, 56, 62, 52, 23, 7, 5, 17,
        32, 40, 54, 38, 31, 21, 19, 29,
      ];
      CLUSTER8 = new Float32Array(64);
      for (let i = 0; i < 64; i++) {
        CLUSTER8[i] = (raw[i] + 0.5) / 64 - 0.5;
      }
    }
    return {size: 8, data: CLUSTER8};
  }
  if (alg === 'blue-noise') {
    if (!BLUENOISE64) {
      BLUENOISE64 = new Float32Array(4096);
      for (let y = 0; y < 64; y++) {
        for (let x = 0; x < 64; x++) {
          let v1 = 0.06711056 * x + 0.00583715 * y;
          v1 = v1 - Math.floor(v1);
          let v2 = 52.9829189 * v1;
          v2 = v2 - Math.floor(v2);
          let n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          n = n - Math.floor(n);
          BLUENOISE64[y * 64 + x] = v2 * 0.72 + n * 0.28 - 0.5;
        }
      }
    }
    return {size: 64, data: BLUENOISE64};
  }
  return null;
}

function getDiffusionKernel(alg: string): {div: number; taps: [number, number, number][]} | null {
  if (alg === 'floyd-steinberg') {
    return {
      div: 16,
      taps: [
        [1, 0, 7],
        [-1, 1, 3],
        [0, 1, 5],
        [1, 1, 1],
      ],
    };
  }
  if (alg === 'atkinson') {
    return {
      div: 8,
      taps: [
        [1, 0, 1],
        [2, 0, 1],
        [-1, 1, 1],
        [0, 1, 1],
        [1, 1, 1],
        [0, 2, 1],
      ],
    };
  }
  if (alg === 'jarvis-judice-ninke') {
    return {
      div: 48,
      taps: [
        [1, 0, 7],
        [2, 0, 5],
        [-2, 1, 3],
        [-1, 1, 5],
        [0, 1, 7],
        [1, 1, 5],
        [2, 1, 3],
        [-2, 2, 1],
        [-1, 2, 3],
        [0, 2, 5],
        [1, 2, 3],
        [2, 2, 1],
      ],
    };
  }
  if (alg === 'stucki') {
    return {
      div: 42,
      taps: [
        [1, 0, 8],
        [2, 0, 4],
        [-2, 1, 2],
        [-1, 1, 4],
        [0, 1, 8],
        [1, 1, 4],
        [2, 1, 2],
        [-2, 2, 1],
        [-1, 2, 2],
        [0, 2, 4],
        [1, 2, 2],
        [2, 2, 1],
      ],
    };
  }
  if (alg === 'sierra') {
    return {
      div: 32,
      taps: [
        [1, 0, 5],
        [2, 0, 3],
        [-2, 1, 2],
        [-1, 1, 4],
        [0, 1, 5],
        [1, 1, 4],
        [2, 1, 2],
        [-1, 2, 2],
        [0, 2, 3],
        [1, 2, 2],
      ],
    };
  }
  if (alg === 'sierra-lite') {
    return {
      div: 4,
      taps: [
        [1, 0, 2],
        [-1, 1, 1],
        [0, 1, 1],
      ],
    };
  }
  return null;
}

function hashNoise(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295 - 0.5;
}

function findNearestColor(
  r: number,
  g: number,
  b: number,
  palRgbs: [number, number, number][] | null,
  rgbLevels: number,
): [number, number, number] {
  if (!palRgbs || palRgbs.length === 0) {
    if (rgbLevels >= 64) {
      return [clampByte(r), clampByte(g), clampByte(b)];
    }
    const step = 255 / Math.max(1, rgbLevels - 1);
    return [
      clampByte(Math.round(clampByte(r) / step) * step),
      clampByte(Math.round(clampByte(g) / step) * step),
      clampByte(Math.round(clampByte(b) / step) * step),
    ];
  }
  let bestIdx = 0;
  let bestDist = 1e15;
  const cr = r < 0 ? 0 : r > 255 ? 255 : r;
  const cg = g < 0 ? 0 : g > 255 ? 255 : g;
  const cb = b < 0 ? 0 : b > 255 ? 255 : b;
  for (let i = 0; i < palRgbs.length; i++) {
    const p = palRgbs[i];
    const dr = cr - p[0];
    const dg = cg - p[1];
    const db = cb - p[2];
    const dist = dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114;
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return palRgbs[bestIdx];
}

export function processDitherPixelsMainThread(
  srcRgba: Uint8ClampedArray,
  width: number,
  height: number,
  effect: VisualEffectConfig,
  paletteHexList: string[],
): Uint8ClampedArray {
  const totalPixels = width * height;
  const out = new Uint8ClampedArray(srcRgba.length);
  const work = new Float32Array(totalPixels * 3);
  const alphaBuf = new Uint8ClampedArray(totalPixels);

  const alg = effect.algorithm || 'none';
  const paletteId = effect.paletteId || 'original-rgb';
  const rgbLevels = typeof effect.rgbLevels === 'number' ? effect.rgbLevels : 64;
  const strength = typeof effect.ditherStrength === 'number' ? effect.ditherStrength / 100 : 1;
  const serpentine = effect.serpentine !== false;
  const brightness = typeof effect.brightness === 'number' ? effect.brightness : 0;
  const contrast = typeof effect.contrast === 'number' ? effect.contrast : 0;
  const gamma = typeof effect.gamma === 'number' ? effect.gamma : 1;
  const saturation = typeof effect.saturation === 'number' ? effect.saturation : 0;
  const bias = typeof effect.thresholdBias === 'number' ? effect.thresholdBias : 0;
  const alphaCutout = typeof effect.alphaCutout === 'number' ? effect.alphaCutout : 0;

  const contrastFactor =
    contrast === 0
      ? 1
      : (259 * (contrast * 2.55 + 255)) / (255 * (259 - contrast * 2.55));
  const invGamma = gamma > 0.05 && Math.abs(gamma - 1) > 0.005 ? 1 / gamma : 1;
  const satFactor = 1 + saturation / 100;
  const brightOffset = brightness * 2.55;

  for (let i = 0; i < totalPixels; i++) {
    const p4 = i * 4;
    let a = srcRgba[p4 + 3];
    if (alphaCutout > 0) {
      a = a >= alphaCutout ? 255 : 0;
    }
    alphaBuf[i] = a;
    if (a === 0) {
      work[i * 3] = 0;
      work[i * 3 + 1] = 0;
      work[i * 3 + 2] = 0;
      continue;
    }

    let r = srcRgba[p4];
    let g = srcRgba[p4 + 1];
    let b = srcRgba[p4 + 2];

    if (invGamma !== 1) {
      r = 255 * Math.pow(r / 255, invGamma);
      g = 255 * Math.pow(g / 255, invGamma);
      b = 255 * Math.pow(b / 255, invGamma);
    }
    if (brightOffset !== 0) {
      r += brightOffset;
      g += brightOffset;
      b += brightOffset;
    }
    if (contrastFactor !== 1) {
      r = contrastFactor * (r - 128) + 128;
      g = contrastFactor * (g - 128) + 128;
      b = contrastFactor * (b - 128) + 128;
    }
    if (satFactor !== 1) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * satFactor;
      g = lum + (g - lum) * satFactor;
      b = lum + (b - lum) * satFactor;
    }
    if (bias !== 0) {
      r += bias;
      g += bias;
      b += bias;
    }

    work[i * 3] = r < 0 ? 0 : r > 255 ? 255 : r;
    work[i * 3 + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    work[i * 3 + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  let palRgbs: [number, number, number][] | null = null;
  if (paletteId !== 'original-rgb' && paletteHexList.length > 0) {
    palRgbs = paletteHexList.map(parseHexRgb);
  }

  const quantSpread = palRgbs
    ? Math.max(28, 255 / Math.max(1, Math.sqrt(palRgbs.length)))
    : rgbLevels < 64
      ? 255 / Math.max(1, rgbLevels - 1)
      : 32;

  const ordered = getOrderedMatrix(alg);
  const diffusion = getDiffusionKernel(alg);

  if (diffusion) {
    const diffusionDiv: number = diffusion.div;
    const diffusionTaps: [number, number, number][] = diffusion.taps;
    for (let y = 0; y < height; y++) {
      const reverse = serpentine && (y & 1) === 1;
      const xStart = reverse ? width - 1 : 0;
      const xEnd = reverse ? -1 : width;
      const xStep = reverse ? -1 : 1;

      for (let x = xStart; x !== xEnd; x += xStep) {
        const idx = y * width + x;
        if (alphaBuf[idx] === 0) continue;
        const w3 = idx * 3;
        const oldR = work[w3];
        const oldG = work[w3 + 1];
        const oldB = work[w3 + 2];
        const q = findNearestColor(oldR, oldG, oldB, palRgbs, rgbLevels);

        out[idx * 4] = q[0];
        out[idx * 4 + 1] = q[1];
        out[idx * 4 + 2] = q[2];
        out[idx * 4 + 3] = alphaBuf[idx];

        const errR = (oldR - q[0]) * strength;
        const errG = (oldG - q[1]) * strength;
        const errB = (oldB - q[2]) * strength;
        const dir = reverse ? -1 : 1;

        for (let k = 0; k < diffusionTaps.length; k++) {
          const tap: [number, number, number] = diffusionTaps[k];
          const nx: number = x + tap[0] * dir;
          const ny: number = y + tap[1];
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nIdx = ny * width + nx;
          if (alphaBuf[nIdx] === 0) continue;
          const wFactor = tap[2] / diffusionDiv;
          const n3 = nIdx * 3;
          work[n3] += errR * wFactor;
          work[n3 + 1] += errG * wFactor;
          work[n3 + 2] += errB * wFactor;
        }
      }
    }
  } else if (ordered) {
    const mSize = ordered.size;
    const mData = ordered.data;
    const amp = quantSpread * strength;
    for (let y = 0; y < height; y++) {
      const my = (y % mSize) * mSize;
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (alphaBuf[idx] === 0) continue;
        const d = mData[my + (x % mSize)] * amp;
        const w3 = idx * 3;
        const q = findNearestColor(work[w3] + d, work[w3 + 1] + d, work[w3 + 2] + d, palRgbs, rgbLevels);
        const p4 = idx * 4;
        out[p4] = q[0];
        out[p4 + 1] = q[1];
        out[p4 + 2] = q[2];
        out[p4 + 3] = alphaBuf[idx];
      }
    }
  } else if (alg === 'scanline-dither') {
    const amp = quantSpread * strength;
    const b4 = getOrderedMatrix('bayer4x4')!;
    for (let y = 0; y < height; y++) {
      const lineOffset = ((y & 1) === 0 ? 0.24 : -0.24) * amp;
      const my = (y & 3) * 4;
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (alphaBuf[idx] === 0) continue;
        const d = b4.data[my + (x & 3)] * amp * 0.65 + lineOffset;
        const w3 = idx * 3;
        const q = findNearestColor(work[w3] + d, work[w3 + 1] + d, work[w3 + 2] + d, palRgbs, rgbLevels);
        const p4 = idx * 4;
        out[p4] = q[0];
        out[p4 + 1] = q[1];
        out[p4 + 2] = q[2];
        out[p4 + 3] = alphaBuf[idx];
      }
    }
  } else if (alg === 'random-grain') {
    const amp = quantSpread * strength;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (alphaBuf[idx] === 0) continue;
        const d = hashNoise(x, y, 7) * amp;
        const w3 = idx * 3;
        const q = findNearestColor(work[w3] + d, work[w3 + 1] + d, work[w3 + 2] + d, palRgbs, rgbLevels);
        const p4 = idx * 4;
        out[p4] = q[0];
        out[p4 + 1] = q[1];
        out[p4 + 2] = q[2];
        out[p4 + 3] = alphaBuf[idx];
      }
    }
  } else {
    for (let i = 0; i < totalPixels; i++) {
      if (alphaBuf[i] === 0) continue;
      const w3 = i * 3;
      const q = findNearestColor(work[w3], work[w3 + 1], work[w3 + 2], palRgbs, rgbLevels);
      const p4 = i * 4;
      out[p4] = q[0];
      out[p4 + 1] = q[1];
      out[p4 + 2] = q[2];
      out[p4 + 3] = alphaBuf[i];
    }
  }

  const chromaticShift =
    typeof effect.chromaticShift === 'number' ? Math.round(effect.chromaticShift) : 0;
  const scanIntensity =
    typeof effect.scanlineIntensity === 'number' ? effect.scanlineIntensity / 100 : 0;
  const scanSpacing =
    typeof effect.scanlineSpacing === 'number'
      ? Math.max(2, Math.round(effect.scanlineSpacing))
      : 4;
  const vignette =
    typeof effect.vignetteIntensity === 'number' ? effect.vignetteIntensity / 100 : 0;
  const filmGrain = typeof effect.filmGrain === 'number' ? effect.filmGrain / 100 : 0;

  if (chromaticShift > 0) {
    const snap = new Uint8ClampedArray(out);
    for (let y = 0; y < height; y++) {
      const rowOff = y * width;
      for (let x = 0; x < width; x++) {
        const idx = rowOff + x;
        const p4 = idx * 4;
        if (snap[p4 + 3] === 0) continue;
        const rx = x - chromaticShift;
        const bx = x + chromaticShift;
        if (rx >= 0 && snap[(rowOff + rx) * 4 + 3] > 0) {
          out[p4] = snap[(rowOff + rx) * 4];
        }
        if (bx < width && snap[(rowOff + bx) * 4 + 3] > 0) {
          out[p4 + 2] = snap[(rowOff + bx) * 4 + 2];
        }
      }
    }
  }

  if (scanIntensity > 0 || vignette > 0 || filmGrain > 0) {
    const halfW = width * 0.5;
    const halfH = height * 0.5;
    const invHalfW = halfW > 0 ? 1 / halfW : 1;
    const invHalfH = halfH > 0 ? 1 / halfH : 1;

    for (let y = 0; y < height; y++) {
      const isScanRow = scanIntensity > 0 && y % scanSpacing === 0;
      const scanMul = isScanRow ? 1 - scanIntensity * 0.72 : 1;
      const dy = (y - halfH) * invHalfH;

      for (let x = 0; x < width; x++) {
        const p4 = (y * width + x) * 4;
        if (out[p4 + 3] === 0) continue;

        let mul = scanMul;
        if (vignette > 0) {
          const dx = (x - halfW) * invHalfW;
          const r2 = (dx * dx + dy * dy) * 0.5;
          const vFactor = 1 - Math.min(0.92, r2 * vignette * 1.15);
          mul *= vFactor;
        }

        const grainDelta = filmGrain > 0 ? hashNoise(x, y, 29) * filmGrain * 72 : 0;
        out[p4] = clampByte(out[p4] * mul + grainDelta);
        out[p4 + 1] = clampByte(out[p4 + 1] * mul + grainDelta);
        out[p4 + 2] = clampByte(out[p4 + 2] * mul + grainDelta);
      }
    }
  }

  return out;
}

export function extractDominantPaletteMainThread(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  maxColors = 8,
): string[] {
  const limit = Math.max(2, Math.min(16, maxColors));
  const buckets = new Map<number, {count: number; sr: number; sg: number; sb: number}>();
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 4000)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const p4 = (y * width + x) * 4;
      if (rgba[p4 + 3] < 96) continue;
      const r = (rgba[p4] >> 4) << 4;
      const g = (rgba[p4 + 1] >> 4) << 4;
      const b = (rgba[p4 + 2] >> 4) << 4;
      const key = (r << 16) | (g << 8) | b;
      const entry = buckets.get(key);
      if (!entry) {
        buckets.set(key, {count: 1, sr: rgba[p4], sg: rgba[p4 + 1], sb: rgba[p4 + 2]});
      } else {
        entry.count += 1;
        entry.sr += rgba[p4];
        entry.sg += rgba[p4 + 1];
        entry.sb += rgba[p4 + 2];
      }
    }
  }

  const list = Array.from(buckets.values())
    .map((bkt) => ({
      count: bkt.count,
      r: Math.round(bkt.sr / bkt.count),
      g: Math.round(bkt.sg / bkt.count),
      b: Math.round(bkt.sb / bkt.count),
    }))
    .sort((a, b) => b.count - a.count);

  const selected: typeof list = [];
  for (const cand of list) {
    if (selected.length >= limit) break;
    const tooClose = selected.some((s) => {
      const dr = cand.r - s.r;
      const dg = cand.g - s.g;
      const db = cand.b - s.b;
      return dr * dr + dg * dg + db * db < 1600;
    });
    if (!tooClose) selected.push(cand);
  }
  for (const cand of list) {
    if (selected.length >= limit) break;
    if (!selected.includes(cand)) selected.push(cand);
  }

  selected.sort(
    (a, b) =>
      0.299 * a.r + 0.587 * a.g + 0.114 * a.b - (0.299 * b.r + 0.587 * b.g + 0.114 * b.b),
  );

  return selected.map((c) => {
    const hr = c.r.toString(16).padStart(2, '0');
    const hg = c.g.toString(16).padStart(2, '0');
    const hb = c.b.toString(16).padStart(2, '0');
    return `#${hr}${hg}${hb}`.toUpperCase();
  });
}

export function renderGenreBackdropToCanvas(
  genreId: GenreId,
  accentColor: string,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const cx =
    genreId === 'komedi'
      ? width * 0.3
      : genreId === 'bilim-kurgu'
        ? width * 0.7
        : width * 0.5;
  const cy =
    genreId === 'korku'
      ? height * 0.3
      : genreId === 'komedi'
        ? height * 0.25
        : height * 0.2;
  const radius = Math.max(width, height) * 0.85;
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);

  if (genreId === 'korku') {
    grad.addColorStop(0, '#2B1218');
    grad.addColorStop(0.55, '#110A0E');
    grad.addColorStop(1, '#070508');
  } else if (genreId === 'komedi') {
    grad.addColorStop(0, '#2B3759');
    grad.addColorStop(0.55, '#182036');
    grad.addColorStop(1, '#0E1322');
  } else if (genreId === 'bilim-kurgu') {
    grad.addColorStop(0, '#0D2B45');
    grad.addColorStop(0.55, '#081726');
    grad.addColorStop(1, '#040B14');
  } else {
    grad.addColorStop(0, '#242A3D');
    grad.addColorStop(0.58, '#131724');
    grad.addColorStop(1, '#0A0D15');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (genreId === 'bilim-kurgu') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    const step = Math.max(24, Math.round(width / 32));
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
      ctx.stroke();
    }
  } else if (genreId === 'komedi') {
    ctx.save();
    ctx.globalAlpha = 0.22;
    const orb = ctx.createRadialGradient(
      width * 0.82,
      height * 0.22,
      0,
      width * 0.82,
      height * 0.22,
      width * 0.22,
    );
    orb.addColorStop(0, accentColor || '#FBBF24');
    orb.addColorStop(1, 'transparent');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  } else {
    ctx.save();
    ctx.globalAlpha = 0.22;
    const bottomGrad = ctx.createLinearGradient(0, height * 0.5, 0, height);
    bottomGrad.addColorStop(0, 'transparent');
    bottomGrad.addColorStop(1, accentColor || '#E2A86B');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, height * 0.5, width, height * 0.5);
    ctx.restore();
  }

  return canvas;
}
