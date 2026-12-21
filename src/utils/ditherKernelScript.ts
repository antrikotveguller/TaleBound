/**
 * Self-contained ES5 pixel processing kernel shared verbatim by:
 * 1) The inline Blob Web Worker in the Studio editor & GamePlayerModal
 * 2) The standalone offline HTML / ZIP export runtime
 *
 * Keep this script pure ES5 with zero external references or regex backslash escapes.
 */
export const DITHER_KERNEL_JS = `
function tbClampByte(v) {
  return v < 0 ? 0 : (v > 255 ? 255 : (v + 0.5) | 0);
}

function tbParseHexRgb(hex) {
  var s = String(hex || '#000000').replace('#', '');
  if (s.length === 3) {
    s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
  }
  var num = parseInt(s.slice(0, 6), 16);
  if (isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function tbBuildBayer(size) {
  var m = [0, 2, 3, 1];
  var dim = 2;
  while (dim < size) {
    var nextDim = dim * 2;
    var next = new Array(nextDim * nextDim);
    for (var y = 0; y < dim; y++) {
      for (var x = 0; x < dim; x++) {
        var v = m[y * dim + x] * 4;
        next[y * nextDim + x] = v;
        next[y * nextDim + (x + dim)] = v + 2;
        next[(y + dim) * nextDim + x] = v + 3;
        next[(y + dim) * nextDim + (x + dim)] = v + 1;
      }
    }
    m = next;
    dim = nextDim;
  }
  var total = size * size;
  var out = new Float32Array(total);
  for (var i = 0; i < total; i++) {
    out[i] = (m[i] + 0.5) / total - 0.5;
  }
  return out;
}

var TB_BAYER2 = null;
var TB_BAYER4 = null;
var TB_BAYER8 = null;
var TB_BAYER16 = null;
var TB_CLUSTER8 = null;
var TB_BLUENOISE64 = null;

function tbGetOrderedMatrix(alg) {
  if (alg === 'bayer2x2') {
    if (!TB_BAYER2) TB_BAYER2 = tbBuildBayer(2);
    return { size: 2, data: TB_BAYER2 };
  }
  if (alg === 'bayer4x4') {
    if (!TB_BAYER4) TB_BAYER4 = tbBuildBayer(4);
    return { size: 4, data: TB_BAYER4 };
  }
  if (alg === 'bayer8x8') {
    if (!TB_BAYER8) TB_BAYER8 = tbBuildBayer(8);
    return { size: 8, data: TB_BAYER8 };
  }
  if (alg === 'bayer16x16') {
    if (!TB_BAYER16) TB_BAYER16 = tbBuildBayer(16);
    return { size: 16, data: TB_BAYER16 };
  }
  if (alg === 'clustered-dot') {
    if (!TB_CLUSTER8) {
      var raw = [
        24, 10, 12, 26, 35, 47, 49, 37,
         8,  0,  2, 14, 45, 59, 61, 51,
        22,  6,  4, 16, 43, 57, 63, 53,
        30, 20, 18, 28, 33, 41, 55, 39,
        34, 46, 48, 36, 25, 11, 13, 27,
        44, 58, 60, 50,  9,  1,  3, 15,
        42, 56, 62, 52, 23,  7,  5, 17,
        32, 40, 54, 38, 31, 21, 19, 29
      ];
      TB_CLUSTER8 = new Float32Array(64);
      for (var i = 0; i < 64; i++) {
        TB_CLUSTER8[i] = (raw[i] + 0.5) / 64 - 0.5;
      }
    }
    return { size: 8, data: TB_CLUSTER8 };
  }
  if (alg === 'blue-noise') {
    if (!TB_BLUENOISE64) {
      TB_BLUENOISE64 = new Float32Array(4096);
      for (var y = 0; y < 64; y++) {
        for (var x = 0; x < 64; x++) {
          var v1 = (0.06711056 * x + 0.00583715 * y);
          v1 = v1 - Math.floor(v1);
          var v2 = 52.9829189 * v1;
          v2 = v2 - Math.floor(v2);
          var n = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453);
          n = n - Math.floor(n);
          TB_BLUENOISE64[y * 64 + x] = (v2 * 0.72 + n * 0.28) - 0.5;
        }
      }
    }
    return { size: 64, data: TB_BLUENOISE64 };
  }
  return null;
}

function tbGetDiffusionKernel(alg) {
  if (alg === 'floyd-steinberg') {
    return { div: 16, taps: [[1,0,7],[-1,1,3],[0,1,5],[1,1,1]] };
  }
  if (alg === 'atkinson') {
    return { div: 8, taps: [[1,0,1],[2,0,1],[-1,1,1],[0,1,1],[1,1,1],[0,2,1]] };
  }
  if (alg === 'jarvis-judice-ninke') {
    return {
      div: 48,
      taps: [
        [1,0,7],[2,0,5],
        [-2,1,3],[-1,1,5],[0,1,7],[1,1,5],[2,1,3],
        [-2,2,1],[-1,2,3],[0,2,5],[1,2,3],[2,2,1]
      ]
    };
  }
  if (alg === 'stucki') {
    return {
      div: 42,
      taps: [
        [1,0,8],[2,0,4],
        [-2,1,2],[-1,1,4],[0,1,8],[1,1,4],[2,1,2],
        [-2,2,1],[-1,2,2],[0,2,4],[1,2,2],[2,2,1]
      ]
    };
  }
  if (alg === 'sierra') {
    return {
      div: 32,
      taps: [
        [1,0,5],[2,0,3],
        [-2,1,2],[-1,1,4],[0,1,5],[1,1,4],[2,1,2],
        [-1,2,2],[0,2,3],[1,2,2]
      ]
    };
  }
  if (alg === 'sierra-lite') {
    return { div: 4, taps: [[1,0,2],[-1,1,1],[0,1,1]] };
  }
  return null;
}

function tbHashNoise(x, y, seed) {
  var h = (x * 374761393 + y * 668265263 + (seed || 0) * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295 - 0.5;
}

function tbFindNearestColor(r, g, b, palRgbs, rgbLevels) {
  if (!palRgbs || palRgbs.length === 0) {
    if (rgbLevels >= 64) {
      return [tbClampByte(r), tbClampByte(g), tbClampByte(b)];
    }
    var step = 255 / Math.max(1, rgbLevels - 1);
    return [
      tbClampByte(Math.round(tbClampByte(r) / step) * step),
      tbClampByte(Math.round(tbClampByte(g) / step) * step),
      tbClampByte(Math.round(tbClampByte(b) / step) * step)
    ];
  }
  var bestIdx = 0;
  var bestDist = 1e15;
  var cr = r < 0 ? 0 : (r > 255 ? 255 : r);
  var cg = g < 0 ? 0 : (g > 255 ? 255 : g);
  var cb = b < 0 ? 0 : (b > 255 ? 255 : b);
  for (var i = 0; i < palRgbs.length; i++) {
    var p = palRgbs[i];
    var dr = cr - p[0];
    var dg = cg - p[1];
    var db = cb - p[2];
    var dist = dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114;
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return palRgbs[bestIdx];
}

function tbProcessDitherPixels(srcRgba, width, height, effect, paletteHexList) {
  var totalPixels = width * height;
  var out = new Uint8ClampedArray(srcRgba.length);
  var work = new Float32Array(totalPixels * 3);
  var alphaBuf = new Uint8ClampedArray(totalPixels);

  var alg = (effect && effect.algorithm) || 'none';
  var paletteId = (effect && effect.paletteId) || 'original-rgb';
  var rgbLevels = (effect && typeof effect.rgbLevels === 'number') ? effect.rgbLevels : 64;
  var strength = (effect && typeof effect.ditherStrength === 'number') ? (effect.ditherStrength / 100) : 1;
  var serpentine = !(effect && effect.serpentine === false);
  var brightness = (effect && typeof effect.brightness === 'number') ? effect.brightness : 0;
  var contrast = (effect && typeof effect.contrast === 'number') ? effect.contrast : 0;
  var gamma = (effect && typeof effect.gamma === 'number') ? effect.gamma : 1;
  var saturation = (effect && typeof effect.saturation === 'number') ? effect.saturation : 0;
  var bias = (effect && typeof effect.thresholdBias === 'number') ? effect.thresholdBias : 0;
  var alphaCutout = (effect && typeof effect.alphaCutout === 'number') ? effect.alphaCutout : 0;

  var contrastFactor = contrast === 0 ? 1 : (259 * (contrast * 2.55 + 255)) / (255 * (259 - contrast * 2.55));
  var invGamma = (gamma > 0.05 && Math.abs(gamma - 1) > 0.005) ? (1 / gamma) : 1;
  var satFactor = 1 + saturation / 100;
  var brightOffset = brightness * 2.55;

  for (var i = 0; i < totalPixels; i++) {
    var p4 = i * 4;
    var a = srcRgba[p4 + 3];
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

    var r = srcRgba[p4];
    var g = srcRgba[p4 + 1];
    var b = srcRgba[p4 + 2];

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
      var lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * satFactor;
      g = lum + (g - lum) * satFactor;
      b = lum + (b - lum) * satFactor;
    }

    if (bias !== 0) {
      r += bias;
      g += bias;
      b += bias;
    }

    work[i * 3] = r < 0 ? 0 : (r > 255 ? 255 : r);
    work[i * 3 + 1] = g < 0 ? 0 : (g > 255 ? 255 : g);
    work[i * 3 + 2] = b < 0 ? 0 : (b > 255 ? 255 : b);
  }

  var palRgbs = null;
  if (paletteId !== 'original-rgb' && paletteHexList && paletteHexList.length > 0) {
    palRgbs = [];
    for (var pi = 0; pi < paletteHexList.length; pi++) {
      palRgbs.push(tbParseHexRgb(paletteHexList[pi]));
    }
  }

  var quantSpread = palRgbs
    ? Math.max(28, 255 / Math.max(1, Math.sqrt(palRgbs.length)))
    : (rgbLevels < 64 ? (255 / Math.max(1, rgbLevels - 1)) : 32);

  var ordered = tbGetOrderedMatrix(alg);
  var diffusion = tbGetDiffusionKernel(alg);

  if (diffusion) {
    for (var y = 0; y < height; y++) {
      var reverse = serpentine && (y & 1) === 1;
      var xStart = reverse ? width - 1 : 0;
      var xEnd = reverse ? -1 : width;
      var xStep = reverse ? -1 : 1;

      for (var x = xStart; x !== xEnd; x += xStep) {
        var idx = y * width + x;
        if (alphaBuf[idx] === 0) continue;
        var w3 = idx * 3;
        var oldR = work[w3];
        var oldG = work[w3 + 1];
        var oldB = work[w3 + 2];
        var q = tbFindNearestColor(oldR, oldG, oldB, palRgbs, rgbLevels);

        out[idx * 4] = q[0];
        out[idx * 4 + 1] = q[1];
        out[idx * 4 + 2] = q[2];
        out[idx * 4 + 3] = alphaBuf[idx];

        var errR = (oldR - q[0]) * strength;
        var errG = (oldG - q[1]) * strength;
        var errB = (oldB - q[2]) * strength;
        var dir = reverse ? -1 : 1;

        for (var t = 0; t < diffusion.taps.length; t++) {
          var tap = diffusion.taps[t];
          var nx = x + tap[0] * dir;
          var ny = y + tap[1];
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          var nIdx = ny * width + nx;
          if (alphaBuf[nIdx] === 0) continue;
          var wFactor = tap[2] / diffusion.div;
          var n3 = nIdx * 3;
          work[n3] += errR * wFactor;
          work[n3 + 1] += errG * wFactor;
          work[n3 + 2] += errB * wFactor;
        }
      }
    }
  } else if (ordered) {
    var mSize = ordered.size;
    var mData = ordered.data;
    var amp = quantSpread * strength;
    for (var y = 0; y < height; y++) {
      var my = (y % mSize) * mSize;
      for (var x = 0; x < width; x++) {
        var idx = y * width + x;
        if (alphaBuf[idx] === 0) continue;
        var d = mData[my + (x % mSize)] * amp;
        var w3 = idx * 3;
        var q = tbFindNearestColor(work[w3] + d, work[w3 + 1] + d, work[w3 + 2] + d, palRgbs, rgbLevels);
        var p4 = idx * 4;
        out[p4] = q[0];
        out[p4 + 1] = q[1];
        out[p4 + 2] = q[2];
        out[p4 + 3] = alphaBuf[idx];
      }
    }
  } else if (alg === 'scanline-dither') {
    var amp = quantSpread * strength;
    var b4 = tbGetOrderedMatrix('bayer4x4');
    for (var y = 0; y < height; y++) {
      var lineOffset = ((y & 1) === 0 ? 0.24 : -0.24) * amp;
      var my = (y & 3) * 4;
      for (var x = 0; x < width; x++) {
        var idx = y * width + x;
        if (alphaBuf[idx] === 0) continue;
        var d = b4.data[my + (x & 3)] * amp * 0.65 + lineOffset;
        var w3 = idx * 3;
        var q = tbFindNearestColor(work[w3] + d, work[w3 + 1] + d, work[w3 + 2] + d, palRgbs, rgbLevels);
        var p4 = idx * 4;
        out[p4] = q[0];
        out[p4 + 1] = q[1];
        out[p4 + 2] = q[2];
        out[p4 + 3] = alphaBuf[idx];
      }
    }
  } else if (alg === 'random-grain') {
    var amp = quantSpread * strength;
    for (var y = 0; y < height; y++) {
      for (var x = 0; x < width; x++) {
        var idx = y * width + x;
        if (alphaBuf[idx] === 0) continue;
        var d = tbHashNoise(x, y, 7) * amp;
        var w3 = idx * 3;
        var q = tbFindNearestColor(work[w3] + d, work[w3 + 1] + d, work[w3 + 2] + d, palRgbs, rgbLevels);
        var p4 = idx * 4;
        out[p4] = q[0];
        out[p4 + 1] = q[1];
        out[p4 + 2] = q[2];
        out[p4 + 3] = alphaBuf[idx];
      }
    }
  } else {
    for (var i = 0; i < totalPixels; i++) {
      if (alphaBuf[i] === 0) continue;
      var w3 = i * 3;
      var q = tbFindNearestColor(work[w3], work[w3 + 1], work[w3 + 2], palRgbs, rgbLevels);
      var p4 = i * 4;
      out[p4] = q[0];
      out[p4 + 1] = q[1];
      out[p4 + 2] = q[2];
      out[p4 + 3] = alphaBuf[i];
    }
  }

  // Post-process overlays: Chromatic shift, Scanlines, Film Grain, Vignette
  var chromaticShift = (effect && typeof effect.chromaticShift === 'number') ? Math.round(effect.chromaticShift) : 0;
  var scanIntensity = (effect && typeof effect.scanlineIntensity === 'number') ? effect.scanlineIntensity / 100 : 0;
  var scanSpacing = (effect && typeof effect.scanlineSpacing === 'number') ? Math.max(2, Math.round(effect.scanlineSpacing)) : 4;
  var vignette = (effect && typeof effect.vignetteIntensity === 'number') ? effect.vignetteIntensity / 100 : 0;
  var filmGrain = (effect && typeof effect.filmGrain === 'number') ? effect.filmGrain / 100 : 0;

  if (chromaticShift > 0) {
    var snap = new Uint8ClampedArray(out);
    for (var y = 0; y < height; y++) {
      var rowOff = y * width;
      for (var x = 0; x < width; x++) {
        var idx = rowOff + x;
        var p4 = idx * 4;
        if (snap[p4 + 3] === 0) continue;
        var rx = x - chromaticShift;
        var bx = x + chromaticShift;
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
    var halfW = width * 0.5;
    var halfH = height * 0.5;
    var invHalfW = halfW > 0 ? 1 / halfW : 1;
    var invHalfH = halfH > 0 ? 1 / halfH : 1;

    for (var y = 0; y < height; y++) {
      var isScanRow = scanIntensity > 0 && (y % scanSpacing === 0);
      var scanMul = isScanRow ? (1 - scanIntensity * 0.72) : 1;
      var dy = (y - halfH) * invHalfH;

      for (var x = 0; x < width; x++) {
        var p4 = (y * width + x) * 4;
        if (out[p4 + 3] === 0) continue;

        var mul = scanMul;
        if (vignette > 0) {
          var dx = (x - halfW) * invHalfW;
          var r2 = (dx * dx + dy * dy) * 0.5;
          var vFactor = 1 - Math.min(0.92, r2 * vignette * 1.15);
          mul *= vFactor;
        }

        var grainDelta = filmGrain > 0 ? tbHashNoise(x, y, 29) * filmGrain * 72 : 0;
        out[p4] = tbClampByte(out[p4] * mul + grainDelta);
        out[p4 + 1] = tbClampByte(out[p4 + 1] * mul + grainDelta);
        out[p4 + 2] = tbClampByte(out[p4 + 2] * mul + grainDelta);
      }
    }
  }

  return out;
}

function tbExtractPalette(rgba, width, height, maxColors) {
  var limit = Math.max(2, Math.min(16, maxColors || 8));
  var buckets = {};
  var step = Math.max(1, Math.floor(Math.sqrt((width * height) / 4000)));
  for (var y = 0; y < height; y += step) {
    for (var x = 0; x < width; x += step) {
      var p4 = (y * width + x) * 4;
      if (rgba[p4 + 3] < 96) continue;
      var r = (rgba[p4] >> 4) << 4;
      var g = (rgba[p4 + 1] >> 4) << 4;
      var b = (rgba[p4 + 2] >> 4) << 4;
      var key = (r << 16) | (g << 8) | b;
      var entry = buckets[key];
      if (!entry) {
        buckets[key] = { count: 1, sr: rgba[p4], sg: rgba[p4 + 1], sb: rgba[p4 + 2] };
      } else {
        entry.count += 1;
        entry.sr += rgba[p4];
        entry.sg += rgba[p4 + 1];
        entry.sb += rgba[p4 + 2];
      }
    }
  }
  var list = [];
  for (var k in buckets) {
    if (Object.prototype.hasOwnProperty.call(buckets, k)) {
      var bkt = buckets[k];
      list.push({
        count: bkt.count,
        r: Math.round(bkt.sr / bkt.count),
        g: Math.round(bkt.sg / bkt.count),
        b: Math.round(bkt.sb / bkt.count)
      });
    }
  }
  list.sort(function (a, b) { return b.count - a.count; });

  var selected = [];
  for (var i = 0; i < list.length && selected.length < limit; i++) {
    var cand = list[i];
    var tooClose = false;
    for (var j = 0; j < selected.length; j++) {
      var s = selected[j];
      var dr = cand.r - s.r;
      var dg = cand.g - s.g;
      var db = cand.b - s.b;
      if (dr * dr + dg * dg + db * db < 1600) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) selected.push(cand);
  }
  if (selected.length < limit) {
    for (var i = 0; i < list.length && selected.length < limit; i++) {
      if (selected.indexOf(list[i]) === -1) selected.push(list[i]);
    }
  }
  selected.sort(function (a, b) {
    return (0.299 * a.r + 0.587 * a.g + 0.114 * a.b) - (0.299 * b.r + 0.587 * b.g + 0.114 * b.b);
  });
  var hexes = [];
  for (var i = 0; i < selected.length; i++) {
    var c = selected[i];
    var hr = c.r.toString(16); if (hr.length < 2) hr = '0' + hr;
    var hg = c.g.toString(16); if (hg.length < 2) hg = '0' + hg;
    var hb = c.b.toString(16); if (hb.length < 2) hb = '0' + hb;
    hexes.push(('#' + hr + hg + hb).toUpperCase());
  }
  return hexes;
}
`;

export function buildInlineDitherWorkerSource(): string {
  return `${DITHER_KERNEL_JS}
var TB_MAX_WORKER_DIM = 8192;
var TB_MAX_WORKER_PIXELS = 16777216;
var TB_MAX_PALETTE_COLORS = 64;
var TB_HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
var TB_ALLOWED_ALGOS = {
  'none': 1, 'bayer2x2': 1, 'bayer4x4': 1, 'bayer8x8': 1, 'bayer16x16': 1,
  'clustered-dot': 1, 'blue-noise': 1, 'floyd-steinberg': 1, 'atkinson': 1,
  'jarvis-judice-ninke': 1, 'stucki': 1, 'sierra': 1, 'sierra-lite': 1,
  'scanline-dither': 1, 'random-grain': 1
};

function tbClampNum(val, min, max, fallback) {
  if (typeof val !== 'number' || !isFinite(val)) return fallback;
  if (val < min) return min;
  if (val > max) return max;
  return val;
}

function tbSanitizeWorkerEffect(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  var algo = typeof raw.algorithm === 'string' && Object.prototype.hasOwnProperty.call(TB_ALLOWED_ALGOS, raw.algorithm)
    ? raw.algorithm
    : 'none';
  return {
    algorithm: algo,
    paletteId: typeof raw.paletteId === 'string' ? raw.paletteId.slice(0, 64) : 'original-rgb',
    rgbLevels: Math.round(tbClampNum(raw.rgbLevels, 2, 64, 64)),
    pixelSize: Math.round(tbClampNum(raw.pixelSize, 1, 16, 1)),
    ditherStrength: Math.round(tbClampNum(raw.ditherStrength, 0, 150, 100)),
    serpentine: raw.serpentine !== false,
    brightness: Math.round(tbClampNum(raw.brightness, -100, 100, 0)),
    contrast: Math.round(tbClampNum(raw.contrast, -100, 100, 0)),
    gamma: tbClampNum(raw.gamma, 0.3, 2.5, 1),
    saturation: Math.round(tbClampNum(raw.saturation, -100, 100, 0)),
    thresholdBias: Math.round(tbClampNum(raw.thresholdBias, -128, 128, 0)),
    alphaCutout: Math.round(tbClampNum(raw.alphaCutout, 0, 255, 0)),
    scanlineIntensity: Math.round(tbClampNum(raw.scanlineIntensity, 0, 100, 0)),
    scanlineSpacing: Math.round(tbClampNum(raw.scanlineSpacing, 2, 8, 2)),
    chromaticShift: Math.round(tbClampNum(raw.chromaticShift, 0, 12, 0)),
    vignetteIntensity: Math.round(tbClampNum(raw.vignetteIntensity, 0, 100, 0)),
    filmGrain: Math.round(tbClampNum(raw.filmGrain, 0, 100, 0)),
    inkColor: typeof raw.inkColor === 'string' && TB_HEX_COLOR_RE.test(raw.inkColor) ? raw.inkColor : '#111827',
    paperColor: typeof raw.paperColor === 'string' && TB_HEX_COLOR_RE.test(raw.paperColor) ? raw.paperColor : '#F8FAFC'
  };
}

function tbSanitizeWorkerPalette(raw) {
  if (!Array.isArray(raw)) return [];
  var limit = Math.min(raw.length, TB_MAX_PALETTE_COLORS);
  var out = [];
  for (var i = 0; i < limit; i++) {
    var entry = raw[i];
    if (typeof entry === 'string' && TB_HEX_COLOR_RE.test(entry.trim())) {
      out.push(entry.trim());
    }
  }
  return out;
}

self.onmessage = function (ev) {
  var msg = ev && ev.data;
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
    return;
  }
  var id = msg.id;
  if (typeof id !== 'number' || !isFinite(id) || Math.floor(id) !== id || id < 0) {
    return;
  }
  try {
    var width = msg.width;
    var height = msg.height;
    if (
      typeof width !== 'number' || !isFinite(width) || Math.floor(width) !== width || width < 1 || width > TB_MAX_WORKER_DIM ||
      typeof height !== 'number' || !isFinite(height) || Math.floor(height) !== height || height < 1 || height > TB_MAX_WORKER_DIM ||
      width * height > TB_MAX_WORKER_PIXELS
    ) {
      self.postMessage({ id: id, error: 'Invalid image dimensions' });
      return;
    }
    var expectedBytes = width * height * 4;
    if (!(msg.buffer instanceof ArrayBuffer) || msg.buffer.byteLength !== expectedBytes) {
      self.postMessage({ id: id, error: 'Invalid pixel buffer payload' });
      return;
    }
    var safeEffect = tbSanitizeWorkerEffect(msg.effect);
    if (!safeEffect) {
      self.postMessage({ id: id, error: 'Invalid effect configuration' });
      return;
    }
    var safePalette = tbSanitizeWorkerPalette(msg.paletteHexList);
    var src = new Uint8ClampedArray(msg.buffer);
    var out = tbProcessDitherPixels(src, width, height, safeEffect, safePalette);
    self.postMessage(
      { id: id, width: width, height: height, buffer: out.buffer },
      [out.buffer]
    );
  } catch (err) {
    var rawMessage = err && typeof err.message === 'string' ? err.message : 'Worker processing failed';
    self.postMessage({ id: id, error: rawMessage.slice(0, 200) });
  }
};
`;
}
