import type {
  MainMenuLayoutConfig,
  MenuAnchor,
  MenuCoordUnit,
  MenuElementKind,
  MenuElementLayout,
} from '../types/project';

export const MENU_Z_MIN = -100;
export const MENU_Z_MAX = 100;
export const MENU_GRID_STEPS = [8, 10, 16, 20, 25, 40, 50] as const;

export const MENU_ANCHORS: readonly MenuAnchor[] = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

export const MENU_COORD_UNITS: readonly MenuCoordUnit[] = ['percent', 'px', 'center'];

export const BUILT_IN_MENU_ELEMENT_IDS = [
  'logo',
  'title',
  'subtitle',
  'play',
  'continue',
  'new-game',
  'load',
  'save',
  'gallery',
  'settings',
  'about',
  'quit',
] as const;

export type BuiltInMenuElementId = (typeof BUILT_IN_MENU_ELEMENT_IDS)[number];

export function clampMenuZ(value: unknown, fallback = 10): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(MENU_Z_MIN, Math.min(MENU_Z_MAX, Math.round(num)));
}

export function clampMenuDim(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num * 100) / 100));
}

export function snapValueToGrid(value: number, gridSize: number, enabled: boolean): number {
  if (!enabled || !Number.isFinite(gridSize) || gridSize <= 0) {
    return Math.round(value * 10) / 10;
  }
  return Math.round(value / gridSize) * gridSize;
}

export function isValidMenuAnchor(raw: unknown): raw is MenuAnchor {
  return typeof raw === 'string' && (MENU_ANCHORS as readonly string[]).includes(raw);
}

export function isValidMenuCoordUnit(raw: unknown): raw is MenuCoordUnit {
  return typeof raw === 'string' && (MENU_COORD_UNITS as readonly string[]).includes(raw);
}

export function isValidMenuElementKind(raw: unknown): raw is MenuElementKind {
  return (
    raw === 'logo' ||
    raw === 'title' ||
    raw === 'subtitle' ||
    raw === 'play' ||
    raw === 'continue' ||
    raw === 'new-game' ||
    raw === 'load' ||
    raw === 'save' ||
    raw === 'settings' ||
    raw === 'gallery' ||
    raw === 'about' ||
    raw === 'quit' ||
    raw === 'custom'
  );
}

export function createDefaultMenuElements(): MenuElementLayout[] {
  return [
    {
      id: 'logo',
      kind: 'logo',
      label: '',
      anchor: 'top-center',
      unit: 'percent',
      x: 0,
      y: 10,
      z: 10,
      widthPct: 16,
      heightPct: 14,
      visible: false,
      locked: false,
    },
    {
      id: 'title',
      kind: 'title',
      label: '',
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: -24,
      z: 12,
      widthPct: 72,
      heightPct: 14,
      visible: true,
      locked: false,
    },
    {
      id: 'subtitle',
      kind: 'subtitle',
      label: '',
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: -11,
      z: 11,
      widthPct: 62,
      heightPct: 8,
      visible: true,
      locked: false,
    },
    {
      id: 'play',
      kind: 'play',
      label: '',
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: 2,
      z: 20,
      widthPct: 26,
      heightPct: 7.5,
      visible: true,
      locked: false,
    },
    {
      id: 'continue',
      kind: 'continue',
      label: '',
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: 11,
      z: 19,
      widthPct: 26,
      heightPct: 7,
      visible: true,
      locked: false,
    },
    {
      id: 'new-game',
      kind: 'new-game',
      label: '',
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: 19.5,
      z: 18,
      widthPct: 26,
      heightPct: 7,
      visible: false,
      locked: false,
    },
    {
      id: 'load',
      kind: 'load',
      label: '',
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: 20,
      z: 17,
      widthPct: 26,
      heightPct: 7,
      visible: true,
      locked: false,
    },
    {
      id: 'settings',
      kind: 'settings',
      label: '',
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: 29,
      z: 16,
      widthPct: 26,
      heightPct: 7,
      visible: true,
      locked: false,
    },
    {
      id: 'gallery',
      kind: 'gallery',
      label: '',
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: 38,
      z: 15,
      widthPct: 26,
      heightPct: 7,
      visible: false,
      locked: false,
    },
    {
      id: 'about',
      kind: 'about',
      label: '',
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: 38,
      z: 14,
      widthPct: 26,
      heightPct: 7,
      visible: true,
      locked: false,
    },
    {
      id: 'quit',
      kind: 'quit',
      label: '',
      anchor: 'bottom-right',
      unit: 'percent',
      x: 3,
      y: 4,
      z: 13,
      widthPct: 16,
      heightPct: 6.5,
      visible: false,
      locked: false,
    },
  ];
}

export function createDefaultMainMenuLayout(): MainMenuLayoutConfig {
  return {
    enabled: false,
    snapToGrid: true,
    gridSizePx: 20,
    showGrid: true,
    showRulers: true,
    showGuides: true,
    elements: createDefaultMenuElements(),
  };
}

export function sanitizeMenuElementLayout(
  raw: unknown,
  fallbackIndex = 0,
): MenuElementLayout | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id.trim().slice(0, 64) : '';
  if (!id || id === '__proto__' || id === 'constructor' || id === 'prototype') return null;

  const kind: MenuElementKind = isValidMenuElementKind(r.kind) ? r.kind : 'custom';
  const anchor: MenuAnchor = isValidMenuAnchor(r.anchor) ? r.anchor : 'center';
  const unit: MenuCoordUnit = isValidMenuCoordUnit(r.unit) ? r.unit : 'percent';
  const maxOffset = unit === 'px' ? 4000 : 100;

  return {
    id,
    kind,
    label: typeof r.label === 'string' ? r.label.slice(0, 120) : '',
    anchor,
    unit,
    x: clampMenuDim(r.x, -maxOffset, maxOffset, 0),
    y: clampMenuDim(r.y, -maxOffset, maxOffset, 0),
    z: clampMenuZ(r.z, 10 + fallbackIndex),
    widthPct: clampMenuDim(r.widthPct, 4, 100, 26),
    heightPct: clampMenuDim(r.heightPct, 3, 100, 7.5),
    visible: typeof r.visible === 'boolean' ? r.visible : true,
    locked: Boolean(r.locked),
    action:
      r.action === 'play' ||
      r.action === 'continue' ||
      r.action === 'new-game' ||
      r.action === 'load' ||
      r.action === 'save' ||
      r.action === 'settings' ||
      r.action === 'gallery' ||
      r.action === 'about' ||
      r.action === 'quit' ||
      r.action === 'none'
        ? r.action
        : undefined,
  };
}

export function sanitizeMenuLayout(raw: unknown): MainMenuLayoutConfig {
  const defaults = createDefaultMainMenuLayout();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
  const r = raw as Record<string, unknown>;
  const rawElements = Array.isArray(r.elements) ? r.elements : [];
  const seen = new Set<string>();
  const elements: MenuElementLayout[] = [];
  for (let i = 0; i < rawElements.length && elements.length < 40; i += 1) {
    const clean = sanitizeMenuElementLayout(rawElements[i], i);
    if (!clean || seen.has(clean.id)) continue;
    seen.add(clean.id);
    elements.push(clean);
  }
  const merged = elements.length > 0 ? elements : defaults.elements;
  const rawGrid = typeof r.gridSizePx === 'number' ? Math.round(r.gridSizePx) : defaults.gridSizePx;
  const gridSizePx = Math.max(4, Math.min(200, Number.isFinite(rawGrid) ? rawGrid : 20));

  return {
    enabled: Boolean(r.enabled),
    snapToGrid: typeof r.snapToGrid === 'boolean' ? r.snapToGrid : defaults.snapToGrid,
    gridSizePx,
    showGrid: typeof r.showGrid === 'boolean' ? r.showGrid : defaults.showGrid,
    showRulers: typeof r.showRulers === 'boolean' ? r.showRulers : defaults.showRulers,
    showGuides: typeof r.showGuides === 'boolean' ? r.showGuides : defaults.showGuides,
    elements: merged,
  };
}

export interface MenuRectPx {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  centerX: number;
  centerY: number;
  distanceLeft: number;
  distanceRight: number;
  distanceTop: number;
  distanceBottom: number;
  distanceCenterX: number;
  distanceCenterY: number;
}

export function resolveMinMenuElementSize(
  stageW: number,
  widthPct: number,
): {minW: number; minH: number} {
  const safeW = Math.max(100, stageW);
  const clampedPct = clampMenuDim(widthPct, 4, 100, 26);
  return {
    minW: Math.min(safeW * 0.92, clampedPct >= 20 ? 120 : 72),
    minH: 28,
  };
}

/**
 * Computes exact pixel geometry inside a stage of (stageW x stageH) using the
 * element's anchor, unit (percent / px / center), and X/Y offsets.
 * This identical math powers the React preview, React player, and standalone HTML export.
 */
export function resolveMenuElementRectPx(
  el: Pick<MenuElementLayout, 'anchor' | 'unit' | 'x' | 'y' | 'widthPct' | 'heightPct'>,
  stageW: number,
  stageH: number,
): MenuRectPx {
  const safeW = Math.max(100, stageW);
  const safeH = Math.max(100, stageH);

  // Enforce readable minimum tap/click dimensions on narrow mobile stages
  const rawW = (safeW * clampMenuDim(el.widthPct, 4, 100, 26)) / 100;
  const rawH = (safeH * clampMenuDim(el.heightPct, 3, 100, 7.5)) / 100;
  const {minW, minH} = resolveMinMenuElementSize(safeW, el.widthPct);
  const width = Math.min(safeW, Math.max(minW, rawW));
  const height = Math.min(safeH, Math.max(minH, rawH));

  const ox = el.unit === 'px' ? el.x : (safeW * el.x) / 100;
  const oy = el.unit === 'px' ? el.y : (safeH * el.y) / 100;

  let left = 0;
  let top = 0;

  if (el.unit === 'center') {
    left = (safeW - width) / 2 + ox;
    top = (safeH - height) / 2 + oy;
  } else {
    if (el.anchor.endsWith('left')) {
      left = ox;
    } else if (el.anchor.endsWith('right')) {
      left = safeW - width - ox;
    } else {
      left = (safeW - width) / 2 + ox;
    }

    if (el.anchor.startsWith('top')) {
      top = oy;
    } else if (el.anchor.startsWith('bottom')) {
      top = safeH - height - oy;
    } else {
      top = (safeH - height) / 2 + oy;
    }
  }

  // Clamp softly so elements never vanish completely off-screen on 393px mobile
  const clampedLeft = Math.max(-width * 0.25, Math.min(safeW - width * 0.75, left));
  const clampedTop = Math.max(-height * 0.25, Math.min(safeH - height * 0.75, top));
  const right = clampedLeft + width;
  const bottom = clampedTop + height;
  const centerX = clampedLeft + width / 2;
  const centerY = clampedTop + height / 2;

  return {
    left: Math.round(clampedLeft * 10) / 10,
    top: Math.round(clampedTop * 10) / 10,
    width: Math.round(width * 10) / 10,
    height: Math.round(height * 10) / 10,
    right: Math.round(right * 10) / 10,
    bottom: Math.round(bottom * 10) / 10,
    centerX: Math.round(centerX * 10) / 10,
    centerY: Math.round(centerY * 10) / 10,
    distanceLeft: Math.round(clampedLeft),
    distanceRight: Math.round(safeW - right),
    distanceTop: Math.round(clampedTop),
    distanceBottom: Math.round(safeH - bottom),
    distanceCenterX: Math.round(centerX - safeW / 2),
    distanceCenterY: Math.round(centerY - safeH / 2),
  };
}

/**
 * Converts a desired pixel (left, top) back into anchor+unit coordinates.
 */
export function convertRectPxToCoords(
  el: Pick<MenuElementLayout, 'anchor' | 'unit' | 'widthPct' | 'heightPct'>,
  desiredLeftPx: number,
  desiredTopPx: number,
  stageW: number,
  stageH: number,
): {x: number; y: number} {
  const safeW = Math.max(100, stageW);
  const safeH = Math.max(100, stageH);
  const rawW = (safeW * clampMenuDim(el.widthPct, 4, 100, 26)) / 100;
  const rawH = (safeH * clampMenuDim(el.heightPct, 3, 100, 7.5)) / 100;
  const {minW, minH} = resolveMinMenuElementSize(safeW, el.widthPct);
  const width = Math.min(safeW, Math.max(minW, rawW));
  const height = Math.min(safeH, Math.max(minH, rawH));

  let ox = 0;
  let oy = 0;

  if (el.unit === 'center') {
    ox = desiredLeftPx - (safeW - width) / 2;
    oy = desiredTopPx - (safeH - height) / 2;
  } else {
    if (el.anchor.endsWith('left')) {
      ox = desiredLeftPx;
    } else if (el.anchor.endsWith('right')) {
      ox = safeW - width - desiredLeftPx;
    } else {
      ox = desiredLeftPx - (safeW - width) / 2;
    }

    if (el.anchor.startsWith('top')) {
      oy = desiredTopPx;
    } else if (el.anchor.startsWith('bottom')) {
      oy = safeH - height - desiredTopPx;
    } else {
      oy = desiredTopPx - (safeH - height) / 2;
    }
  }

  if (el.unit === 'px') {
    return {x: Math.round(ox), y: Math.round(oy)};
  }
  return {
    x: Math.round((ox / safeW) * 1000) / 10,
    y: Math.round((oy / safeH) * 1000) / 10,
  };
}

export type MenuAlignMode =
  | 'left'
  | 'right'
  | 'center-x'
  | 'top'
  | 'bottom'
  | 'center-y'
  | 'distribute-x'
  | 'distribute-y';

export function alignMenuElements(
  elements: readonly MenuElementLayout[],
  selectedIds: readonly string[],
  mode: MenuAlignMode,
  stageW: number,
  stageH: number,
): MenuElementLayout[] {
  if (selectedIds.length === 0) return [...elements];
  const selSet = new Set(selectedIds);
  const targets = elements.filter((el) => selSet.has(el.id) && !el.locked);
  if (targets.length === 0) return [...elements];

  const rects = new Map<string, MenuRectPx>();
  for (const el of targets) {
    rects.set(el.id, resolveMenuElementRectPx(el, stageW, stageH));
  }

  // Single selection aligns against stage bounds; multi-selection aligns against group bounds
  const isSingle = targets.length === 1;
  const minLeft = isSingle ? 0 : Math.min(...targets.map((t) => rects.get(t.id)!.left));
  const maxRight = isSingle ? stageW : Math.max(...targets.map((t) => rects.get(t.id)!.right));
  const minTop = isSingle ? 0 : Math.min(...targets.map((t) => rects.get(t.id)!.top));
  const maxBottom = isSingle ? stageH : Math.max(...targets.map((t) => rects.get(t.id)!.bottom));
  const midX = (minLeft + maxRight) / 2;
  const midY = (minTop + maxBottom) / 2;

  const newPos = new Map<string, {left: number; top: number}>();

  if (mode === 'distribute-x' && targets.length >= 3) {
    const sorted = [...targets].sort((a, b) => rects.get(a.id)!.left - rects.get(b.id)!.left);
    const totalW = sorted.reduce((acc, item) => acc + rects.get(item.id)!.width, 0);
    const gap = (maxRight - minLeft - totalW) / (sorted.length - 1);
    let cursor = minLeft;
    for (const item of sorted) {
      const r = rects.get(item.id)!;
      newPos.set(item.id, {left: cursor, top: r.top});
      cursor += r.width + gap;
    }
  } else if (mode === 'distribute-y' && targets.length >= 3) {
    const sorted = [...targets].sort((a, b) => rects.get(a.id)!.top - rects.get(b.id)!.top);
    const totalH = sorted.reduce((acc, item) => acc + rects.get(item.id)!.height, 0);
    const gap = (maxBottom - minTop - totalH) / (sorted.length - 1);
    let cursor = minTop;
    for (const item of sorted) {
      const r = rects.get(item.id)!;
      newPos.set(item.id, {left: r.left, top: cursor});
      cursor += r.height + gap;
    }
  } else {
    for (const item of targets) {
      const r = rects.get(item.id)!;
      let nextLeft = r.left;
      let nextTop = r.top;
      if (mode === 'left') nextLeft = minLeft;
      else if (mode === 'right') nextLeft = maxRight - r.width;
      else if (mode === 'center-x') nextLeft = midX - r.width / 2;
      else if (mode === 'top') nextTop = minTop;
      else if (mode === 'bottom') nextTop = maxBottom - r.height;
      else if (mode === 'center-y') nextTop = midY - r.height / 2;
      newPos.set(item.id, {left: nextLeft, top: nextTop});
    }
  }

  return elements.map((el) => {
    const moved = newPos.get(el.id);
    if (!moved) return el;
    const coords = convertRectPxToCoords(el, moved.left, moved.top, stageW, stageH);
    return {...el, x: coords.x, y: coords.y};
  });
}

export interface MenuElementCssBox {
  position: 'absolute';
  left: string;
  top: string;
  width: string;
  height: string;
  zIndex: number;
}

/**
 * Generates responsive CSS positioning percentages so a layout authored at
 * 1920x1080 scales accurately and legibly down to 393px mobile screens.
 */
export function computeMenuElementCssBox(
  el: MenuElementLayout,
  stageW: number,
  stageH: number,
): MenuElementCssBox {
  const rect = resolveMenuElementRectPx(el, stageW, stageH);
  return {
    position: 'absolute',
    left: `${(rect.left / Math.max(1, stageW)) * 100}%`,
    top: `${(rect.top / Math.max(1, stageH)) * 100}%`,
    width: `${(rect.width / Math.max(1, stageW)) * 100}%`,
    height: `${(rect.height / Math.max(1, stageH)) * 100}%`,
    zIndex: clampMenuZ(el.z, 10),
  };
}
