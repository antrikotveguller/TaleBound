import {describe, expect, it} from 'vitest';
import {
  alignMenuElements,
  clampMenuZ,
  computeMenuElementCssBox,
  convertRectPxToCoords,
  createDefaultMainMenuLayout,
  MENU_Z_MAX,
  MENU_Z_MIN,
  resolveMenuElementRectPx,
  sanitizeMenuLayout,
  snapValueToGrid,
} from './menuLayout';

describe('menuLayout engine', () => {
  it('clamps Z-order safely and snaps values to configurable grid', () => {
    expect(clampMenuZ(500)).toBe(MENU_Z_MAX);
    expect(clampMenuZ(-500)).toBe(MENU_Z_MIN);
    expect(snapValueToGrid(127, 20, true)).toBe(120);
    expect(snapValueToGrid(131, 20, true)).toBe(140);
    expect(snapValueToGrid(127.34, 20, false)).toBe(127.3);
  });

  it('computes responsive rectangles and distances from 1920x1080 down to 393x852 mobile', () => {
    const el = {
      anchor: 'top-left' as const,
      unit: 'px' as const,
      x: 120,
      y: 80,
      widthPct: 20,
      heightPct: 10,
    };
    const rect = resolveMenuElementRectPx(el, 1920, 1080);
    expect(rect.distanceLeft).toBe(120);
    expect(rect.distanceTop).toBe(80);
    expect(rect.distanceRight).toBe(1920 - 120 - 384);
    expect(rect.distanceBottom).toBe(1080 - 80 - 108);

    const roundTrip = convertRectPxToCoords(el, rect.left, rect.top, 1920, 1080);
    expect(roundTrip).toEqual({x: 120, y: 80});

    const mobile = resolveMenuElementRectPx(
      {anchor: 'bottom-right', unit: 'percent', x: 5, y: 5, widthPct: 30, heightPct: 7},
      393,
      852,
    );
    expect(mobile.width).toBeGreaterThanOrEqual(72);
    expect(mobile.height).toBeGreaterThanOrEqual(28);
    expect(mobile.right).toBeLessThanOrEqual(393 + mobile.width * 0.25);

    // Small percentage element clamped by min-size must round-trip cleanly on both desktop and mobile
    const tinyCentered = {
      anchor: 'center' as const,
      unit: 'percent' as const,
      x: 10,
      y: -15,
      widthPct: 5,
      heightPct: 3.5,
    };
    const desktopRect = resolveMenuElementRectPx(tinyCentered, 1920, 1080);
    expect(
      convertRectPxToCoords(tinyCentered, desktopRect.left, desktopRect.top, 1920, 1080),
    ).toEqual({x: 10, y: -15});

    const mobileTinyRect = resolveMenuElementRectPx(tinyCentered, 393, 852);
    const mobileRoundTrip = convertRectPxToCoords(
      tinyCentered,
      mobileTinyRect.left,
      mobileTinyRect.top,
      393,
      852,
    );
    expect(mobileRoundTrip.x).toBeCloseTo(10, 0);
    expect(mobileRoundTrip.y).toBeCloseTo(-15, 0);
  });

  it('aligns and distributes multiple selected menu elements and ignores locked ones', () => {
    const items = [
      {id: 'a', kind: 'custom' as const, label: 'A', anchor: 'top-left' as const, unit: 'px' as const, x: 40, y: 100, z: 1, widthPct: 10, heightPct: 10, visible: true, locked: false},
      {id: 'b', kind: 'custom' as const, label: 'B', anchor: 'top-left' as const, unit: 'px' as const, x: 240, y: 140, z: 2, widthPct: 10, heightPct: 10, visible: true, locked: false},
      {id: 'c', kind: 'custom' as const, label: 'C', anchor: 'top-left' as const, unit: 'px' as const, x: 600, y: 200, z: 3, widthPct: 10, heightPct: 10, visible: true, locked: false},
      {id: 'locked', kind: 'custom' as const, label: 'L', anchor: 'top-left' as const, unit: 'px' as const, x: 500, y: 300, z: 4, widthPct: 10, heightPct: 10, visible: true, locked: true},
    ];
    const aligned = alignMenuElements(items, ['a', 'b', 'c', 'locked'], 'center-y', 1000, 500);
    expect(aligned[3].y).toBe(300);

    const distributed = alignMenuElements(items, ['a', 'b', 'c'], 'distribute-x', 1000, 500);
    expect(distributed[1].x).toBe(320);

    const box = computeMenuElementCssBox(createDefaultMainMenuLayout().elements[3], 1920, 1080);
    expect(box.position).toBe('absolute');
    expect(box.zIndex).toBe(20);
  });

  it('sanitizes untrusted layout payloads safely', () => {
    const clean = sanitizeMenuLayout({
      enabled: true,
      gridSizePx: 2,
      elements: [
        {id: 'constructor', kind: 'custom', x: 0, y: 0, z: 0, widthPct: 10, heightPct: 10},
        {id: 'play', kind: 'play', x: 0, y: 0, z: -999, widthPct: 1, heightPct: 200, visible: true},
      ],
    });
    expect(clean.gridSizePx).toBe(4);
    expect(clean.elements).toHaveLength(1);
    expect(clean.elements[0].z).toBe(MENU_Z_MIN);
    expect(clean.elements[0].widthPct).toBe(4);
    expect(clean.elements[0].heightPct).toBe(100);
  });
});
