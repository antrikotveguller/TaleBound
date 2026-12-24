import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  Eye,
  EyeOff,
  Grid,
  Lock,
  Monitor,
  Plus,
  Redo2,
  RotateCcw,
  Ruler,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import type {
  GameResolutionId,
  MainMenuLayoutConfig,
  MainMenuSettings,
  MenuAnchor,
  MenuCoordUnit,
  MenuElementAction,
  MenuElementLayout,
  ThemeSettings,
} from '../../types/project';
import {getGameFontStack} from '../../utils/dialogueBoxStyle';
import {getMenuButtonStyle} from '../../utils/menuButtonStyle';
import {
  alignMenuElements,
  clampMenuDim,
  clampMenuZ,
  convertRectPxToCoords,
  createDefaultMainMenuLayout,
  MENU_ANCHORS,
  MENU_COORD_UNITS,
  MENU_GRID_STEPS,
  MENU_Z_MAX,
  MENU_Z_MIN,
  MenuAlignMode,
  resolveMenuElementRectPx,
  sanitizeMenuLayout,
  snapValueToGrid,
} from '../../utils/menuLayout';
import {getResolutionSpec, getStageTypographyMetrics} from '../../utils/resolution';
import {GenreStageBackdrop} from '../ScenePreviewStage';

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

interface MainMenuLayoutEditorProps {
  isOpen: boolean;
  onClose: () => void;
  mainMenu: MainMenuSettings;
  theme: ThemeSettings;
  resolutionId: GameResolutionId;
  backgroundUrl?: string;
  logoUrl?: string;
  onUpdateMainMenu: (patch: Partial<MainMenuSettings>) => void;
}

const MAX_UNDO_HISTORY = 40;

const ANCHOR_LABELS: Record<MenuAnchor, string> = {
  'top-left': '↖',
  'top-center': '↑',
  'top-right': '↗',
  'middle-left': '←',
  center: '•',
  'middle-right': '→',
  'bottom-left': '↙',
  'bottom-center': '↓',
  'bottom-right': '↘',
};

const ACTION_OPTIONS: readonly MenuElementAction[] = [
  'none',
  'play',
  'continue',
  'new-game',
  'load',
  'save',
  'settings',
  'gallery',
  'about',
  'quit',
];

function createCustomItemId(): string {
  return `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function MainMenuLayoutEditor({
  isOpen,
  onClose,
  mainMenu,
  theme,
  resolutionId,
  backgroundUrl,
  logoUrl,
  onUpdateMainMenu,
}: MainMenuLayoutEditorProps) {
  const {t} = useI18n();
  const resSpec = getResolutionSpec(resolutionId);
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [selectedIds, setSelectedIds] = useState<string[]>(['play']);
  const [undoStack, setUndoStack] = useState<MainMenuLayoutConfig[]>([]);
  const [redoStack, setRedoStack] = useState<MainMenuLayoutConfig[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [draftElements, setDraftElements] = useState<MenuElementLayout[] | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const draftElementsRef = useRef<MenuElementLayout[] | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    mode: 'move' | 'resize';
    pointerId: number;
    startClientX: number;
    startClientY: number;
    scaleX: number;
    scaleY: number;
    baseElements: MenuElementLayout[];
    targetIds: string[];
    startRects: Record<string, {left: number; top: number; width: number; height: number}>;
    historyCaptured: boolean;
  } | null>(null);

  const layout = useMemo<MainMenuLayoutConfig>(
    () =>
      mainMenu.menuLayout
        ? sanitizeMenuLayout(mainMenu.menuLayout)
        : createDefaultMainMenuLayout(),
    [mainMenu.menuLayout],
  );

  const activeElements = draftElements ?? layout.elements;
  const activeLayout = useMemo<MainMenuLayoutConfig>(
    () => (draftElements ? {...layout, elements: draftElements} : layout),
    [layout, draftElements],
  );

  const canonicalDims = useMemo(
    () => ({w: resSpec.width, h: resSpec.height}),
    [resSpec.width, resSpec.height],
  );

  const stageDims = useMemo(() => {
    if (device === 'mobile') return {w: 393, h: 852};
    if (device === 'tablet') return {w: 1024, h: 768};
    return canonicalDims;
  }, [device, canonicalDims]);

  const isResponsivePreview = device !== 'desktop';

  const cancelPendingRaf = useCallback(() => {
    if (rafIdRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelPendingRaf();
    };
  }, [cancelPendingRaf]);

  const commitLayout = useCallback(
    (nextLayout: MainMenuLayoutConfig, pushUndo = true) => {
      cancelPendingRaf();
      draftElementsRef.current = null;
      setDraftElements(null);
      if (pushUndo) {
        setUndoStack((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), activeLayout]);
        setRedoStack([]);
      }
      onUpdateMainMenu({menuLayout: nextLayout});
    },
    [activeLayout, cancelPendingRaf, onUpdateMainMenu],
  );

  const flushDraftLayout = useCallback(() => {
    cancelPendingRaf();
    const pending = draftElementsRef.current;
    draftElementsRef.current = null;
    setDraftElements(null);
    if (pending) {
      onUpdateMainMenu({menuLayout: {...layout, elements: pending}});
    }
  }, [cancelPendingRaf, layout, onUpdateMainMenu]);

  const handleCloseEditor = useCallback(() => {
    flushDraftLayout();
    dragStateRef.current = null;
    setIsDragging(false);
    onClose();
  }, [flushDraftLayout, onClose]);

  const handleUndo = useCallback(() => {
    flushDraftLayout();
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r.slice(-(MAX_UNDO_HISTORY - 1)), layout]);
    onUpdateMainMenu({menuLayout: prev});
  }, [flushDraftLayout, undoStack, layout, onUpdateMainMenu]);

  const handleRedo = useCallback(() => {
    flushDraftLayout();
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s.slice(-(MAX_UNDO_HISTORY - 1)), layout]);
    onUpdateMainMenu({menuLayout: next});
  }, [flushDraftLayout, redoStack, layout, onUpdateMainMenu]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCloseEditor();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, handleCloseEditor, handleUndo, handleRedo]);

  const isEmptyHiddenTitleOrSubtitle = useCallback(
    (el: MenuElementLayout): boolean => {
      if (el.label && el.label.trim()) return false;
      if (el.kind === 'title') return !mainMenu.gameTitle.trim();
      if (el.kind === 'subtitle') return !mainMenu.gameSubtitle.trim();
      return false;
    },
    [mainMenu.gameTitle, mainMenu.gameSubtitle],
  );

  const getDisplayText = useCallback(
    (el: MenuElementLayout): string => {
      if (el.label && el.label.trim()) return el.label.trim();
      switch (el.kind) {
        case 'title':
          return mainMenu.gameTitle.trim() || 'Game Title';
        case 'subtitle':
          return mainMenu.gameSubtitle.trim() || 'Subtitle';
        case 'logo':
          return 'LOGO';
        case 'play':
          return mainMenu.startButtonText.trim() || t('preview.defaultStartBtn');
        case 'continue':
          return mainMenu.continueButtonText?.trim() || t('player.continueBtn');
        case 'new-game':
          return mainMenu.newGameButtonText?.trim() || t('player.newGameBtn');
        case 'load':
          return mainMenu.loadButtonText?.trim() || t('player.loadBtn');
        case 'save':
          return mainMenu.saveButtonText?.trim() || t('player.saveBtn');
        case 'settings':
          return mainMenu.settingsButtonText.trim() || t('player.settingsTitle');
        case 'gallery':
          return mainMenu.galleryButtonText?.trim() || t('player.galleryBtn');
        case 'about':
          return mainMenu.creditsButtonText.trim() || t('player.creditsTitleFallback');
        case 'quit':
          return mainMenu.exitButtonText?.trim() || t('player.exitBtn');
        default:
          return el.label || el.id;
      }
    },
    [mainMenu, t],
  );

  const primarySelected = useMemo(
    () => activeElements.find((el) => el.id === selectedIds[0]) ?? null,
    [activeElements, selectedIds],
  );

  const primaryRect = useMemo(
    () =>
      primarySelected
        ? resolveMenuElementRectPx(primarySelected, stageDims.w, stageDims.h)
        : null,
    [primarySelected, stageDims.w, stageDims.h],
  );

  const updateSelectedElement = useCallback(
    (id: string, patch: Partial<MenuElementLayout>, pushUndo = true) => {
      const nextElements = layout.elements.map((el) => {
        if (el.id !== id) return el;
        const merged: MenuElementLayout = {
          ...el,
          ...patch,
          z: patch.z !== undefined ? clampMenuZ(patch.z, el.z) : el.z,
          widthPct:
            patch.widthPct !== undefined
              ? clampMenuDim(patch.widthPct, 4, 100, el.widthPct)
              : el.widthPct,
          heightPct:
            patch.heightPct !== undefined
              ? clampMenuDim(patch.heightPct, 3, 100, el.heightPct)
              : el.heightPct,
        };
        if (patch.unit && patch.unit !== el.unit) {
          const rect = resolveMenuElementRectPx(el, canonicalDims.w, canonicalDims.h);
          const converted = convertRectPxToCoords(
            merged,
            rect.left,
            rect.top,
            canonicalDims.w,
            canonicalDims.h,
          );
          merged.x = converted.x;
          merged.y = converted.y;
        }
        if (patch.anchor && patch.anchor !== el.anchor) {
          const rect = resolveMenuElementRectPx(el, canonicalDims.w, canonicalDims.h);
          const converted = convertRectPxToCoords(
            merged,
            rect.left,
            rect.top,
            canonicalDims.w,
            canonicalDims.h,
          );
          merged.x = converted.x;
          merged.y = converted.y;
        }
        return merged;
      });
      commitLayout({...layout, elements: nextElements}, pushUndo);
    },
    [layout, canonicalDims.w, canonicalDims.h, commitLayout],
  );

  const handlePointerDownItem = (
    e: React.PointerEvent<HTMLDivElement>,
    el: MenuElementLayout,
    mode: 'move' | 'resize',
  ) => {
    e.stopPropagation();
    const isMultiKey = e.shiftKey || e.metaKey || e.ctrlKey;
    let nextSel: string[];
    if (mode === 'move' && isMultiKey) {
      nextSel = selectedIds.includes(el.id)
        ? selectedIds.filter((id) => id !== el.id)
        : [...selectedIds, el.id];
      if (nextSel.length === 0) nextSel = [el.id];
    } else if (!selectedIds.includes(el.id) || mode === 'resize') {
      nextSel = [el.id];
    } else {
      nextSel = selectedIds;
    }
    setSelectedIds(nextSel);

    if (el.locked || isResponsivePreview) return;
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const bounds = stageEl.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;

    const targetIds =
      mode === 'resize'
        ? [el.id]
        : activeElements
            .filter((item) => nextSel.includes(item.id) && !item.locked)
            .map((item) => item.id);

    const startRects: Record<string, {left: number; top: number; width: number; height: number}> = {};
    for (const item of activeElements) {
      if (targetIds.includes(item.id)) {
        const r = resolveMenuElementRectPx(item, canonicalDims.w, canonicalDims.h);
        startRects[item.id] = {left: r.left, top: r.top, width: r.width, height: r.height};
      }
    }

    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      // Synthetic pointer events or browsers without active pointer capture still track via stage listeners
    }
    dragStateRef.current = {
      mode,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      scaleX: canonicalDims.w / bounds.width,
      scaleY: canonicalDims.h / bounds.height,
      baseElements: activeElements,
      targetIds,
      startRects,
      historyCaptured: false,
    };
    setIsDragging(true);
  };

  const handlePointerMoveStage = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds || e.pointerId !== ds.pointerId || isResponsivePreview) return;

    const dx = (e.clientX - ds.startClientX) * ds.scaleX;
    const dy = (e.clientY - ds.startClientY) * ds.scaleY;

    if (!ds.historyCaptured && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) {
      ds.historyCaptured = true;
      setUndoStack((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), layout]);
      setRedoStack([]);
    }

    const grid = layout.gridSizePx;
    const nextElements = ds.baseElements.map((item) => {
      if (!ds.targetIds.includes(item.id)) return item;
      const start = ds.startRects[item.id];
      if (!start) return item;

      if (ds.mode === 'resize') {
        const nextW = snapValueToGrid(Math.max(48, start.width + dx), grid, layout.snapToGrid);
        const nextH = snapValueToGrid(Math.max(28, start.height + dy), grid, layout.snapToGrid);
        return {
          ...item,
          widthPct: clampMenuDim((nextW / canonicalDims.w) * 100, 4, 100, item.widthPct),
          heightPct: clampMenuDim((nextH / canonicalDims.h) * 100, 3, 100, item.heightPct),
        };
      }

      const rawLeft = snapValueToGrid(start.left + dx, grid, layout.snapToGrid);
      const rawTop = snapValueToGrid(start.top + dy, grid, layout.snapToGrid);
      const clampedLeft = Math.max(0, Math.min(canonicalDims.w - start.width, rawLeft));
      const clampedTop = Math.max(0, Math.min(canonicalDims.h - start.height, rawTop));
      const coords = convertRectPxToCoords(
        item,
        clampedLeft,
        clampedTop,
        canonicalDims.w,
        canonicalDims.h,
      );
      return {...item, x: coords.x, y: coords.y};
    });

    draftElementsRef.current = nextElements;
    if (typeof requestAnimationFrame === 'function') {
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(() => {
          rafIdRef.current = null;
          if (draftElementsRef.current) {
            setDraftElements(draftElementsRef.current);
          }
        });
      }
    } else {
      setDraftElements(nextElements);
    }
  };

  const handlePointerUpStage = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current && e.pointerId === dragStateRef.current.pointerId) {
      dragStateRef.current = null;
      setIsDragging(false);
      flushDraftLayout();
    }
  };

  const handleAlign = (mode: MenuAlignMode) => {
    if (isResponsivePreview) return;
    const nextElements = alignMenuElements(
      layout.elements,
      selectedIds,
      mode,
      canonicalDims.w,
      canonicalDims.h,
    );
    commitLayout({...layout, elements: nextElements}, true);
  };

  const handleAddCustomItem = () => {
    const id = createCustomItemId();
    const newItem: MenuElementLayout = {
      id,
      kind: 'custom',
      label: `${t('player.menuLayoutAddCustom')} ${layout.elements.filter((e) => e.kind === 'custom').length + 1}`,
      anchor: 'center',
      unit: 'percent',
      x: 0,
      y: 0,
      z: 25,
      widthPct: 24,
      heightPct: 7,
      visible: true,
      locked: false,
      action: 'none',
    };
    commitLayout({...layout, enabled: true, elements: [...layout.elements, newItem]}, true);
    setSelectedIds([id]);
  };

  const handleDeleteCustomItem = (id: string) => {
    const nextElements = layout.elements.filter((el) => el.id !== id);
    commitLayout({...layout, elements: nextElements}, true);
    setSelectedIds(nextElements[0] ? [nextElements[0].id] : []);
  };

  const handleResetLayout = () => {
    const fresh = createDefaultMainMenuLayout();
    fresh.enabled = layout.enabled;
    commitLayout(fresh, true);
    setSelectedIds(['play']);
  };

  const hTicks = useMemo(() => {
    const count = device === 'mobile' ? 4 : 8;
    const step = stageDims.w / count;
    return Array.from({length: count + 1}, (_, i) => Math.round(i * step));
  }, [stageDims.w, device]);

  const vTicks = useMemo(() => {
    const count = device === 'mobile' ? 6 : 6;
    const step = stageDims.h / count;
    return Array.from({length: count + 1}, (_, i) => Math.round(i * step));
  }, [stageDims.h, device]);

  if (!isOpen) return null;

  const gridPctX = (layout.gridSizePx / stageDims.w) * 100;
  const gridPctY = (layout.gridSizePx / stageDims.h) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('player.menuLayoutHeading')}
      className="fixed inset-0 z-50 flex flex-col bg-[#070A12] text-[var(--ui-text)]"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="truncate text-sm font-bold text-[var(--ui-text)]">
            {t('player.menuLayoutHeading')}
          </h2>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1 text-[11px] font-semibold">
            <input
              type="checkbox"
              checked={layout.enabled}
              onChange={(e) => commitLayout({...layout, enabled: e.target.checked}, true)}
              className="accent-[#F5B041]"
            />
            <span>{t('player.menuLayoutEnable')}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Device preview toggle */}
          <div className="flex items-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-0.5">
            {(
              [
                {id: 'desktop', icon: Monitor, label: t('player.menuLayoutPreviewDesktop')},
                {id: 'tablet', icon: Tablet, label: t('player.menuLayoutPreviewTablet')},
                {id: 'mobile', icon: Smartphone, label: t('player.menuLayoutPreviewMobile')},
              ] as const
            ).map((d) => {
              const Icon = d.icon;
              const active = device === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDevice(d.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--ui-accent)] text-[#070A14]'
                      : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{d.label}</span>
                </button>
              );
            })}
          </div>

          {/* Grid / Rulers / Guides / Snap */}
          <button
            type="button"
            onClick={() => commitLayout({...layout, showRulers: !layout.showRulers}, false)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
              layout.showRulers
                ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                : 'border-[var(--ui-border)] text-[var(--ui-text-muted)]'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            <span>{t('player.menuLayoutRulers')}</span>
          </button>

          <button
            type="button"
            onClick={() => commitLayout({...layout, showGrid: !layout.showGrid}, false)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
              layout.showGrid
                ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                : 'border-[var(--ui-border)] text-[var(--ui-text-muted)]'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span>{t('player.menuLayoutGrid')}</span>
          </button>

          <label className="flex items-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px]">
            <input
              type="checkbox"
              checked={layout.snapToGrid}
              onChange={(e) => commitLayout({...layout, snapToGrid: e.target.checked}, false)}
              className="accent-[#F5B041]"
            />
            <span className="font-semibold">{t('player.menuLayoutSnapGrid')}</span>
            <select
              aria-label={t('player.menuLayoutGrid')}
              value={layout.gridSizePx}
              onChange={(e) => commitLayout({...layout, gridSizePx: Number(e.target.value)}, false)}
              className="ml-1 rounded bg-transparent text-[11px] font-mono text-[var(--ui-text)] focus:outline-none"
            >
              {MENU_GRID_STEPS.map((step) => (
                <option key={step} value={step} className="bg-[#0B0F1A]">
                  {step}px
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title={t('player.menuLayoutUndo')}
            aria-label={t('player.menuLayoutUndo')}
            className="rounded-lg border border-[var(--ui-border)] p-1.5 disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title={t('player.menuLayoutRedo')}
            aria-label={t('player.menuLayoutRedo')}
            className="rounded-lg border border-[var(--ui-border)] p-1.5 disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleResetLayout}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--ui-border)] px-2 py-1 text-[11px] font-semibold hover:bg-[var(--ui-surface-2)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{t('player.menuLayoutReset')}</span>
          </button>

          <button
            type="button"
            onClick={handleCloseEditor}
            aria-label={t('player.menuLayoutCloseBtn')}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-bold text-[#070A14]"
          >
            <X className="h-3.5 w-3.5" />
            <span>{t('player.menuLayoutCloseBtn')}</span>
          </button>
        </div>
      </div>

      {/* Main Editor Body */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[220px_1fr_290px]">
        {/* Left: Layer / Element List */}
        <aside className="flex min-h-0 flex-col border-b border-[var(--ui-border)] bg-[var(--ui-surface)] lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-[var(--ui-border)] px-3 py-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ui-text-muted)]">
              Z ({layout.elements.length})
            </span>
            <button
              type="button"
              onClick={handleAddCustomItem}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--ui-accent)]/60 bg-[var(--ui-accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--ui-accent-fg)]"
            >
              <Plus className="h-3 w-3" />
              <span>{t('player.menuLayoutAddCustom')}</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {[...activeElements]
              .sort((a, b) => b.z - a.z)
              .map((el) => {
                const isSel = selectedIds.includes(el.id);
                const isHiddenEmpty = isEmptyHiddenTitleOrSubtitle(el);
                return (
                  <div
                    key={el.id}
                    className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-[11px] ${
                      isSel
                        ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]/50 text-[var(--ui-text)]'
                        : 'border-transparent bg-[var(--ui-surface-2)]/60 text-[var(--ui-text-muted)] hover:border-[var(--ui-border)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        if (e.shiftKey || e.metaKey || e.ctrlKey) {
                          setSelectedIds((prev) =>
                            prev.includes(el.id)
                              ? prev.length > 1
                                ? prev.filter((id) => id !== el.id)
                                : prev
                              : [...prev, el.id],
                          );
                        } else {
                          setSelectedIds([el.id]);
                        }
                      }}
                      className="flex flex-1 min-w-0 items-center gap-1.5 text-left"
                    >
                      <span className="font-mono text-[10px] opacity-70 tabular-nums">
                        Z{el.z}
                      </span>
                      <span className={`truncate font-semibold ${isHiddenEmpty ? 'opacity-60 italic' : ''}`}>
                        {getDisplayText(el)}
                      </span>
                      {isHiddenEmpty && (
                        <span className="shrink-0 rounded border border-white/15 bg-black/30 px-1 py-0.2 text-[9px] font-medium text-[var(--ui-text-muted)]">
                          {t('player.menuLayoutHiddenWhenEmpty')}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={t('player.menuLayoutShowToggle')}
                      onClick={() => updateSelectedElement(el.id, {visible: !el.visible})}
                      className="p-0.5 opacity-75 hover:opacity-100"
                    >
                      {el.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      aria-label={t('player.menuLayoutLockToggle')}
                      onClick={() => updateSelectedElement(el.id, {locked: !el.locked})}
                      className="p-0.5 opacity-75 hover:opacity-100"
                    >
                      {el.locked ? (
                        <Lock className="h-3 w-3 text-amber-400" />
                      ) : (
                        <Unlock className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                );
              })}
          </div>
        </aside>

        {/* Center: Live Canvas with Rulers, Grid, Guides & Draggable Items */}
        <div className="flex min-h-0 flex-col bg-[#05080F]">
          {/* Align & Distribute Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface)]/70 px-3 py-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  {mode: 'left', icon: AlignStartHorizontal, title: t('player.menuLayoutAlignLeft')},
                  {mode: 'center-x', icon: AlignCenterHorizontal, title: t('player.menuLayoutAlignCenterX')},
                  {mode: 'right', icon: AlignEndHorizontal, title: t('player.menuLayoutAlignRight')},
                  {mode: 'top', icon: AlignStartVertical, title: t('player.menuLayoutAlignTop')},
                  {mode: 'center-y', icon: AlignCenterVertical, title: t('player.menuLayoutAlignCenterY')},
                  {mode: 'bottom', icon: AlignEndVertical, title: t('player.menuLayoutAlignBottom')},
                  {mode: 'distribute-x', icon: AlignHorizontalSpaceAround, title: t('player.menuLayoutDistributeX')},
                  {mode: 'distribute-y', icon: AlignVerticalSpaceAround, title: t('player.menuLayoutDistributeY')},
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.mode}
                    type="button"
                    disabled={isResponsivePreview}
                    title={item.title}
                    aria-label={item.title}
                    onClick={() => handleAlign(item.mode)}
                    className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-1 text-[var(--ui-text-muted)] hover:border-[var(--ui-accent)] hover:text-[var(--ui-text)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>

            {primaryRect && (
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-amber-300 tabular-nums">
                <span>{t('player.menuLayoutDistLeft')}:{primaryRect.distanceLeft}px</span>
                <span>{t('player.menuLayoutDistRight')}:{primaryRect.distanceRight}px</span>
                <span>{t('player.menuLayoutDistTop')}:{primaryRect.distanceTop}px</span>
                <span>{t('player.menuLayoutDistBottom')}:{primaryRect.distanceBottom}px</span>
                <span>{t('player.menuLayoutDistCenterX')}:{primaryRect.distanceCenterX}px</span>
                <span>{t('player.menuLayoutDistCenterY')}:{primaryRect.distanceCenterY}px</span>
                <span className="text-[var(--ui-text-muted)]">
                  {stageDims.w}×{stageDims.h}
                </span>
              </div>
            )}
          </div>

          {isResponsivePreview && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/30 bg-amber-950/35 px-3 py-1.5 text-[11px] text-amber-200">
              <span>{t('player.menuLayoutPreviewReadOnly')}</span>
              <button
                type="button"
                onClick={() => setDevice('desktop')}
                className="rounded border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-100 hover:bg-amber-500/30"
              >
                {t('player.menuLayoutPreviewDesktop')}
              </button>
            </div>
          )}

          {/* Interactive Stage with Rulers */}
          <div className="relative flex flex-1 items-center justify-center overflow-auto p-6">
            <div className="relative inline-flex flex-col">
              {/* Top Horizontal Ruler */}
              {layout.showRulers && (
                <div className="flex pl-6">
                  <div className="relative h-5 w-full border-b border-white/20 bg-[#0B1020] font-mono text-[9px] text-slate-400">
                    {hTicks.map((val) => (
                      <div
                        key={val}
                        style={{left: `${(val / stageDims.w) * 100}%`}}
                        className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center"
                      >
                        <span className="leading-none tabular-nums">{val}</span>
                        <span className="h-1.5 w-px bg-white/30" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex">
                {/* Left Vertical Ruler */}
                {layout.showRulers && (
                  <div className="relative w-6 border-r border-white/20 bg-[#0B1020] font-mono text-[8px] text-slate-400">
                    {vTicks.map((val) => (
                      <div
                        key={val}
                        style={{top: `${(val / stageDims.h) * 100}%`}}
                        className="absolute right-0 flex -translate-y-1/2 items-center gap-0.5"
                      >
                        <span className="leading-none tabular-nums">{val}</span>
                        <span className="h-px w-1.5 bg-white/30" />
                      </div>
                    ))}
                  </div>
                )}

                {/* Live Scaled Menu Stage */}
                <div
                  ref={stageRef}
                  data-testid="menu-layout-canvas"
                  onPointerMove={handlePointerMoveStage}
                  onPointerUp={handlePointerUpStage}
                  onPointerCancel={handlePointerUpStage}
                  onLostPointerCapture={handlePointerUpStage}
                  className="relative overflow-hidden rounded-sm border border-[#F5B041]/40 bg-[#090B11] shadow-2xl"
                  style={{
                    width:
                      device === 'mobile'
                        ? 'min(360px, 76vw)'
                        : device === 'tablet'
                          ? 'min(680px, 68vw)'
                          : 'min(780px, 66vw)',
                    aspectRatio: `${stageDims.w} / ${stageDims.h}`,
                    fontFamily: getGameFontStack(theme.fontFamily),
                  }}
                >
                  {backgroundUrl ? (
                    <img
                      src={backgroundUrl}
                      alt=""
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <GenreStageBackdrop genreId={theme.genreId} accentColor={theme.accentColor} />
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/30" />

                  {/* Editor-only Grid */}
                  {layout.showGrid && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(255,255,255,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.09) 1px, transparent 1px)',
                        backgroundSize: `${gridPctX}% ${gridPctY}%`,
                      }}
                    />
                  )}

                  {/* Editor-only Center Crosshairs */}
                  {layout.showGuides && (
                    <>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 top-0 left-1/2 w-px -translate-x-1/2 bg-[#F5B041]/35"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-[#F5B041]/35"
                      />
                    </>
                  )}

                  {/* Active Selection Distance Guides */}
                  {layout.showGuides && primaryRect && isDragging && (
                    <>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute border-t border-dashed border-amber-300/80"
                        style={{
                          left: 0,
                          width: `${(primaryRect.left / stageDims.w) * 100}%`,
                          top: `${(primaryRect.centerY / stageDims.h) * 100}%`,
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute border-l border-dashed border-amber-300/80"
                        style={{
                          top: 0,
                          height: `${(primaryRect.top / stageDims.h) * 100}%`,
                          left: `${(primaryRect.centerX / stageDims.w) * 100}%`,
                        }}
                      />
                    </>
                  )}

                  {/* Positioned Menu Elements */}
                  {(() => {
                    const approxPreviewW =
                      device === 'mobile' ? 360 : device === 'tablet' ? 680 : 780;
                    const stageMetrics = getStageTypographyMetrics({
                      ...resSpec,
                      width: stageDims.w,
                      height: stageDims.h,
                    });
                    const previewRatio = approxPreviewW / Math.max(1, stageDims.w);
                    const previewUnit = stageMetrics.unit * previewRatio;
                    return activeElements
                      .filter((el) => el.visible)
                      .map((el) => {
                        const rect = resolveMenuElementRectPx(el, stageDims.w, stageDims.h);
                        const isSel = selectedIds.includes(el.id);
                        const isHiddenEmpty = isEmptyHiddenTitleOrSubtitle(el);
                        const isButton =
                          el.kind !== 'title' && el.kind !== 'subtitle' && el.kind !== 'logo';
                        const btnStyle = isButton
                          ? getMenuButtonStyle({
                              mainMenu,
                              theme,
                              unit: previewUnit,
                              isPrimary: el.kind === 'play',
                            })
                          : undefined;

                        return (
                          <div
                            key={el.id}
                            data-testid={`menu-item-${el.id}`}
                            data-empty-hidden={isHiddenEmpty ? 'true' : undefined}
                            onPointerDown={(e) => handlePointerDownItem(e, el, 'move')}
                            className={`touch-none absolute flex select-none items-center justify-center ${
                              el.locked || isResponsivePreview
                                ? 'cursor-not-allowed'
                                : 'cursor-move'
                            } ${
                              isSel
                                ? 'outline-2 outline-dashed outline-[#F5B041]'
                                : isHiddenEmpty
                                  ? 'border border-dashed border-white/30 bg-black/25 hover:outline hover:outline-1 hover:outline-white/40'
                                  : 'hover:outline hover:outline-1 hover:outline-white/40'
                            }`}
                            style={{
                              left: `${(rect.left / stageDims.w) * 100}%`,
                              top: `${(rect.top / stageDims.h) * 100}%`,
                              width: `${(rect.width / stageDims.w) * 100}%`,
                              height: `${(rect.height / stageDims.h) * 100}%`,
                              zIndex: clampMenuZ(el.z, 10),
                            }}
                          >
                            {el.kind === 'title' && (
                              <div className="flex max-w-full flex-col items-center justify-center overflow-hidden px-1">
                                <span
                                  className={`truncate font-bold ${isHiddenEmpty ? 'opacity-45 italic' : ''}`}
                                  style={{
                                    color: theme.textColor,
                                    fontSize: `${Math.max(12, Math.round(stageMetrics.menuTitlePx * previewRatio))}px`,
                                    lineHeight: 1.15,
                                  }}
                                >
                                  {getDisplayText(el)}
                                </span>
                                {isHiddenEmpty && (
                                  <span className="mt-0.5 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-medium text-amber-200/85">
                                    {t('player.menuLayoutHiddenWhenEmpty')}
                                  </span>
                                )}
                              </div>
                            )}
                            {el.kind === 'subtitle' && (
                              <div className="flex max-w-full flex-col items-center justify-center overflow-hidden px-1">
                                <span
                                  className={`truncate ${isHiddenEmpty ? 'opacity-45 italic' : 'opacity-90'}`}
                                  style={{
                                    color: theme.textColor,
                                    fontSize: `${Math.max(10, Math.round(stageMetrics.menuSubtitlePx * previewRatio))}px`,
                                  }}
                                >
                                  {getDisplayText(el)}
                                </span>
                                {isHiddenEmpty && (
                                  <span className="mt-0.5 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-medium text-amber-200/85">
                                    {t('player.menuLayoutHiddenWhenEmpty')}
                                  </span>
                                )}
                              </div>
                            )}
                            {el.kind === 'logo' &&
                              (logoUrl ? (
                                <img
                                  src={logoUrl}
                                  alt=""
                                  className="pointer-events-none h-full w-full object-contain"
                                />
                              ) : (
                                <span className="rounded border border-dashed border-white/40 px-2 py-1 text-[10px] font-bold text-white/70">
                                  LOGO
                                </span>
                              ))}
                            {isButton && (
                              <div
                                className="tb-menu-btn pointer-events-none flex h-full w-full items-center justify-center truncate px-2 font-semibold"
                                style={{
                                  ...btnStyle,
                                  fontSize: `${Math.max(
                                    9,
                                    Math.round(
                                      (el.kind === 'play'
                                        ? stageMetrics.menuBtnFontPx
                                        : 17 * stageMetrics.unit) * previewRatio,
                                    ),
                                  )}px`,
                                }}
                              >
                                {getDisplayText(el)}
                              </div>
                            )}

                            {/* Resize handle */}
                            {isSel && !el.locked && !isResponsivePreview && (
                              <div
                                onPointerDown={(e) => handlePointerDownItem(e, el, 'resize')}
                                className="touch-none absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border border-[#070A14] bg-[#F5B041]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        );
                      });
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Numeric X/Y/Z, Anchor & Unit Inspector */}
        <aside className="flex min-h-0 flex-col border-t border-[var(--ui-border)] bg-[var(--ui-surface)] p-3 overflow-y-auto lg:border-t-0 lg:border-l">
          {primarySelected ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--ui-border)] pb-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[var(--ui-text)]">
                    {getDisplayText(primarySelected)}
                  </div>
                  <div className="font-mono text-[10px] text-[var(--ui-text-muted)]">
                    {primarySelected.id}
                  </div>
                </div>
                {primarySelected.kind === 'custom' && (
                  <button
                    type="button"
                    aria-label={t('player.menuLayoutDeleteItem')}
                    onClick={() => handleDeleteCustomItem(primarySelected.id)}
                    className="rounded border border-rose-500/40 p-1 text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* X / Y / Z Numeric Inputs */}
              <div className="grid grid-cols-3 gap-2">
                <label className="flex flex-col gap-1 text-[10px] font-semibold text-[var(--ui-text-muted)]">
                  X ({primarySelected.unit === 'px' ? 'px' : '%'})
                  <input
                    type="number"
                    step={primarySelected.unit === 'px' ? 1 : 0.5}
                    aria-label="X"
                    value={primarySelected.x}
                    onChange={(e) =>
                      updateSelectedElement(primarySelected.id, {x: Number(e.target.value) || 0})
                    }
                    className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 font-mono text-xs text-[var(--ui-text)] tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[10px] font-semibold text-[var(--ui-text-muted)]">
                  Y ({primarySelected.unit === 'px' ? 'px' : '%'})
                  <input
                    type="number"
                    step={primarySelected.unit === 'px' ? 1 : 0.5}
                    aria-label="Y"
                    value={primarySelected.y}
                    onChange={(e) =>
                      updateSelectedElement(primarySelected.id, {y: Number(e.target.value) || 0})
                    }
                    className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 font-mono text-xs text-[var(--ui-text)] tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[10px] font-semibold text-[var(--ui-text-muted)]">
                  Z ({MENU_Z_MIN}..{MENU_Z_MAX})
                  <input
                    type="number"
                    min={MENU_Z_MIN}
                    max={MENU_Z_MAX}
                    step={1}
                    aria-label="Z"
                    value={primarySelected.z}
                    onChange={(e) =>
                      updateSelectedElement(primarySelected.id, {z: Number(e.target.value) || 0})
                    }
                    className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 font-mono text-xs text-[var(--ui-text)] tabular-nums"
                  />
                </label>
              </div>

              {/* Width / Height % */}
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-[10px] font-semibold text-[var(--ui-text-muted)]">
                  W (%)
                  <input
                    type="number"
                    min={4}
                    max={100}
                    step={0.5}
                    aria-label="Width %"
                    value={primarySelected.widthPct}
                    onChange={(e) =>
                      updateSelectedElement(primarySelected.id, {
                        widthPct: Number(e.target.value) || 10,
                      })
                    }
                    className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 font-mono text-xs text-[var(--ui-text)] tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[10px] font-semibold text-[var(--ui-text-muted)]">
                  H (%)
                  <input
                    type="number"
                    min={3}
                    max={100}
                    step={0.5}
                    aria-label="Height %"
                    value={primarySelected.heightPct}
                    onChange={(e) =>
                      updateSelectedElement(primarySelected.id, {
                        heightPct: Number(e.target.value) || 6,
                      })
                    }
                    className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 font-mono text-xs text-[var(--ui-text)] tabular-nums"
                  />
                </label>
              </div>

              {/* Unit Switcher */}
              <div className="grid grid-cols-3 gap-1">
                {MENU_COORD_UNITS.map((u: MenuCoordUnit) => {
                  const active = primarySelected.unit === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => updateSelectedElement(primarySelected.id, {unit: u})}
                      className={`rounded-md border py-1 text-[10px] font-bold uppercase ${
                        active
                          ? 'border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[#070A14]'
                          : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text-muted)]'
                      }`}
                    >
                      {u}
                    </button>
                  );
                })}
              </div>

              {/* 9-Point Anchor Grid */}
              <div>
                <span className="mb-1.5 block text-[10px] font-semibold text-[var(--ui-text-muted)]">
                  {t('player.menuLayoutAnchorTitle')}
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {MENU_ANCHORS.map((anchor) => {
                    const active = primarySelected.anchor === anchor;
                    return (
                      <button
                        key={anchor}
                        type="button"
                        aria-label={anchor}
                        aria-pressed={active}
                        onClick={() => updateSelectedElement(primarySelected.id, {anchor})}
                        className={`rounded-md border py-1.5 text-xs font-bold ${
                          active
                            ? 'border-[var(--ui-accent)] bg-[var(--ui-accent)] text-[#070A14]'
                            : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                        }`}
                      >
                        {ANCHOR_LABELS[anchor]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Item Text & Action */}
              {primarySelected.kind === 'custom' && (
                <div className="space-y-2 border-t border-[var(--ui-border)] pt-2">
                  <label className="flex flex-col gap-1 text-[10px] font-semibold text-[var(--ui-text-muted)]">
                    {t('player.menuLayoutCustomLabel')}
                    <input
                      type="text"
                      value={primarySelected.label}
                      onChange={(e) =>
                        updateSelectedElement(primarySelected.id, {label: e.target.value}, false)
                      }
                      className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-xs text-[var(--ui-text)]"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[10px] font-semibold text-[var(--ui-text-muted)]">
                    {t('player.menuLayoutActionLabel')}
                    <select
                      value={primarySelected.action ?? 'none'}
                      onChange={(e) =>
                        updateSelectedElement(primarySelected.id, {
                          action: e.target.value as MenuElementAction,
                        })
                      }
                      className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-xs text-[var(--ui-text)]"
                    >
                      {ACTION_OPTIONS.map((act) => (
                        <option key={act} value={act} className="bg-[#0B0F1A]">
                          {act}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
