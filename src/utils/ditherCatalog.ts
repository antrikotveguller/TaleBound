import {
  DitherAlgorithm,
  DitherPaletteId,
  DitherPresetId,
  GenreId,
  VisualEffectConfig,
} from '../types/project';

export interface DitherAlgorithmMeta {
  id: DitherAlgorithm;
  category: 'none' | 'ordered' | 'error-diffusion' | 'stylized';
  supportsSerpentine: boolean;
}

export const DITHER_ALGORITHMS: DitherAlgorithmMeta[] = [
  {id: 'none', category: 'none', supportsSerpentine: false},
  {id: 'bayer2x2', category: 'ordered', supportsSerpentine: false},
  {id: 'bayer4x4', category: 'ordered', supportsSerpentine: false},
  {id: 'bayer8x8', category: 'ordered', supportsSerpentine: false},
  {id: 'bayer16x16', category: 'ordered', supportsSerpentine: false},
  {id: 'clustered-dot', category: 'ordered', supportsSerpentine: false},
  {id: 'blue-noise', category: 'ordered', supportsSerpentine: false},
  {id: 'floyd-steinberg', category: 'error-diffusion', supportsSerpentine: true},
  {id: 'atkinson', category: 'error-diffusion', supportsSerpentine: true},
  {id: 'jarvis-judice-ninke', category: 'error-diffusion', supportsSerpentine: true},
  {id: 'stucki', category: 'error-diffusion', supportsSerpentine: true},
  {id: 'sierra', category: 'error-diffusion', supportsSerpentine: true},
  {id: 'sierra-lite', category: 'error-diffusion', supportsSerpentine: true},
  {id: 'scanline-dither', category: 'stylized', supportsSerpentine: false},
  {id: 'random-grain', category: 'stylized', supportsSerpentine: false},
];

export interface DitherPaletteMeta {
  id: DitherPaletteId;
  colors: string[];
}

export const DITHER_PALETTES: DitherPaletteMeta[] = [
  {id: 'original-rgb', colors: []},
  {id: 'mono-1bit', colors: ['#111827', '#F8FAFC']},
  {id: 'gameboy-olive', colors: ['#0F380F', '#306230', '#8BAC0F', '#9BBC0F']},
  {id: 'gameboy-pocket', colors: ['#1B1E19', '#52574C', '#939A87', '#CAD2BD']},
  {id: 'cga-cyan-magenta', colors: ['#000000', '#55FFFF', '#FF55FF', '#FFFFFF']},
  {id: 'cga-warm', colors: ['#000000', '#55FF55', '#FF5555', '#FFFF55']},
  {
    id: 'c64',
    colors: [
      '#000000',
      '#FFFFFF',
      '#880000',
      '#AAFFEE',
      '#CC44CC',
      '#00CC55',
      '#0000AA',
      '#EEEE77',
      '#DD8855',
      '#664400',
      '#FF7777',
      '#333333',
      '#777777',
      '#AAFF66',
      '#0088FF',
      '#BBBBBB',
    ],
  },
  {
    id: 'nes',
    colors: [
      '#000000',
      '#545454',
      '#A8A8A8',
      '#FFFFFF',
      '#001E74',
      '#084C9E',
      '#3CBCFC',
      '#A4E4FC',
      '#44009C',
      '#9878F8',
      '#B80070',
      '#F85898',
      '#881400',
      '#F83800',
      '#FCA044',
      '#F8D878',
      '#007800',
      '#00A844',
      '#58D854',
      '#B8F818',
    ],
  },
  {
    id: 'pico8',
    colors: [
      '#000000',
      '#1D2B53',
      '#7E2553',
      '#008751',
      '#AB5236',
      '#5F574F',
      '#C2C3C7',
      '#FFF1E8',
      '#FF004D',
      '#FFA300',
      '#FFEC27',
      '#00E436',
      '#29ADFF',
      '#83769C',
      '#FF77A8',
      '#FFCCAA',
    ],
  },
  {
    id: 'zx-spectrum',
    colors: [
      '#000000',
      '#0000D7',
      '#D70000',
      '#D700D7',
      '#00D700',
      '#00D7D7',
      '#D7D700',
      '#D7D7D7',
      '#0000FF',
      '#FF0000',
      '#FF00FF',
      '#00FF00',
      '#00FFFF',
      '#FFFF00',
      '#FFFFFF',
    ],
  },
  {id: 'mac-1bit', colors: ['#111111', '#F4F4EE']},
  {id: 'amber-crt', colors: ['#140B02', '#522905', '#A8550A', '#F59E0B', '#FDE68A']},
  {id: 'green-terminal', colors: ['#041208', '#0D3B1A', '#1B8A3C', '#4ADE80', '#BBF7D0']},
  {id: 'sepia-noir', colors: ['#1C140E', '#473323', '#7D5C40', '#B6906A', '#E8D5B7']},
  {
    id: 'cyberpunk-neon',
    colors: ['#070716', '#21113D', '#6D1D7B', '#E11D8F', '#22D3EE', '#A5F3FC', '#FDE047'],
  },
  {
    id: 'horror-blood-ash',
    colors: ['#0A0608', '#261317', '#5E1118', '#9F1239', '#6B7280', '#D1D5DB', '#F3F4F6'],
  },
  {id: 'custom', colors: ['#0F172A', '#475569', '#94A3B8', '#F8FAFC']},
];

export const DEFAULT_CUSTOM_PALETTE: string[] = ['#0F172A', '#334155', '#94A3B8', '#F8FAFC'];

export const DEFAULT_VISUAL_EFFECT: VisualEffectConfig = {
  algorithm: 'none',
  paletteId: 'original-rgb',
  rgbLevels: 64,
  inkColor: '#111827',
  paperColor: '#F8FAFC',
  customPalette: [...DEFAULT_CUSTOM_PALETTE],
  pixelSize: 1,
  ditherStrength: 100,
  serpentine: true,
  brightness: 0,
  contrast: 0,
  gamma: 1,
  saturation: 0,
  thresholdBias: 0,
  alphaCutout: 0,
  scanlineIntensity: 0,
  scanlineSpacing: 4,
  chromaticShift: 0,
  vignetteIntensity: 0,
  filmGrain: 0,
};

export function createDefaultVisualEffect(): VisualEffectConfig {
  return {
    ...DEFAULT_VISUAL_EFFECT,
    customPalette: [...DEFAULT_CUSTOM_PALETTE],
  };
}

export function cloneVisualEffect(effect?: VisualEffectConfig): VisualEffectConfig {
  if (!effect) return createDefaultVisualEffect();
  return {
    ...effect,
    customPalette: [...(effect.customPalette ?? DEFAULT_CUSTOM_PALETTE)],
  };
}

const VALID_ALGORITHMS = new Set<string>(DITHER_ALGORITHMS.map((a) => a.id));
const VALID_PALETTES = new Set<string>(DITHER_PALETTES.map((p) => p.id));

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function sanitizeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim())) {
    return val.trim().toUpperCase();
  }
  return fallback;
}

/**
 * Type-safe entry point for normalizing untrusted/serialized visual effect payloads
 * (e.g., from IndexedDB or imported project backups) without unsafe type casts.
 */
export function normalizeVisualEffectFromUnknown(raw: unknown): VisualEffectConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createDefaultVisualEffect();
  }
  return normalizeVisualEffect(raw as Partial<VisualEffectConfig>);
}

export function normalizeVisualEffect(raw?: Partial<VisualEffectConfig> | null): VisualEffectConfig {
  if (!raw || typeof raw !== 'object') {
    return createDefaultVisualEffect();
  }

  const customList = Array.isArray(raw.customPalette)
    ? raw.customPalette
        .filter((c): c is string => typeof c === 'string' && /^#[0-9A-Fa-f]{6}$/.test(c.trim()))
        .slice(0, 16)
        .map((c) => c.trim().toUpperCase())
    : [...DEFAULT_CUSTOM_PALETTE];

  return {
    algorithm:
      typeof raw.algorithm === 'string' && VALID_ALGORITHMS.has(raw.algorithm)
        ? (raw.algorithm as DitherAlgorithm)
        : DEFAULT_VISUAL_EFFECT.algorithm,
    paletteId:
      typeof raw.paletteId === 'string' && VALID_PALETTES.has(raw.paletteId)
        ? (raw.paletteId as DitherPaletteId)
        : DEFAULT_VISUAL_EFFECT.paletteId,
    rgbLevels: Math.round(clampNum(raw.rgbLevels, 2, 64, DEFAULT_VISUAL_EFFECT.rgbLevels)),
    inkColor: sanitizeHex(raw.inkColor, DEFAULT_VISUAL_EFFECT.inkColor),
    paperColor: sanitizeHex(raw.paperColor, DEFAULT_VISUAL_EFFECT.paperColor),
    customPalette: customList.length > 0 ? customList : [...DEFAULT_CUSTOM_PALETTE],
    pixelSize: Math.round(clampNum(raw.pixelSize, 1, 16, DEFAULT_VISUAL_EFFECT.pixelSize)),
    ditherStrength: Math.round(
      clampNum(raw.ditherStrength, 0, 150, DEFAULT_VISUAL_EFFECT.ditherStrength),
    ),
    serpentine:
      typeof raw.serpentine === 'boolean' ? raw.serpentine : DEFAULT_VISUAL_EFFECT.serpentine,
    brightness: Math.round(clampNum(raw.brightness, -100, 100, DEFAULT_VISUAL_EFFECT.brightness)),
    contrast: Math.round(clampNum(raw.contrast, -100, 100, DEFAULT_VISUAL_EFFECT.contrast)),
    gamma: Number(clampNum(raw.gamma, 0.3, 2.5, DEFAULT_VISUAL_EFFECT.gamma).toFixed(2)),
    saturation: Math.round(clampNum(raw.saturation, -100, 100, DEFAULT_VISUAL_EFFECT.saturation)),
    thresholdBias: Math.round(
      clampNum(raw.thresholdBias, -128, 128, DEFAULT_VISUAL_EFFECT.thresholdBias),
    ),
    alphaCutout: Math.round(clampNum(raw.alphaCutout, 0, 255, DEFAULT_VISUAL_EFFECT.alphaCutout)),
    scanlineIntensity: Math.round(
      clampNum(raw.scanlineIntensity, 0, 100, DEFAULT_VISUAL_EFFECT.scanlineIntensity),
    ),
    scanlineSpacing: Math.round(
      clampNum(raw.scanlineSpacing, 2, 8, DEFAULT_VISUAL_EFFECT.scanlineSpacing),
    ),
    chromaticShift: Math.round(
      clampNum(raw.chromaticShift, 0, 12, DEFAULT_VISUAL_EFFECT.chromaticShift),
    ),
    vignetteIntensity: Math.round(
      clampNum(raw.vignetteIntensity, 0, 100, DEFAULT_VISUAL_EFFECT.vignetteIntensity),
    ),
    filmGrain: Math.round(clampNum(raw.filmGrain, 0, 100, DEFAULT_VISUAL_EFFECT.filmGrain)),
  };
}

export function isVisualEffectActive(effect?: VisualEffectConfig | null): boolean {
  if (!effect) return false;
  const e = normalizeVisualEffect(effect);
  if (e.algorithm !== 'none') return true;
  if (e.paletteId !== 'original-rgb') return true;
  if (e.rgbLevels < 64) return true;
  if (e.pixelSize > 1) return true;
  if (e.brightness !== 0 || e.contrast !== 0) return true;
  if (Math.abs(e.gamma - 1) > 0.01) return true;
  if (e.saturation !== 0 || e.thresholdBias !== 0) return true;
  if (e.alphaCutout > 0) return true;
  if (
    e.scanlineIntensity > 0 ||
    e.chromaticShift > 0 ||
    e.vignetteIntensity > 0 ||
    e.filmGrain > 0
  ) {
    return true;
  }
  return false;
}

export function serializeVisualEffect(effect?: VisualEffectConfig | null): string {
  const e = normalizeVisualEffect(effect);
  return JSON.stringify(e);
}

export function resolvePaletteColors(effect: VisualEffectConfig): string[] {
  if (effect.paletteId === 'original-rgb') return [];
  if (effect.paletteId === 'mono-1bit') {
    return [effect.inkColor, effect.paperColor];
  }
  if (effect.paletteId === 'custom') {
    return effect.customPalette.length > 0 ? effect.customPalette : [...DEFAULT_CUSTOM_PALETTE];
  }
  const found = DITHER_PALETTES.find((p) => p.id === effect.paletteId);
  return found ? [...found.colors] : [];
}

export interface DitherPresetSpec {
  id: DitherPresetId;
  genreId: GenreId;
  swatchColors: string[];
  config: VisualEffectConfig;
}

export const DITHER_PRESETS: DitherPresetSpec[] = [
  {
    id: 'horror-1bit-nightmare',
    genreId: 'korku',
    swatchColors: ['#09070A', '#E8E3DC', '#DC2626'],
    config: {
      ...DEFAULT_VISUAL_EFFECT,
      algorithm: 'atkinson',
      paletteId: 'mono-1bit',
      inkColor: '#0A070A',
      paperColor: '#E8E1D9',
      pixelSize: 2,
      ditherStrength: 105,
      serpentine: true,
      contrast: 18,
      brightness: -6,
      alphaCutout: 24,
      vignetteIntensity: 48,
      filmGrain: 18,
    },
  },
  {
    id: 'horror-blood-ash',
    genreId: 'korku',
    swatchColors: ['#0A0608', '#9F1239', '#D1D5DB'],
    config: {
      ...DEFAULT_VISUAL_EFFECT,
      algorithm: 'floyd-steinberg',
      paletteId: 'horror-blood-ash',
      pixelSize: 2,
      ditherStrength: 100,
      serpentine: true,
      contrast: 14,
      alphaCutout: 24,
      chromaticShift: 2,
      scanlineIntensity: 24,
      scanlineSpacing: 3,
      vignetteIntensity: 42,
    },
  },
  {
    id: 'comedy-gameboy',
    genreId: 'komedi',
    swatchColors: ['#0F380F', '#306230', '#8BAC0F', '#9BBC0F'],
    config: {
      ...DEFAULT_VISUAL_EFFECT,
      algorithm: 'bayer4x4',
      paletteId: 'gameboy-olive',
      pixelSize: 3,
      ditherStrength: 95,
      contrast: 10,
      alphaCutout: 30,
    },
  },
  {
    id: 'comedy-dos-cga',
    genreId: 'komedi',
    swatchColors: ['#000000', '#55FFFF', '#FF55FF', '#FFFFFF'],
    config: {
      ...DEFAULT_VISUAL_EFFECT,
      algorithm: 'bayer8x8',
      paletteId: 'cga-cyan-magenta',
      pixelSize: 3,
      ditherStrength: 100,
      contrast: 12,
      alphaCutout: 30,
    },
  },
  {
    id: 'drama-atkinson-newsprint',
    genreId: 'dram',
    swatchColors: ['#1C140E', '#7D5C40', '#E8D5B7'],
    config: {
      ...DEFAULT_VISUAL_EFFECT,
      algorithm: 'atkinson',
      paletteId: 'mono-1bit',
      inkColor: '#1E1A16',
      paperColor: '#ECE4D6',
      pixelSize: 1,
      ditherStrength: 95,
      serpentine: true,
      contrast: 10,
      alphaCutout: 20,
      vignetteIntensity: 28,
      filmGrain: 14,
    },
  },
  {
    id: 'drama-sepia-memory',
    genreId: 'dram',
    swatchColors: ['#1C140E', '#473323', '#B6906A', '#E8D5B7'],
    config: {
      ...DEFAULT_VISUAL_EFFECT,
      algorithm: 'blue-noise',
      paletteId: 'sepia-noir',
      pixelSize: 1,
      ditherStrength: 90,
      saturation: -18,
      alphaCutout: 18,
      vignetteIntensity: 36,
      filmGrain: 22,
    },
  },
  {
    id: 'scifi-green-terminal',
    genreId: 'bilim-kurgu',
    swatchColors: ['#041208', '#0D3B1A', '#4ADE80'],
    config: {
      ...DEFAULT_VISUAL_EFFECT,
      algorithm: 'scanline-dither',
      paletteId: 'green-terminal',
      pixelSize: 2,
      ditherStrength: 100,
      contrast: 16,
      alphaCutout: 24,
      scanlineIntensity: 38,
      scanlineSpacing: 3,
      chromaticShift: 1,
      vignetteIntensity: 30,
    },
  },
  {
    id: 'scifi-cyber-halftone',
    genreId: 'bilim-kurgu',
    swatchColors: ['#070716', '#E11D8F', '#22D3EE', '#FDE047'],
    config: {
      ...DEFAULT_VISUAL_EFFECT,
      algorithm: 'clustered-dot',
      paletteId: 'cyberpunk-neon',
      pixelSize: 2,
      ditherStrength: 105,
      saturation: 15,
      contrast: 12,
      alphaCutout: 24,
      chromaticShift: 3,
      scanlineIntensity: 28,
      scanlineSpacing: 4,
    },
  },
];

export const GENRE_RETRO_PRESET_MAP: Record<GenreId, DitherPresetId> = {
  korku: 'horror-blood-ash',
  komedi: 'comedy-gameboy',
  dram: 'drama-sepia-memory',
  'bilim-kurgu': 'scifi-green-terminal',
};

export function getDitherPreset(presetId: DitherPresetId): DitherPresetSpec {
  return DITHER_PRESETS.find((p) => p.id === presetId) ?? DITHER_PRESETS[0];
}
