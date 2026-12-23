import assert from 'node:assert/strict';
import test from 'node:test';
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

test('clampMenuZ keeps Z-order safely within [-100, 100]', () => {
  assert.equal(clampMenuZ(500), MENU_Z_MAX);
  assert.equal(clampMenuZ(-500), MENU_Z_MIN);
  assert.equal(clampMenuZ(14.6), 15);
  assert.equal(clampMenuZ(NaN, 7), 7);
});

test('snapValueToGrid snaps cleanly when enabled and preserves precision when disabled', () => {
  assert.equal(snapValueToGrid(127, 20, true), 120);
  assert.equal(snapValueToGrid(131, 20, true), 140);
  assert.equal(snapValueToGrid(127.34, 20, false), 127.3);
});

test('resolveMenuElementRectPx and convertRectPxToCoords round-trip across anchors and units', () => {
  const topLeftEl = {
    anchor: 'top-left' as const,
    unit: 'px' as const,
    x: 120,
    y: 80,
    widthPct: 20,
    heightPct: 10,
  };
  const rect = resolveMenuElementRectPx(topLeftEl, 1920, 1080);
  assert.equal(rect.distanceLeft, 120);
  assert.equal(rect.distanceTop, 80);
  assert.equal(rect.width, 384);
  assert.equal(rect.height, 108);

  const back = convertRectPxToCoords(topLeftEl, rect.left, rect.top, 1920, 1080);
  assert.equal(back.x, 120);
  assert.equal(back.y, 80);

  const centerPctEl = {
    anchor: 'center' as const,
    unit: 'percent' as const,
    x: 0,
    y: 0,
    widthPct: 26,
    heightPct: 8,
  };
  const mobileRect = resolveMenuElementRectPx(centerPctEl, 393, 852);
  assert.ok(mobileRect.left >= -mobileRect.width * 0.25);
  assert.ok(mobileRect.right <= 393 + mobileRect.width * 0.25);
  assert.ok(mobileRect.height >= 28);
});

test('computeMenuElementCssBox outputs percentage bounds and clamped zIndex', () => {
  const layout = createDefaultMainMenuLayout();
  const playEl = layout.elements.find((el) => el.id === 'play')!;
  const box = computeMenuElementCssBox({...playEl, z: 250}, 1920, 1080);
  assert.equal(box.position, 'absolute');
  assert.ok(box.left.endsWith('%'));
  assert.ok(box.top.endsWith('%'));
  assert.ok(box.width.endsWith('%'));
  assert.ok(box.height.endsWith('%'));
  assert.equal(box.zIndex, MENU_Z_MAX);
});

test('alignMenuElements aligns and distributes multiple unlocked elements', () => {
  const base = [
    {id: 'a', kind: 'custom' as const, label: 'A', anchor: 'top-left' as const, unit: 'px' as const, x: 40, y: 100, z: 1, widthPct: 10, heightPct: 10, visible: true, locked: false},
    {id: 'b', kind: 'custom' as const, label: 'B', anchor: 'top-left' as const, unit: 'px' as const, x: 240, y: 140, z: 2, widthPct: 10, heightPct: 10, visible: true, locked: false},
    {id: 'c', kind: 'custom' as const, label: 'C', anchor: 'top-left' as const, unit: 'px' as const, x: 600, y: 200, z: 3, widthPct: 10, heightPct: 10, visible: true, locked: false},
  ];
  const alignedTop = alignMenuElements(base, ['a', 'b', 'c'], 'top', 1000, 500);
  assert.equal(alignedTop[0].y, 100);
  assert.equal(alignedTop[1].y, 100);
  assert.equal(alignedTop[2].y, 100);

  const distX = alignMenuElements(base, ['a', 'b', 'c'], 'distribute-x', 1000, 500);
  assert.equal(distX[0].x, 40);
  assert.equal(distX[2].x, 600);
  assert.equal(distX[1].x, 320);
});

test('sanitizeMenuLayout drops forbidden keys and deduplicates ids', () => {
  const cleaned = sanitizeMenuLayout({
    enabled: true,
    gridSizePx: 999,
    elements: [
      {id: '__proto__', kind: 'custom', x: 0, y: 0, z: 1, widthPct: 10, heightPct: 10},
      {id: 'play', kind: 'play', x: 10, y: 20, z: 500, widthPct: 30, heightPct: 8, visible: true},
      {id: 'play', kind: 'play', x: 99, y: 99, z: 1, widthPct: 30, heightPct: 8, visible: true},
    ],
  });
  assert.equal(cleaned.enabled, true);
  assert.equal(cleaned.gridSizePx, 200);
  assert.equal(cleaned.elements.length, 1);
  assert.equal(cleaned.elements[0].id, 'play');
  assert.equal(cleaned.elements[0].z, 100);
});
