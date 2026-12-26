import {DITHER_ALGORITHMS, DITHER_PALETTES} from '../../ditherCatalog';
import {DITHER_KERNEL_JS} from '../../ditherKernelScript';

const VALID_ALGORITHMS_MAP_JSON = JSON.stringify(
  Object.fromEntries(DITHER_ALGORITHMS.map((a) => [a.id, 1])),
);
const VALID_PALETTES_MAP_JSON = JSON.stringify(
  Object.fromEntries(DITHER_PALETTES.map((p) => [p.id, 1])),
);

/**
 * Export runtime section 1: DOM bindings, metrics, CSP-safe sanitizers,
 * dither kernel, bounded LRU effect cache, and box/menu styling helpers.
 */
export const RUNTIME_BOOTSTRAP_JS = `    (function () {
      var dataEl = document.getElementById('talebound-data');
      var DATA = {};
      if (dataEl && dataEl.textContent) {
        try {
          var parsedData = JSON.parse(dataEl.textContent);
          if (parsedData && typeof parsedData === 'object') {
            DATA = parsedData;
          }
        } catch (_err) {
          DATA = {};
        }
      }
      var viewportEl = document.getElementById('viewport');
      var stageFrame = document.getElementById('stage-frame');
      var stage = document.getElementById('stage');
      var bgm = document.getElementById('bgm');

      var res = DATA.resolution || { width: 1280, height: 720 };
      var shortSide = Math.min(res.width, res.height);
      var unit = shortSide / 720;
      var metrics = {
        menuTitlePx: Math.round(52 * unit),
        menuSubtitlePx: Math.round(21 * unit),
        menuBtnFontPx: Math.round(19 * unit),
        menuBtnPadX: Math.round(32 * unit),
        menuBtnPadY: Math.round(13 * unit),
        speakerFontPx: Math.round(18 * unit),
        dialogueFontPx: Math.round(22 * unit),
        dialoguePadX: Math.round(22 * unit),
        dialoguePadY: Math.round(18 * unit),
        dialogueMarginX: Math.max(18, Math.round(res.width * 0.03)),
        dialogueMarginBottom: Math.max(16, Math.round(res.height * 0.028)),
        spriteMaxHeightPx: Math.round(res.height * 0.43),
        hudFontPx: Math.max(12, Math.round(15 * unit)),
        hudPadY: Math.max(6, Math.round(8 * unit)),
        hudPadX: Math.max(10, Math.round(14 * unit))
      };

      var theme = DATA.theme || {};
      var mainMenu = DATA.mainMenu || {};
      var scenes = Array.isArray(DATA.scenes) ? DATA.scenes : [];
      var assets = DATA.assets || {};
      var palettes = DATA.palettes || {};
      var labels = DATA.labels || {};

      var TB_ALLOWED_FONTS = {
        'pixelify sans': 'Pixelify Sans',
        'silkscreen': 'Silkscreen',
        'courier prime': 'Courier Prime',
        'cormorant garamond': 'Cormorant Garamond',
        'lora': 'Lora',
        'bricolage grotesque': 'Bricolage Grotesque',
        'nunito': 'Nunito',
        'plus jakarta sans': 'Plus Jakarta Sans',
        'jetbrains mono': 'JetBrains Mono',
        'chakra petch': 'Chakra Petch',
        'noto sans': 'Noto Sans',
        'georgia': 'Georgia',
        'arial': 'Arial',
        'verdana': 'Verdana',
        'times new roman': 'Times New Roman',
        'courier new': 'Courier New',
        'trebuchet ms': 'Trebuchet MS',
        'tahoma': 'Tahoma',
        'palatino linotype': 'Palatino Linotype',
        'ui-monospace': 'ui-monospace',
        'monospace': 'monospace',
        'sans-serif': 'sans-serif',
        'serif': 'serif'
      };

      function tbClearNode(el) {
        while (el && el.firstChild) {
          el.removeChild(el.firstChild);
        }
      }

      function tbSanitizeColor(val, fallback) {
        var fb = fallback || '#64748b';
        if (typeof val !== 'string') return fb;
        var s = val.trim();
        if (!s || s.length > 64) return fb;
        if (/[;{}<>\\\\"'\\x60\\r\\n\\0]/.test(s) || /url\\s*\\(|expression\\s*\\(|var\\s*\\(|@import/i.test(s)) {
          return fb;
        }
        if (s.toLowerCase() === 'transparent') return 'transparent';
        if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s)) {
          return s;
        }
        if (/^(rgb|rgba|hsl|hsla)\\(\\s*([0-9]{1,3}%?(?:\\.[0-9]+)?(?:\\s*,\\s*|\\s+)){2}[0-9]{1,3}%?(?:\\.[0-9]+)?(?:\\s*[,/]\\s*(?:0|1|0?\\.[0-9]+|[0-9]{1,3}%))?\\s*\\)$/i.test(s)) {
          return s;
        }
        return fb;
      }

      function tbColorWithAlpha(val, alpha, fallback) {
        var safe = tbSanitizeColor(val, fallback || '#64748b');
        if (safe.charAt(0) === '#') {
          var hex = safe.slice(1);
          if (hex.length === 3 || hex.length === 4) {
            hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2);
          }
          if (hex.length >= 6) {
            var r = parseInt(hex.slice(0, 2), 16);
            var g = parseInt(hex.slice(2, 4), 16);
            var b = parseInt(hex.slice(4, 6), 16);
            if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
              var a = typeof alpha === 'number' ? Math.max(0, Math.min(1, alpha)) : 1;
              return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
            }
          }
        }
        return safe;
      }

      function tbSanitizeFont(fontFamily) {
        if (typeof fontFamily !== 'string') return 'Pixelify Sans';
        var clean = fontFamily.trim();
        if (!clean || clean.length > 64 || /[;{}<>\\\\"'\\x60\\r\\n\\0]|url\\s*\\(|expression\\s*\\(/i.test(clean)) {
          return 'Pixelify Sans';
        }
        var mapped = TB_ALLOWED_FONTS[clean.toLowerCase()];
        return mapped || 'Pixelify Sans';
      }

      var TB_SAFE_IMG_MIMES = {
        'image/png': 1, 'image/jpeg': 1, 'image/jpg': 1, 'image/webp': 1, 'image/gif': 1, 'image/avif': 1
      };
      var TB_SAFE_AUD_MIMES = {
        'audio/mpeg': 1, 'audio/mp3': 1, 'audio/ogg': 1, 'audio/wav': 1, 'audio/x-wav': 1, 'audio/wave': 1,
        'audio/webm': 1, 'audio/mp4': 1, 'audio/x-m4a': 1, 'audio/aac': 1, 'audio/flac': 1
      };

      var TB_FORBIDDEN_KEYS = { '__proto__': 1, 'constructor': 1, 'prototype': 1 };
      function tbHasOwn(obj, key) {
        if (!obj || typeof obj !== 'object' || typeof key !== 'string' || !key) return false;
        if (Object.prototype.hasOwnProperty.call(TB_FORBIDDEN_KEYS, key)) return false;
        return Object.prototype.hasOwnProperty.call(obj, key);
      }

      var TB_DATA_HEADER_RE = /^data:([a-zA-Z0-9.+/-]+)(?:;[a-zA-Z0-9=._-]+)*;base64$/i;
      function tbIsValidBase64Payload(payload) {
        var len = payload.length;
        if (len === 0) return false;
        var nonWs = 0;
        var padCount = 0;
        var sawPad = false;
        for (var i = 0; i < len; i++) {
          var c = payload.charCodeAt(i);
          if (c === 32 || c === 9 || c === 10 || c === 13) continue;
          if (c === 61) {
            sawPad = true;
            padCount += 1;
            if (padCount > 2) return false;
            nonWs += 1;
            continue;
          }
          if (sawPad) return false;
          var isAlphaNum =
            (c >= 65 && c <= 90) ||
            (c >= 97 && c <= 122) ||
            (c >= 48 && c <= 57) ||
            c === 43 ||
            c === 47;
          if (!isAlphaNum) return false;
          nonWs += 1;
        }
        return nonWs > 0 && nonWs % 4 !== 1;
      }

      function tbIsSafeMediaUrl(url, expectedKind) {
        if (typeof url !== 'string') return false;
        var s = url.trim();
        if (!s || s !== url || /[\\0\\r\\n<>'"]/.test(s)) return false;
        if (s.indexOf('assets/') === 0) {
          if (s.length > 512 || s.indexOf('\\\\') !== -1 || s.indexOf('..') !== -1 || s.indexOf('?') !== -1 || s.indexOf('#') !== -1 || s.charAt(s.length - 1) === '/') {
            return false;
          }
          var segs = s.split('/');
          for (var i = 0; i < segs.length; i++) {
            if (!segs[i] || segs[i] === '.' || segs[i] === '..') return false;
          }
          return true;
        }
        if (s.indexOf('blob:') === 0) {
          try {
            var parsed = new URL(s);
            if (parsed.protocol !== 'blob:') return false;
            if (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null') {
              return parsed.origin === 'null' || parsed.origin === window.location.origin;
            }
            return parsed.origin === 'null' || parsed.origin === '';
          } catch (e) {
            return false;
          }
        }
        if (s.toLowerCase().indexOf('data:') === 0) {
          var commaIdx = s.indexOf(',');
          if (commaIdx <= 0 || commaIdx > 256) return false;
          var header = s.slice(0, commaIdx);
          var m = TB_DATA_HEADER_RE.exec(header);
          if (!m) return false;
          var mime = m[1].toLowerCase();
          var isImg = tbHasOwn(TB_SAFE_IMG_MIMES, mime);
          var isAud = tbHasOwn(TB_SAFE_AUD_MIMES, mime);
          var allowed = expectedKind === 'image' ? isImg : (expectedKind === 'audio' ? isAud : (isImg || isAud));
          if (!allowed) return false;
          return tbIsValidBase64Payload(s.slice(commaIdx + 1));
        }
        return false;
      }

      function tbSanitizeMediaUrl(url, expectedKind) {
        return tbIsSafeMediaUrl(url, expectedKind) ? url : '';
      }

      theme.fontFamily = tbSanitizeFont(theme.fontFamily);
      theme.dialogueBgColor = tbSanitizeColor(theme.dialogueBgColor, '#121622');
      theme.borderColor = tbSanitizeColor(theme.borderColor, '#64748B');
      theme.textColor = tbSanitizeColor(theme.textColor, '#F1F5F9');
      theme.accentColor = tbSanitizeColor(theme.accentColor, '#F5B041');

      DATA.engineLogoSrc = tbSanitizeMediaUrl(DATA.engineLogoSrc, 'image');
      if (assets && typeof assets === 'object') {
        for (var ak in assets) {
          if (Object.prototype.hasOwnProperty.call(assets, ak) && assets[ak]) {
            assets[ak].url = tbSanitizeMediaUrl(assets[ak].url);
          }
        }
      }
      if (DATA.processedUrls && typeof DATA.processedUrls === 'object') {
        for (var pk in DATA.processedUrls) {
          if (Object.prototype.hasOwnProperty.call(DATA.processedUrls, pk)) {
            DATA.processedUrls[pk] = tbSanitizeMediaUrl(DATA.processedUrls[pk], 'image');
          }
        }
      }

${DITHER_KERNEL_JS}

      var tbProcessedCache = {};
      var tbProcessedCacheSizes = {};
      var tbProcessedCacheKeys = [];
      var tbProcessedCacheBytes = 0;
      var TB_PROCESSED_CACHE_MAX = 48;
      var TB_PROCESSED_CACHE_MAX_BYTES = 32 * 1024 * 1024;
      var tbInflight = {};

      function tbSetProcessedCache(key, outUrl, byteHint) {
        if (!outUrl) return;
        var prevSize = tbProcessedCacheSizes[key] || 0;
        var nextSize = typeof byteHint === 'number' && byteHint > 0 ? byteHint : (outUrl.indexOf('data:') === 0 ? outUrl.length : 256 * 1024);
        var existingIdx = tbProcessedCacheKeys.indexOf(key);
        if (existingIdx !== -1) {
          tbProcessedCacheKeys.splice(existingIdx, 1);
          tbProcessedCacheBytes = Math.max(0, tbProcessedCacheBytes - prevSize);
        }
        tbProcessedCache[key] = outUrl;
        tbProcessedCacheSizes[key] = nextSize;
        tbProcessedCacheBytes += nextSize;
        tbProcessedCacheKeys.push(key);
        while (tbProcessedCacheKeys.length > 1 && (tbProcessedCacheKeys.length > TB_PROCESSED_CACHE_MAX || tbProcessedCacheBytes > TB_PROCESSED_CACHE_MAX_BYTES)) {
          var oldestKey = tbProcessedCacheKeys.shift();
          var oldestUrl = tbProcessedCache[oldestKey];
          var oldestSize = tbProcessedCacheSizes[oldestKey] || 0;
          delete tbProcessedCache[oldestKey];
          delete tbProcessedCacheSizes[oldestKey];
          tbProcessedCacheBytes = Math.max(0, tbProcessedCacheBytes - oldestSize);
          if (oldestUrl && oldestUrl.indexOf('blob:') === 0 && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
            try { URL.revokeObjectURL(oldestUrl); } catch (e) {}
          }
        }
      }

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('pagehide', function () {
          for (var i = 0; i < tbProcessedCacheKeys.length; i++) {
            var k = tbProcessedCacheKeys[i];
            var u = tbProcessedCache[k];
            if (u && u.indexOf('blob:') === 0 && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
              try { URL.revokeObjectURL(u); } catch (e) {}
            }
          }
          tbProcessedCache = {};
          tbProcessedCacheSizes = {};
          tbProcessedCacheKeys = [];
          tbProcessedCacheBytes = 0;
        });
      }

      function tbIsEffectActive(eff) {
        if (!eff || typeof eff !== 'object') return false;
        if (eff.algorithm && eff.algorithm !== 'none') return true;
        if (eff.paletteId && eff.paletteId !== 'original-rgb') return true;
        if (typeof eff.rgbLevels === 'number' && eff.rgbLevels < 64) return true;
        if (typeof eff.pixelSize === 'number' && eff.pixelSize > 1) return true;
        if ((eff.brightness || 0) !== 0 || (eff.contrast || 0) !== 0) return true;
        if (typeof eff.gamma === 'number' && Math.abs(eff.gamma - 1) > 0.01) return true;
        if ((eff.saturation || 0) !== 0 || (eff.thresholdBias || 0) !== 0) return true;
        if ((eff.alphaCutout || 0) > 0) return true;
        if ((eff.scanlineIntensity || 0) > 0 || (eff.chromaticShift || 0) > 0 || (eff.vignetteIntensity || 0) > 0 || (eff.filmGrain || 0) > 0) return true;
        return false;
      }

      function tbNeedsCrisp(pixelArt, eff) {
        if (pixelArt) return true;
        if (!tbIsEffectActive(eff)) return false;
        return (eff.pixelSize > 1) || (eff.algorithm && eff.algorithm !== 'none') || (eff.paletteId && eff.paletteId !== 'original-rgb');
      }

      function tbResolvePalette(eff) {
        if (!eff || eff.paletteId === 'original-rgb') return [];
        if (eff.paletteId === 'mono-1bit') {
          return [tbSanitizeColor(eff.inkColor, '#111827'), tbSanitizeColor(eff.paperColor, '#F8FAFC')];
        }
        if (eff.paletteId === 'custom') {
          if (Array.isArray(eff.customPalette) && eff.customPalette.length > 0) {
            var out = [];
            for (var i = 0; i < eff.customPalette.length; i++) {
              out.push(tbSanitizeColor(eff.customPalette[i], '#0F172A'));
            }
            return out;
          }
          return ['#0F172A', '#334155', '#94A3B8', '#F8FAFC'];
        }
        return tbHasOwn(palettes, eff.paletteId) && Array.isArray(palettes[eff.paletteId]) ? palettes[eff.paletteId].slice() : [];
      }

      function tbDrawBackdropCanvas(genreId, accentColor, width, height) {
        var c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        var ctx = c.getContext('2d');
        if (!ctx) return c;
        var cx = genreId === 'komedi' ? width * 0.3 : (genreId === 'bilim-kurgu' ? width * 0.7 : width * 0.5);
        var cy = genreId === 'korku' ? height * 0.3 : (genreId === 'komedi' ? height * 0.25 : height * 0.2);
        var radius = Math.max(width, height) * 0.85;
        var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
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
          var step = Math.max(24, Math.round(width / 32));
          for (var gx = 0; gx < width; gx += step) {
            ctx.beginPath(); ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, height); ctx.stroke();
          }
          for (var gy = 0; gy < height; gy += step) {
            ctx.beginPath(); ctx.moveTo(0, gy + 0.5); ctx.lineTo(width, gy + 0.5); ctx.stroke();
          }
        } else if (genreId === 'komedi') {
          ctx.save();
          ctx.globalAlpha = 0.22;
          var orb = ctx.createRadialGradient(width * 0.82, height * 0.22, 0, width * 0.82, height * 0.22, width * 0.22);
          orb.addColorStop(0, accentColor || '#FBBF24');
          orb.addColorStop(1, 'transparent');
          ctx.fillStyle = orb;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = 0.22;
          var bGrad = ctx.createLinearGradient(0, height * 0.5, 0, height);
          bGrad.addColorStop(0, 'transparent');
          bGrad.addColorStop(1, accentColor || '#E2A86B');
          ctx.fillStyle = bGrad;
          ctx.fillRect(0, height * 0.5, width, height * 0.5);
          ctx.restore();
        }
        return c;
      }

      var TB_VALID_ALGORITHMS = ${VALID_ALGORITHMS_MAP_JSON};
      var TB_VALID_PALETTES = ${VALID_PALETTES_MAP_JSON};

      function tbNormalizeEffectForKey(eff) {
        var r = eff && typeof eff === 'object' ? eff : {};
        function cn(v, lo, hi, fb) {
          if (typeof v !== 'number' || !isFinite(v)) return fb;
          return Math.max(lo, Math.min(hi, v));
        }
        function sh(v, fb) {
          return (typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v.trim()))
            ? v.trim().toUpperCase()
            : fb;
        }
        var cp = [];
        if (Array.isArray(r.customPalette)) {
          for (var i = 0; i < r.customPalette.length && cp.length < 16; i++) {
            var item = r.customPalette[i];
            if (typeof item === 'string' && /^#[0-9A-Fa-f]{6}$/.test(item.trim())) {
              cp.push(item.trim().toUpperCase());
            }
          }
        }
        if (cp.length === 0) cp = ['#0F172A', '#334155', '#94A3B8', '#F8FAFC'];
        return {
          algorithm: (typeof r.algorithm === 'string' && tbHasOwn(TB_VALID_ALGORITHMS, r.algorithm)) ? r.algorithm : 'none',
          paletteId: (typeof r.paletteId === 'string' && tbHasOwn(TB_VALID_PALETTES, r.paletteId)) ? r.paletteId : 'original-rgb',
          rgbLevels: Math.round(cn(r.rgbLevels, 2, 64, 64)),
          inkColor: sh(r.inkColor, '#111827'),
          paperColor: sh(r.paperColor, '#F8FAFC'),
          customPalette: cp,
          pixelSize: Math.round(cn(r.pixelSize, 1, 16, 1)),
          ditherStrength: Math.round(cn(r.ditherStrength, 0, 150, 100)),
          serpentine: typeof r.serpentine === 'boolean' ? r.serpentine : true,
          brightness: Math.round(cn(r.brightness, -100, 100, 0)),
          contrast: Math.round(cn(r.contrast, -100, 100, 0)),
          gamma: Number(cn(r.gamma, 0.3, 2.5, 1).toFixed(2)),
          saturation: Math.round(cn(r.saturation, -100, 100, 0)),
          thresholdBias: Math.round(cn(r.thresholdBias, -128, 128, 0)),
          alphaCutout: Math.round(cn(r.alphaCutout, 0, 255, 0)),
          scanlineIntensity: Math.round(cn(r.scanlineIntensity, 0, 100, 0)),
          scanlineSpacing: Math.round(cn(r.scanlineSpacing, 2, 8, 4)),
          chromaticShift: Math.round(cn(r.chromaticShift, 0, 12, 0)),
          vignetteIntensity: Math.round(cn(r.vignetteIntensity, 0, 100, 0)),
          filmGrain: Math.round(cn(r.filmGrain, 0, 100, 0))
        };
      }

      function tbGetProcessedUrl(assetId, eff, callback) {
        var entry = assetId && tbHasOwn(assets, assetId) ? assets[assetId] : null;
        var pixelArt = entry ? Boolean(entry.pixelArt) : false;
        var sourceKey = assetId || ('backdrop_' + (theme.genreId || 'dram') + '_' + (theme.accentColor || '#E2A86B'));
        var cacheKey = sourceKey + '::' + (pixelArt ? 'px' : 'sm') + '::' + JSON.stringify(tbNormalizeEffectForKey(eff));

        if (tbHasOwn(tbProcessedCache, cacheKey) && tbProcessedCache[cacheKey]) {
          callback(tbProcessedCache[cacheKey]);
          return;
        }
        var safePre = DATA.processedUrls && tbHasOwn(DATA.processedUrls, cacheKey) ? tbSanitizeMediaUrl(DATA.processedUrls[cacheKey], 'image') : '';
        if (safePre) {
          tbSetProcessedCache(cacheKey, safePre);
          callback(safePre);
          return;
        }
        if (tbHasOwn(tbInflight, cacheKey) && tbInflight[cacheKey]) {
          tbInflight[cacheKey].push(callback);
          return;
        }
        tbInflight[cacheKey] = [callback];

        function finish(outUrl, byteHint) {
          var safeOut = tbSanitizeMediaUrl(outUrl, 'image');
          tbSetProcessedCache(cacheKey, safeOut, byteHint);
          var listeners = tbInflight[cacheKey] || [];
          delete tbInflight[cacheKey];
          for (var i = 0; i < listeners.length; i++) {
            try { listeners[i](safeOut); } catch (e) { if (typeof console !== 'undefined' && console.warn) console.warn("[TaleBound] Processed asset callback error:", e); }
          }
        }

        function releaseTempCanvas(canvas) {
          if (!canvas) return;
          try {
            canvas.width = 0;
            canvas.height = 0;
          } catch (e) {}
        }

        var pxSize = Math.max(1, Math.round(eff.pixelSize || 1));

        function processCanvas(canvas) {
          try {
            var ctx = canvas.getContext('2d');
            if (!ctx) {
              releaseTempCanvas(canvas);
              finish(entry ? entry.url : '');
              return;
            }
            var w = canvas.width;
            var h = canvas.height;
            var imgData = ctx.getImageData(0, 0, w, h);
            var paletteHex = tbResolvePalette(eff);
            var outArr = tbProcessDitherPixels(imgData.data, w, h, eff, paletteHex);
            var clamped = outArr instanceof Uint8ClampedArray ? outArr : new Uint8ClampedArray(outArr);
            var outImg = new ImageData(clamped, w, h);
            ctx.putImageData(outImg, 0, 0);
            if (typeof canvas.toBlob === 'function') {
              canvas.toBlob(function (blob) {
                var byteHint = blob && blob.size ? blob.size : (w * h * 4);
                var resultUrl;
                if (blob) {
                  resultUrl = URL.createObjectURL(blob);
                } else {
                  resultUrl = canvas.toDataURL('image/png');
                }
                releaseTempCanvas(canvas);
                finish(resultUrl, byteHint);
              }, 'image/png');
            } else {
              var dataUrl = canvas.toDataURL('image/png');
              releaseTempCanvas(canvas);
              finish(dataUrl, dataUrl.length);
            }
          } catch (err) {
            releaseTempCanvas(canvas);
            if (typeof console !== 'undefined' && console.debug) console.debug("[TaleBound] Canvas effect fallback:", err);
            finish(entry ? entry.url : '');
          }
        }

        var safeEntryUrl = entry && tbSanitizeMediaUrl(entry.url, 'image');
        if (safeEntryUrl) {
          var img = new Image();
          img.decoding = 'async';
          img.crossOrigin = 'anonymous';
          img.onload = function () {
            var sw = img.naturalWidth || img.width || 1;
            var sh = img.naturalHeight || img.height || 1;
            var tw = Math.max(1, Math.round(sw / pxSize));
            var th = Math.max(1, Math.round(sh / pxSize));
            if (!isFinite(tw) || !isFinite(th) || tw > 8192 || th > 8192 || tw * th > 16777216) {
              finish(safeEntryUrl);
              return;
            }
            var c = document.createElement('canvas');
            c.width = tw;
            c.height = th;
            var ctx = c.getContext('2d');
            if (!ctx) { releaseTempCanvas(c); finish(safeEntryUrl); return; }
            ctx.imageSmoothingEnabled = !(pixelArt || pxSize > 1);
            ctx.drawImage(img, 0, 0, tw, th);
            processCanvas(c);
          };
          img.onerror = function () { finish(''); };
          img.src = safeEntryUrl;
        } else {
          var bw = Math.max(320, Math.round(Math.min(res.width, 960) / pxSize));
          var bh = Math.max(180, Math.round(Math.min(res.height, 960) / pxSize));
          processCanvas(tbDrawBackdropCanvas(theme.genreId || 'dram', tbSanitizeColor(theme.accentColor, '#E2A86B'), bw, bh));
        }
      }

      function tbFontStack(fontFamily) {
        var clean = tbSanitizeFont(fontFamily);
        var multiScript = '"Noto Sans"';
        if (clean === 'Noto Sans') {
          return '"Noto Sans", sans-serif';
        }
        if (clean === 'Pixelify Sans' || clean === 'Silkscreen') {
          return '"' + clean + '", "Silkscreen", ' + multiScript + ', ui-monospace, monospace';
        }
        if (clean === 'JetBrains Mono' || clean === 'Courier Prime') {
          return '"' + clean + '", ' + multiScript + ', ui-monospace, monospace';
        }
        if (clean === 'Cormorant Garamond' || clean === 'Lora') {
          return '"' + clean + '", Georgia, ' + multiScript + ', serif';
        }
        if (clean === 'ui-monospace' || clean === 'monospace' || clean === 'sans-serif' || clean === 'serif') {
          return clean;
        }
        return '"' + clean + '", ' + multiScript + ', sans-serif';
      }

      function tbGetLangDir(code) {
        if (typeof code !== 'string') return 'ltr';
        var base = code.trim().toLowerCase().replace(/_/g, '-').split('-')[0];
        return /^(ar|ckb|dv|fa|he|iw|ps|sd|ug|ur|yi)$/.test(base) ? 'rtl' : 'ltr';
      }

      function tbApplyBoxStyle(el, borderStyle, borderColor, bgRgba, variant, isAccentOverride) {
        var id = borderStyle;
        if (
          id !== 'pixel-stepped' &&
          id !== 'double-frame' &&
          id !== 'thin-solid' &&
          id !== 'rounded-soft' &&
          id !== 'minimal-flat'
        ) {
          id = 'pixel-stepped';
        }
        var stroke = tbSanitizeColor(borderColor, '#64748b');
        el.style.backgroundColor = tbSanitizeColor(bgRgba, 'rgba(18, 22, 34, 0.88)');
        el.style.borderStyle = 'solid';
        if (id === 'pixel-stepped') {
          var px = variant === 'button' ? Math.max(2, Math.round(2 * unit)) : Math.max(2, Math.round(3 * unit));
          var shadowOff = px * 2;
          el.style.backgroundClip = 'padding-box';
          el.style.borderRadius = '0px';
          el.style.borderWidth = px + 'px';
          el.style.borderColor = stroke;
          el.style.boxShadow =
            'inset 0 0 0 ' + Math.max(1, Math.round(px * 0.65)) + 'px rgba(255,255,255,0.12), ' +
            '0 ' + px + 'px 0 0 ' + stroke + ', ' +
            '0 -' + px + 'px 0 0 ' + stroke + ', ' +
            px + 'px 0 0 0 ' + stroke + ', ' +
            '-' + px + 'px 0 0 0 ' + stroke + ', ' +
            shadowOff + 'px ' + shadowOff + 'px 0 0 rgba(0,0,0,0.55)';
        } else if (id === 'double-frame') {
          var outerPx = variant === 'button' ? Math.max(1, Math.round(1.5 * unit)) : Math.max(2, Math.round(2 * unit));
          var gapPx = variant === 'button' ? Math.max(2, Math.round(2 * unit)) : Math.max(2, Math.round(3 * unit));
          var innerPx = variant === 'button' ? 1 : Math.max(1, Math.round(1.5 * unit));
          el.style.backgroundClip = 'padding-box';
          el.style.borderRadius = variant === 'button' ? '2px' : '3px';
          el.style.borderWidth = outerPx + 'px';
          el.style.borderColor = stroke;
          el.style.boxShadow =
            'inset 0 0 0 ' + gapPx + 'px rgba(7,10,20,0.85), ' +
            'inset 0 0 0 ' + (gapPx + innerPx) + 'px ' + stroke;
        } else if (id === 'thin-solid') {
          var thinPx = Math.max(1, Math.round(1.5 * unit));
          el.style.backgroundClip = '';
          el.style.borderRadius = '4px';
          el.style.borderWidth = thinPx + 'px';
          el.style.borderColor = stroke;
          el.style.boxShadow = 'none';
        } else if (id === 'rounded-soft') {
          var rPx = Math.max(1, Math.round(1.5 * unit));
          var radius = variant === 'button' ? Math.max(8, Math.round(10 * unit)) : Math.max(10, Math.round(14 * unit));
          el.style.backgroundClip = '';
          el.style.borderRadius = radius + 'px';
          el.style.borderWidth = rPx + 'px';
          el.style.borderColor = stroke;
          el.style.boxShadow = '0 12px 28px rgba(0,0,0,0.4)';
        } else {
          var mRad = variant === 'button' ? Math.max(4, Math.round(6 * unit)) : Math.max(4, Math.round(8 * unit));
          el.style.backgroundClip = '';
          el.style.borderRadius = mRad + 'px';
          el.style.borderWidth = '1px';
          el.style.borderColor = isAccentOverride ? stroke : 'transparent';
          el.style.boxShadow = 'none';
        }
      }

      function tbMenuAlignItems(align) {
        if (align === 'left') return 'flex-start';
        if (align === 'right') return 'flex-end';
        return 'center';
      }

      function tbIsHex(val) {
        return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim());
      }

      function tbApplyMenuButtonStyle(el, mm, th, isPrimary) {
        var styleId = mm && mm.buttonBorderStyle;
        if (
          styleId !== 'pixel-stepped' &&
          styleId !== 'sharp-line' &&
          styleId !== 'rounded' &&
          styleId !== 'borderless'
        ) {
          styleId = 'pixel-stepped';
        }
        var rawWidth = mm && typeof mm.buttonBorderWidth === 'number' && !isNaN(mm.buttonBorderWidth)
          ? mm.buttonBorderWidth
          : 2;
        var borderWidth = Math.max(1, Math.min(6, Math.round(rawWidth)));
        var rawRadius = mm && typeof mm.buttonBorderRadius === 'number' && !isNaN(mm.buttonBorderRadius)
          ? mm.buttonBorderRadius
          : 0;
        var borderRadius = Math.max(0, Math.min(24, Math.round(rawRadius)));

        var px = Math.max(1, Math.round(borderWidth * unit));
        var rad = Math.max(0, Math.round(borderRadius * unit));

        var bgHex = tbIsHex(mm && mm.buttonBgColor) ? mm.buttonBgColor.trim() : (th.dialogueBgColor || '#0D1323');
        var bgCss = hexToRgba(bgHex, typeof th.dialogueOpacity === 'number' ? th.dialogueOpacity : 0.9);
        var textHex = tbIsHex(mm && mm.buttonTextColor) ? mm.buttonTextColor.trim() : (th.textColor || '#f1f5f9');
        var borderHex = tbIsHex(mm && mm.buttonBorderColor)
          ? mm.buttonBorderColor.trim()
          : (isPrimary ? (th.accentColor || '#f5b041') : (th.borderColor || '#64748b'));
        var hoverBgHex = tbIsHex(mm && mm.buttonHoverBgColor) ? mm.buttonHoverBgColor.trim() : (th.accentColor || '#f5b041');
        var hoverTextHex = tbIsHex(mm && mm.buttonHoverTextColor) ? mm.buttonHoverTextColor.trim() : '#070A14';
        var hoverBorderHex = tbIsHex(mm && mm.buttonHoverBorderColor) ? mm.buttonHoverBorderColor.trim() : (th.accentColor || '#f5b041');

        el.style.setProperty('--tb-btn-bg', bgCss);
        el.style.setProperty('--tb-btn-fg', textHex);
        el.style.setProperty('--tb-btn-stroke', borderHex);
        el.style.setProperty('--tb-btn-hover-bg', hoverBgHex);
        el.style.setProperty('--tb-btn-hover-fg', hoverTextHex);
        el.style.setProperty('--tb-btn-hover-stroke', hoverBorderHex);

        el.style.borderStyle = 'solid';
        if (styleId === 'pixel-stepped') {
          var shadowOff = Math.max(2, px * 2);
          el.style.backgroundClip = 'padding-box';
          if (rad === 0) {
            el.style.borderRadius = '0px';
            el.style.borderWidth = px + 'px';
            el.style.boxShadow =
              'inset 0 0 0 ' + Math.max(1, Math.round(px * 0.65)) + 'px rgba(255,255,255,0.12), ' +
              '0 ' + px + 'px 0 0 var(--tb-btn-active-stroke, var(--tb-btn-stroke)), ' +
              '0 -' + px + 'px 0 0 var(--tb-btn-active-stroke, var(--tb-btn-stroke)), ' +
              px + 'px 0 0 0 var(--tb-btn-active-stroke, var(--tb-btn-stroke)), ' +
              '-' + px + 'px 0 0 0 var(--tb-btn-active-stroke, var(--tb-btn-stroke)), ' +
              shadowOff + 'px ' + shadowOff + 'px 0 0 rgba(0,0,0,0.55)';
          } else {
            el.style.borderRadius = rad + 'px';
            el.style.borderWidth = px + 'px';
            el.style.boxShadow = shadowOff + 'px ' + shadowOff + 'px 0 0 rgba(0,0,0,0.55)';
          }
        } else if (styleId === 'sharp-line') {
          el.style.backgroundClip = '';
          el.style.borderRadius = rad + 'px';
          el.style.borderWidth = px + 'px';
          el.style.boxShadow = 'none';
        } else if (styleId === 'rounded') {
          el.style.backgroundClip = '';
          el.style.borderRadius = rad + 'px';
          el.style.borderWidth = px + 'px';
          el.style.boxShadow = '0 8px 20px rgba(0,0,0,0.35)';
        } else {
          el.style.backgroundClip = '';
          el.style.borderRadius = rad + 'px';
          el.style.borderWidth = '0px';
          el.style.boxShadow = 'none';
        }
      }
`;
