import {describe, expect, it} from 'vitest';
import {
  CURATED_COLOR_PALETTES,
  getContrastRatio,
  getReadableTextColor,
  hexToHsl,
  hexToHsv,
  hexToRgb,
  hslToHex,
  hslToRgb,
  hsvToHex,
  hsvToRgb,
  isValidHex,
  normalizeHex,
  rgbToHex,
  safeHex,
} from './colorMath';

describe('colorMath utilities', () => {
  it('normalizes 3-digit and 6-digit hex strings with or without #', () => {
    expect(normalizeHex('#abc')).toBe('#AABBCC');
    expect(normalizeHex('f0a')).toBe('#FF00AA');
    expect(normalizeHex('d99b26')).toBe('#D99B26');
    expect(normalizeHex('  #123456  ')).toBe('#123456');
    expect(normalizeHex('#12345')).toBeNull();
    expect(normalizeHex('#GGGGGG')).toBeNull();
    expect(normalizeHex('')).toBeNull();
    expect(isValidHex('#fff')).toBe(true);
    expect(isValidHex('nope')).toBe(false);
    expect(safeHex('invalid', '#223344')).toBe('#223344');
  });

  it('converts accurately between HEX, RGB, HSV, and HSL', () => {
    expect(hexToRgb('#FF0000')).toEqual({r: 255, g: 0, b: 0});
    expect(rgbToHex({r: 217, g: 155, b: 38})).toBe('#D99B26');

    expect(hexToHsv('#FF0000')).toEqual({h: 0, s: 100, v: 100});
    expect(hexToHsv('#00FF00')).toEqual({h: 120, s: 100, v: 100});
    expect(hexToHsv('#0000FF')).toEqual({h: 240, s: 100, v: 100});
    expect(hsvToHex({h: 120, s: 100, v: 100})).toBe('#00FF00');
    expect(hsvToRgb({h: -60, s: 100, v: 100})).toEqual({r: 255, g: 0, b: 255});

    expect(hexToHsl('#FF0000')).toEqual({h: 0, s: 100, l: 50});
    expect(hslToHex({h: 240, s: 100, l: 50})).toBe('#0000FF');
    expect(hslToRgb({h: 0, s: 0, l: 0})).toEqual({r: 0, g: 0, b: 0});
    expect(hslToRgb({h: 0, s: 0, l: 100})).toEqual({r: 255, g: 255, b: 255});

    // Round-trip accent color close match
    const hsv = hexToHsv('#D99B26');
    const roundRgb = hsvToRgb(hsv);
    expect(Math.abs(roundRgb.r - 217)).toBeLessThanOrEqual(4);
    expect(Math.abs(roundRgb.g - 155)).toBeLessThanOrEqual(4);
    expect(Math.abs(roundRgb.b - 38)).toBeLessThanOrEqual(4);
  });

  it('computes contrast ratios and readable text colors accurately', () => {
    expect(getContrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(getContrastRatio('#181B20', '#181B20')).toBeCloseTo(1, 1);
    expect(getReadableTextColor('#FFFFFF')).toBe('#111317');
    expect(getReadableTextColor('#111317')).toBe('#FFFFFF');
    expect(getReadableTextColor('#D99B26')).toBe('#111317');
  });

  it('contains only valid uppercase 6-digit hex swatches across curated palettes', () => {
    expect(CURATED_COLOR_PALETTES.length).toBeGreaterThanOrEqual(5);
    for (const palette of CURATED_COLOR_PALETTES) {
      expect(palette.colors.length).toBeGreaterThanOrEqual(8);
      for (const hex of palette.colors) {
        expect(hex).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });
});
