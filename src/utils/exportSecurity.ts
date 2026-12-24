import {ALLOWED_IMPORT_AUDIO_MIMES, ALLOWED_IMPORT_IMAGE_MIMES} from './backupSecurityConfig';
import {normalizeMimeType} from './mediaProcessor';
import {computePureJsSha256FromBytes} from './sha256';

export const ALLOWED_GAME_FONT_FAMILIES: readonly string[] = [
  'Pixelify Sans',
  'Silkscreen',
  'Courier Prime',
  'Cormorant Garamond',
  'Lora',
  'Bricolage Grotesque',
  'Nunito',
  'Plus Jakarta Sans',
  'JetBrains Mono',
  'Chakra Petch',
  'Noto Sans',
  // Safe local / system fallback fonts
  'Georgia',
  'Arial',
  'Verdana',
  'Times New Roman',
  'Courier New',
  'Trebuchet MS',
  'Tahoma',
  'Palatino Linotype',
  'ui-monospace',
  'monospace',
  'sans-serif',
  'serif',
];

const FONT_LOOKUP = new Map<string, string>(
  ALLOWED_GAME_FONT_FAMILIES.map((f) => [f.toLowerCase(), f]),
);

const STRICT_HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const STRICT_RGB_HSL_RE =
  /^(rgb|rgba|hsl|hsla)\(\s*([0-9]{1,3}%?(?:\.[0-9]+)?(?:\s*,\s*|\s+)){2}[0-9]{1,3}%?(?:\.[0-9]+)?(?:\s*[,/]\s*(?:0|1|0?\.[0-9]+|[0-9]{1,3}%))?\s*\)$/i;

const UNSAFE_CSS_CHARS_RE = /[;{}<>\\"'`\r\n\0]|url\s*\(|expression\s*\(|var\s*\(|@import/i;

export function sanitizeCssColor(value: unknown, fallback = '#64748B'): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 64 || UNSAFE_CSS_CHARS_RE.test(trimmed)) {
    return fallback;
  }
  if (trimmed.toLowerCase() === 'transparent') {
    return 'transparent';
  }
  if (STRICT_HEX_COLOR_RE.test(trimmed)) {
    return trimmed;
  }
  if (STRICT_RGB_HSL_RE.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function sanitizeGameFontFamily(
  value: unknown,
  fallback = 'Pixelify Sans',
): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 64 || UNSAFE_CSS_CHARS_RE.test(trimmed)) {
    return fallback;
  }
  const canonical = FONT_LOOKUP.get(trimmed.toLowerCase());
  return canonical ?? fallback;
}

export function isAllowedGameFontFamily(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return FONT_LOOKUP.has(value.trim().toLowerCase());
}

const DATA_URL_HEADER_PREFIX_RE = /^data:([a-zA-Z0-9.+/-]+)(?:;[a-zA-Z0-9=._-]+)*;base64$/i;

function isValidBase64Payload(payload: string): boolean {
  const len = payload.length;
  if (len === 0) return false;
  for (let i = 0; i < len; i += 1) {
    const code = payload.charCodeAt(i);
    const isAlphaNum =
      (code >= 65 && code <= 90) || // A-Z
      (code >= 97 && code <= 122) || // a-z
      (code >= 48 && code <= 57); // 0-9
    if (
      isAlphaNum ||
      code === 43 || // +
      code === 47 || // /
      code === 61 || // =
      code === 32 || // space
      code === 9 || // \t
      code === 10 || // \n
      code === 13 // \r
    ) {
      continue;
    }
    return false;
  }
  return true;
}

/**
 * Checks whether a media URL used in exported HTML/ZIP runtime or player is strictly safe:
 * - Relative `assets/<safe-file>` paths (no traversal, `#`, `?`, quotes, control chars)
 * - `blob:` object URLs created internally by runtime/editor
 * - Allowlisted `data:image/*` (excluding SVG) or `data:audio/*` base64 URIs
 * Never allows `http:`, `https:`, `javascript:`, `vbscript:`, `data:text/html`, or `data:image/svg+xml`.
 */
export const MAX_RUNTIME_MEDIA_DATA_URI_LENGTH = 48 * 1024 * 1024;

export function isSafeRuntimeMediaUrl(
  url: unknown,
  expectedKind?: 'image' | 'audio',
): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed !== url || /[\0\r\n<>'"]/.test(trimmed)) {
    return false;
  }

  if (trimmed.startsWith('assets/')) {
    if (
      trimmed.length > 512 ||
      trimmed.includes('\\') ||
      trimmed.includes('..') ||
      trimmed.includes('?') ||
      trimmed.includes('#') ||
      trimmed.endsWith('/')
    ) {
      return false;
    }
    const rest = trimmed.slice('assets/'.length);
    if (!rest || rest.startsWith('/')) return false;
    const segments = trimmed.split('/');
    return segments.every((seg) => Boolean(seg) && seg !== '.' && seg !== '..');
  }

  if (trimmed.startsWith('blob:')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'blob:') return false;
      if (
        typeof window !== 'undefined' &&
        window.location?.origin &&
        window.location.origin !== 'null'
      ) {
        return parsed.origin === 'null' || parsed.origin === window.location.origin;
      }
      return parsed.origin === 'null' || parsed.origin === '';
    } catch {
      return false;
    }
  }

  if (trimmed.toLowerCase().startsWith('data:')) {
    if (trimmed.length > MAX_RUNTIME_MEDIA_DATA_URI_LENGTH) return false;
    const commaIdx = trimmed.indexOf(',');
    if (commaIdx <= 0 || commaIdx > 256) return false;
    const header = trimmed.slice(0, commaIdx);
    const match = DATA_URL_HEADER_PREFIX_RE.exec(header);
    if (!match) return false;
    const rawMime = match[1].toLowerCase();
    const normMime = normalizeMimeType(rawMime);
    const isImg = ALLOWED_IMPORT_IMAGE_MIMES.has(rawMime) || ALLOWED_IMPORT_IMAGE_MIMES.has(normMime);
    const isAud = ALLOWED_IMPORT_AUDIO_MIMES.has(rawMime) || ALLOWED_IMPORT_AUDIO_MIMES.has(normMime);
    const allowedMime =
      expectedKind === 'image' ? isImg : expectedKind === 'audio' ? isAud : isImg || isAud;
    if (!allowedMime) return false;
    return isValidBase64Payload(trimmed.slice(commaIdx + 1));
  }

  return false;
}

export function sanitizeRuntimeMediaUrl(
  url: unknown,
  expectedKind?: 'image' | 'audio',
): string {
  return isSafeRuntimeMediaUrl(url, expectedKind) ? (url as string) : '';
}

const WINDOWS_RESERVED_BASENAMES = new Set([
  'con',
  'prn',
  'aux',
  'nul',
  'com1',
  'com2',
  'com3',
  'com4',
  'com5',
  'com6',
  'com7',
  'com8',
  'com9',
  'lpt1',
  'lpt2',
  'lpt3',
  'lpt4',
  'lpt5',
  'lpt6',
  'lpt7',
  'lpt8',
  'lpt9',
]);

/**
 * Sanitizes a user-controlled game title into a safe download filename stem
 * while preserving Unicode letters & numbers (including Turkish and Japanese scripts).
 */
export function sanitizeUnicodeDownloadName(title: string, fallback = 'talebound-game'): string {
  const raw = typeof title === 'string' ? title.normalize('NFC') : '';
  let cleaned = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < raw.length ? raw.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        cleaned += raw[i] + raw[i + 1];
        i += 1;
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      continue;
    }
    if (code < 32 || code === 127) continue;
    cleaned += raw[i];
  }

  const normalized = cleaned
    .replace(/[<>:"/\\|?*#%&{}[\]^`~]+/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/\.+$/g, '')
    .replace(/^\.+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

  if (!normalized || WINDOWS_RESERVED_BASENAMES.has(normalized.toLowerCase())) {
    return fallback;
  }
  return normalized;
}

/**
 * Sanitizes an asset base filename for relative `assets/<name>` ZIP URLs.
 * Keeps Unicode letters/digits readable (including Turkish/Japanese), strips URL-breaking
 * characters (`#`, `?`, `%`, quotes, slashes, control chars), and guarantees non-empty ASCII fallback.
 */
export function sanitizeExportZipAssetBase(rawBase: string, fallback = 'asset'): string {
  const nfc = typeof rawBase === 'string' ? rawBase.normalize('NFC') : '';
  let noSurrogate = '';
  for (let i = 0; i < nfc.length; i += 1) {
    const code = nfc.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < nfc.length ? nfc.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        noSurrogate += nfc[i] + nfc[i + 1];
        i += 1;
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      continue;
    }
    if (code < 32 || code === 127) continue;
    noSurrogate += nfc[i];
  }

  const safe = noSurrogate
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  return safe || fallback;
}

export function computeCspSha256Source(textContent: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(textContent);
  const hex = computePureJsSha256FromBytes(bytes);
  let binary = '';
  for (let i = 0; i < hex.length; i += 2) {
    binary += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
  }
  if (typeof btoa === 'function') {
    return `'sha256-${btoa(binary)}'`;
  }
  return `'sha256-${Buffer.from(hex, 'hex').toString('base64')}'`;
}

export interface ExportCspOptions {
  mode: 'single-html' | 'zip-package' | 'pwa-package';
  allowGoogleFonts: boolean;
  inlineStyleShaSource?: string;
  inlineScriptShaSource?: string;
}

export function buildExportCspContent(options: ExportCspOptions): string {
  const isExternalBundle = options.mode === 'zip-package' || options.mode === 'pwa-package';
  const scriptSrc = isExternalBundle
    ? "script-src 'self'"
    : `script-src ${options.inlineScriptShaSource || "'self'"}`;

  const styleParts: string[] = [];
  if (isExternalBundle) {
    styleParts.push("'self'");
  } else if (options.inlineStyleShaSource) {
    styleParts.push(options.inlineStyleShaSource);
  }
  if (options.allowGoogleFonts) {
    styleParts.push('https://fonts.googleapis.com');
  }

  const fontSrc = options.allowGoogleFonts
    ? "font-src 'self' https://fonts.gstatic.com data:"
    : "font-src 'self' data:";

  const imgSrc = "img-src 'self' data: blob:";
  const mediaSrc = "media-src 'self' data: blob:";
  const connectSrc =
    options.mode === 'pwa-package'
      ? options.allowGoogleFonts
        ? "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com"
        : "connect-src 'self'"
      : "connect-src 'none'";
  const workerSrc = options.mode === 'pwa-package' ? "worker-src 'self'" : "worker-src 'none'";

  const directives = [
    "default-src 'none'",
    scriptSrc,
    `style-src ${styleParts.join(' ')}`,
    imgSrc,
    mediaSrc,
    fontSrc,
    connectSrc,
    workerSrc,
    ...(options.mode === 'pwa-package' ? ["manifest-src 'self'"] : []),
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ];

  return directives.join('; ');
}
