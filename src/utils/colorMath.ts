export interface RgbColor {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
}

export interface HsvColor {
  h: number; // 0-360
  s: number; // 0-100
  v: number; // 0-100
}

export interface HslColor {
  h: number; // 0-360
  s: number; // 0-100
  l: number; // 0-100
}

export interface ColorPalettePreset {
  id: 'vnDark' | 'warmStory' | 'pastelCozy' | 'neonSciFi' | 'neutrals';
  colors: readonly string[];
}

export const CURATED_COLOR_PALETTES: readonly ColorPalettePreset[] = [
  {
    id: 'vnDark',
    colors: [
      '#111317',
      '#181B20',
      '#242A36',
      '#2E3440',
      '#D99B26',
      '#EAB34B',
      '#ECEFF4',
      '#88C0D0',
    ],
  },
  {
    id: 'warmStory',
    colors: [
      '#1C1510',
      '#2D211A',
      '#5C4033',
      '#8F5B3C',
      '#D48B54',
      '#E8C39E',
      '#F7EDE2',
      '#A63A3A',
    ],
  },
  {
    id: 'pastelCozy',
    colors: [
      '#27263B',
      '#4E8255',
      '#6B65A3',
      '#B85A77',
      '#E5989B',
      '#B5E2FA',
      '#D8F3DC',
      '#FFF3E6',
    ],
  },
  {
    id: 'neonSciFi',
    colors: [
      '#090A14',
      '#1A103D',
      '#3B1E6D',
      '#7B2CBF',
      '#FF006E',
      '#00F5D4',
      '#3A86FF',
      '#FFBE0B',
    ],
  },
  {
    id: 'neutrals',
    colors: [
      '#000000',
      '#1F2937',
      '#374151',
      '#6B7280',
      '#9CA3AF',
      '#D1D5DB',
      '#F3F4F6',
      '#FFFFFF',
    ],
  },
];

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampByte(value: number): number {
  return Math.round(clampNumber(value, 0, 255));
}

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

export function isValidHex(input: string): boolean {
  return normalizeHex(input) !== null;
}

export function safeHex(input: string, fallback = '#181B20'): string {
  return normalizeHex(input) ?? normalizeHex(fallback) ?? '#181B20';
}

export function hexToRgb(hex: string): RgbColor {
  const normalized = safeHex(hex, '#000000').slice(1);
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

export function rgbToHex({r, g, b}: RgbColor): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsv({r, g, b}: RgbColor): HsvColor {
  const rn = clampByte(r) / 255;
  const gn = clampByte(g) / 255;
  const bn = clampByte(b) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (max === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : Math.round((delta / max) * 100);
  const v = Math.round(max * 100);

  return {h, s, v};
}

export function hsvToRgb({h, s, v}: HsvColor): RgbColor {
  const hn = ((Number.isFinite(h) ? h : 0) % 360 + 360) % 360;
  const sn = clampNumber(s, 0, 100) / 100;
  const vn = clampNumber(v, 0, 100) / 100;

  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) {
    r1 = c;
    g1 = x;
  } else if (hn < 120) {
    r1 = x;
    g1 = c;
  } else if (hn < 180) {
    g1 = c;
    b1 = x;
  } else if (hn < 240) {
    g1 = x;
    b1 = c;
  } else if (hn < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: clampByte((r1 + m) * 255),
    g: clampByte((g1 + m) * 255),
    b: clampByte((b1 + m) * 255),
  };
}

export function rgbToHsl({r, g, b}: RgbColor): HslColor {
  const rn = clampByte(r) / 255;
  const gn = clampByte(g) / 255;
  const bn = clampByte(b) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    if (max === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (max === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  return {
    h,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb({h, s, l}: HslColor): RgbColor {
  const hn = ((Number.isFinite(h) ? h : 0) % 360 + 360) % 360;
  const sn = clampNumber(s, 0, 100) / 100;
  const ln = clampNumber(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) {
    r1 = c;
    g1 = x;
  } else if (hn < 120) {
    r1 = x;
    g1 = c;
  } else if (hn < 180) {
    g1 = c;
    b1 = x;
  } else if (hn < 240) {
    g1 = x;
    b1 = c;
  } else if (hn < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: clampByte((r1 + m) * 255),
    g: clampByte((g1 + m) * 255),
    b: clampByte((b1 + m) * 255),
  };
}

export function hexToHsv(hex: string): HsvColor {
  return rgbToHsv(hexToRgb(hex));
}

export function hsvToHex(hsv: HsvColor): string {
  return rgbToHex(hsvToRgb(hsv));
}

export function hexToHsl(hex: string): HslColor {
  return rgbToHsl(hexToRgb(hex));
}

export function hslToHex(hsl: HslColor): string {
  return rgbToHex(hslToRgb(hsl));
}

export function getRelativeLuminance(hex: string): number {
  const {r, g, b} = hexToRgb(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getReadableTextColor(bgHex: string): '#111317' | '#FFFFFF' {
  const darkContrast = getContrastRatio(bgHex, '#111317');
  const lightContrast = getContrastRatio(bgHex, '#FFFFFF');
  return darkContrast >= lightContrast ? '#111317' : '#FFFFFF';
}
