import {useCallback, useMemo, useRef, useState} from 'react';
import {AlertTriangle, Flag, GitBranch, Image as ImageIcon, LayoutGrid, Music, Plus} from 'lucide-react';
import {
  isDraggingKind,
  readDraggedAsset,
  useDragAsset,
} from '../context/DragAssetContext';
import {usePointerDrag} from '../hooks/usePointerDrag';
import {useI18n} from '../i18n/I18nContext';
import {AssetKind, AssetMeta, SceneItem} from '../types/project';
import {buildSceneTree, resolveNextSceneIndex} from '../utils/virtualFs';

interface SceneNodeGraphProps {
  scenes: SceneItem[];
  selectedSceneId: string | null;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  onSelectScene: (sceneId: string) => void;
  onAddChildScene: (parentSceneId: string) => void;
  onUpdateScene: (sceneId: string, patch: Partial<SceneItem>) => void;
  onAssignAssetToScene: (
    sceneId: string,
    assetId: string,
    kind: AssetKind,
    fileName: string,
  ) => void;
  onUploadFileToScene?: (sceneId: string, file: File, kind: AssetKind) => void;
}

const NODE_WIDTH = 212;
const NODE_HEIGHT = 104;

function buildEdgePath(fromX: number, fromY: number, toX: number, toY: number): string {
  const dx = Math.max(48, Math.abs(toX - fromX) * 0.5);
  return `M ${fromX} ${fromY} C ${fromX + dx} ${fromY}, ${toX - dx} ${toY}, ${toX} ${toY}`;
}

export function SceneNodeGraph({
  scenes,
  selectedSceneId,
  assetMetas,
  assetUrls,
  onSelectScene,
  onAddChildScene,
  onUpdateScene,
  onAssignAssetToScene,
  onUploadFileToScene,
}: SceneNodeGraphProps) {
  const {t} = useI18n();
  const {draggingAsset, endAssetDrag} = useDragAsset();
  const {startPointerDrag} = usePointerDrag();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const edgePathRefs = useRef<Map<string, SVGPathElement>>(new Map());
  const edgeCircleRefs = useRef<Map<string, SVGCircleElement>>(new Map());
  const edgeTextRefs = useRef<Map<string, SVGTextElement>>(new Map());
  const [dropHoverSceneId, setDropHoverSceneId] = useState<string | null>(null);

  const treeEntries = useMemo(() => buildSceneTree(scenes), [scenes]);

  const computedPositions = useMemo(() => {
    const posMap = new Map<string, {x: number; y: number}>();
    const depthRowCounts = new Map<number, number>();

    treeEntries.forEach((entry, orderIdx) => {
      const col = Math.max(0, entry.depth);
      const row = depthRowCounts.get(col) ?? orderIdx;
      depthRowCounts.set(col, row + 1);
      const fallback = {
        x: 28 + col * 260,
        y: 28 + orderIdx * 126,
      };
      const basePos = entry.scene.nodePosition ?? fallback;
      posMap.set(entry.scene.id, basePos);
    });

    return posMap;
  }, [treeEntries]);

  const canvasBounds = useMemo(() => {
    let maxX = 640;
    let maxY = 340;
    for (const pos of computedPositions.values()) {
      maxX = Math.max(maxX, pos.x + NODE_WIDTH + 60);
      maxY = Math.max(maxY, pos.y + NODE_HEIGHT + 60);
    }
    return {width: maxX, height: maxY};
  }, [computedPositions]);

  const handleAutoLayout = () => {
    const depthSlots = new Map<number, number>();
    treeEntries.forEach((entry) => {
      const col = Math.max(0, entry.depth);
      const row = depthSlots.get(col) ?? 0;
      depthSlots.set(col, row + 1);
      onUpdateScene(entry.scene.id, {
        nodePosition: {
          x: 28 + col * 264,
          y: 28 + row * 128,
        },
      });
    });
  };

  const nodeMetaMap = useMemo(() => {
    const sceneMap = new Map(scenes.map((s) => [s.id, s]));
    const map = new Map<
      string,
      {warningCount: number; endsStory: boolean}
    >();

    scenes.forEach((scene, idx) => {
      const choices = scene.choices ?? [];
      const unlinkedChoices = choices.filter(
        (ch) => !ch.targetSceneId || (ch.targetSceneId !== '__end__' && !sceneMap.has(ch.targetSceneId)),
      ).length;
      const hasDeadNext = Boolean(
        scene.nextSceneId &&
          scene.nextSceneId !== '__end__' &&
          (!sceneMap.has(scene.nextSceneId) || scene.nextSceneId === scene.id),
      );
      const warningCount = unlinkedChoices + (hasDeadNext ? 1 : 0);

      let endsStory = false;
      if (choices.length > 0) {
        endsStory = choices.every((ch) => ch.targetSceneId === '__end__');
      } else if (!hasDeadNext) {
        endsStory =
          scene.nextSceneId === '__end__' ||
          resolveNextSceneIndex(scenes, idx) === 'ended';
      }

      map.set(scene.id, {warningCount, endsStory});
    });

    return map;
  }, [scenes]);

  // Build visual edges: parent-child links + choice/nextSceneId + implicit auto transitions
  const edges = useMemo(() => {
    const list: Array<{
      id: string;
      fromSceneId: string;
      toSceneId: string;
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
      label?: string;
      kind: 'parent' | 'choice' | 'next' | 'implicit';
    }> = [];
    const sceneMap = new Map(scenes.map((s) => [s.id, s]));

    scenes.forEach((scene, sceneIdx) => {
      const toPos = computedPositions.get(scene.id);
      if (!toPos) return;

      if (scene.parentId && sceneMap.has(scene.parentId)) {
        const fromPos = computedPositions.get(scene.parentId);
        if (fromPos) {
          list.push({
            id: `parent-${scene.parentId}-${scene.id}`,
            fromSceneId: scene.parentId,
            toSceneId: scene.id,
            fromX: fromPos.x + NODE_WIDTH,
            fromY: fromPos.y + NODE_HEIGHT * 0.4,
            toX: toPos.x,
            toY: toPos.y + NODE_HEIGHT * 0.5,
            kind: 'parent',
          });
        }
      }

      if (scene.choices && scene.choices.length > 0) {
        scene.choices.forEach((ch, idx) => {
          if (!ch.targetSceneId || ch.targetSceneId === '__end__') return;
          const targetPos = computedPositions.get(ch.targetSceneId);
          const fromPos = computedPositions.get(scene.id);
          if (!targetPos || !fromPos) return;
          list.push({
            id: `choice-${scene.id}-${ch.id}`,
            fromSceneId: scene.id,
            toSceneId: ch.targetSceneId,
            fromX: fromPos.x + NODE_WIDTH,
            fromY: fromPos.y + NODE_HEIGHT * 0.68 + idx * 4,
            toX: targetPos.x,
            toY: targetPos.y + NODE_HEIGHT * 0.5,
            label: ch.label,
            kind: 'choice',
          });
        });
      } else if (scene.nextSceneId && scene.nextSceneId !== '__end__') {
        const targetPos = computedPositions.get(scene.nextSceneId);
        const fromPos = computedPositions.get(scene.id);
        if (targetPos && fromPos) {
          list.push({
            id: `next-${scene.id}-${scene.nextSceneId}`,
            fromSceneId: scene.id,
            toSceneId: scene.nextSceneId,
            fromX: fromPos.x + NODE_WIDTH,
            fromY: fromPos.y + NODE_HEIGHT * 0.65,
            toX: targetPos.x,
            toY: targetPos.y + NODE_HEIGHT * 0.5,
            kind: 'next',
          });
        }
      } else if (!scene.nextSceneId) {
        const implicitIdx = resolveNextSceneIndex(scenes, sceneIdx);
        if (typeof implicitIdx === 'number') {
          const targetScene = scenes[implicitIdx];
          const targetPos = targetScene ? computedPositions.get(targetScene.id) : undefined;
          const fromPos = computedPositions.get(scene.id);
          if (targetScene && targetPos && fromPos) {
            list.push({
              id: `implicit-${scene.id}-${targetScene.id}`,
              fromSceneId: scene.id,
              toSceneId: targetScene.id,
              fromX: fromPos.x + NODE_WIDTH,
              fromY: fromPos.y + NODE_HEIGHT * 0.65,
              toX: targetPos.x,
              toY: targetPos.y + NODE_HEIGHT * 0.5,
              label: t('sceneNodes.implicitAutoEdge'),
              kind: 'implicit',
            });
          }
        }
      }
    });
    return list;
  }, [scenes, computedPositions, t]);

  const handleNodePointerDown = useCallback(
    (
      e: React.PointerEvent<HTMLDivElement>,
      sceneId: string,
      origX: number,
      origY: number,
    ) => {
      if ((e.target as HTMLElement).closest('button')) return;

      const nodeEl = nodeRefs.current.get(sceneId) ?? e.currentTarget;
      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const connectedEdges = edges.filter(
        (edge) => edge.fromSceneId === sceneId || edge.toSceneId === sceneId,
      );

      let moved = false;
      let appliedDx = 0;
      let appliedDy = 0;

      nodeEl.style.willChange = 'transform';
      nodeEl.style.zIndex = '20';
      nodeEl.style.cursor = 'grabbing';

      const applyEdgePositions = (dxOffset: number, dyOffset: number) => {
        for (const edge of connectedEdges) {
          const fx = edge.fromSceneId === sceneId ? edge.fromX + dxOffset : edge.fromX;
          const fy = edge.fromSceneId === sceneId ? edge.fromY + dyOffset : edge.fromY;
          const tx = edge.toSceneId === sceneId ? edge.toX + dxOffset : edge.toX;
          const ty = edge.toSceneId === sceneId ? edge.toY + dyOffset : edge.toY;

          const pathEl = edgePathRefs.current.get(edge.id);
          if (pathEl) {
            pathEl.setAttribute('d', buildEdgePath(fx, fy, tx, ty));
          }
          if (edge.toSceneId === sceneId) {
            const circleEl = edgeCircleRefs.current.get(edge.id);
            if (circleEl) {
              circleEl.setAttribute('cx', String(tx));
              circleEl.setAttribute('cy', String(ty));
            }
          }
          const textEl = edgeTextRefs.current.get(edge.id);
          if (textEl) {
            textEl.setAttribute('x', String((fx + tx) / 2));
            textEl.setAttribute('y', String((fy + ty) / 2 - 6));
          }
        }
      };

      startPointerDrag({
        event: e,
        onMove: ({clientX, clientY}) => {
          const rawDx = clientX - startClientX;
          const rawDy = clientY - startClientY;
          if (!moved && Math.hypot(rawDx, rawDy) > 4) {
            moved = true;
          }
          const nextX = Math.max(16, origX + rawDx);
          const nextY = Math.max(16, origY + rawDy);
          appliedDx = nextX - origX;
          appliedDy = nextY - origY;

          nodeEl.style.transform = `translate3d(${appliedDx}px, ${appliedDy}px, 0)`;
          applyEdgePositions(appliedDx, appliedDy);
        },
        onEnd: ({reason}) => {
          nodeEl.style.transform = '';
          nodeEl.style.willChange = '';
          nodeEl.style.zIndex = '';
          nodeEl.style.cursor = '';

          if (moved) {
            const finalPos = {
              x: Math.max(16, Math.round(origX + appliedDx)),
              y: Math.max(16, Math.round(origY + appliedDy)),
            };
            onUpdateScene(sceneId, {nodePosition: finalPos});
          } else {
            applyEdgePositions(0, 0);
            if (reason === 'pointerup') {
              onSelectScene(sceneId);
            }
          }
        },
      });
    },
    [edges, startPointerDrag, onUpdateScene, onSelectScene],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] text-[var(--ui-text-muted)]">
            {t('sceneNodes.dragNodeHint')}
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[10px] text-[var(--ui-text-subtle)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded bg-[var(--ui-accent)]" />
              <span>{t('sceneNodes.legendExplicit')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 border-t border-dashed border-[var(--ui-text-subtle)]" />
              <span>{t('sceneNodes.legendImplicit')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 border-t border-dotted border-[var(--ui-border-strong)]" />
              <span>{t('sceneNodes.legendParent')}</span>
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleAutoLayout}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] whitespace-nowrap"
        >
          <LayoutGrid className="h-3 w-3 text-[var(--ui-accent-fg)]" />
          <span>{t('sceneNodes.autoLayoutBtn')}</span>
        </button>
      </div>

      <div
        ref={containerRef}
        style={{
          backgroundImage:
            'radial-gradient(circle, var(--ui-border) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
        className="relative h-[360px] w-full overflow-auto select-none"
      >
        <div
          className="relative"
          style={{
            width: `${canvasBounds.width}px`,
            height: `${canvasBounds.height}px`,
          }}
        >
          {/* SVG Connectors */}
          <svg
            aria-hidden="true"
            width={canvasBounds.width}
            height={canvasBounds.height}
            className="pointer-events-none absolute inset-0"
          >
            {edges.map((edge) => {
              const d = buildEdgePath(edge.fromX, edge.fromY, edge.toX, edge.toY);
              const midX = (edge.fromX + edge.toX) / 2;
              const midY = (edge.fromY + edge.toY) / 2;
              const strokeColor =
                edge.kind === 'choice'
                  ? 'var(--ui-accent)'
                  : edge.kind === 'next'
                    ? 'var(--ui-success)'
                    : edge.kind === 'implicit'
                      ? 'var(--ui-text-subtle)'
                      : 'var(--ui-border-strong)';
              const dashArray =
                edge.kind === 'implicit'
                  ? '6 4'
                  : edge.kind === 'parent'
                    ? '2 3'
                    : undefined;
              return (
                <g key={edge.id}>
                  <path
                    ref={(el) => {
                      if (el) edgePathRefs.current.set(edge.id, el);
                      else edgePathRefs.current.delete(edge.id);
                    }}
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={edge.kind === 'choice' ? 2 : 1.5}
                    strokeDasharray={dashArray}
                    strokeOpacity={edge.kind === 'parent' ? 0.65 : edge.kind === 'implicit' ? 0.72 : 0.9}
                  />
                  <circle
                    ref={(el) => {
                      if (el) edgeCircleRefs.current.set(edge.id, el);
                      else edgeCircleRefs.current.delete(edge.id);
                    }}
                    cx={edge.toX}
                    cy={edge.toY}
                    r={edge.kind === 'implicit' ? 2.8 : 3.5}
                    fill={
                      edge.kind === 'choice'
                        ? 'var(--ui-accent)'
                        : edge.kind === 'next'
                          ? 'var(--ui-success)'
                          : edge.kind === 'implicit'
                            ? 'var(--ui-text-subtle)'
                            : 'var(--ui-text-muted)'
                    }
                  />
                  {edge.label && (
                    <text
                      ref={(el) => {
                        if (el) edgeTextRefs.current.set(edge.id, el);
                        else edgeTextRefs.current.delete(edge.id);
                      }}
                      x={midX}
                      y={midY - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fill={edge.kind === 'implicit' ? 'var(--ui-text-subtle)' : 'var(--ui-text-muted)'}
                      className="font-sans"
                    >
                      {edge.label.length > 18 ? `${edge.label.slice(0, 17)}…` : edge.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Draggable Scene Node Cards */}
          {treeEntries.map((entry) => {
            const {scene, index, virtualPath, childCount} = entry;
            const pos = computedPositions.get(scene.id) ?? {x: 28, y: 28};
            const isSelected = selectedSceneId === scene.id;
            const isDropTarget = dropHoverSceneId === scene.id;
            const bgMeta = scene.backgroundAssetId
              ? assetMetas.find((m) => m.assetId === scene.backgroundAssetId)
              : undefined;
            const bgUrl = scene.backgroundAssetId ? assetUrls[scene.backgroundAssetId] : undefined;
            const displayTitle =
              scene.title.trim() || t('stepScene.sceneFallbackTitle', {index: index + 1});
            const choiceCount = scene.choices?.length ?? 0;
            const nodeMeta = nodeMetaMap.get(scene.id) ?? {warningCount: 0, endsStory: false};

            return (
              <div
                key={scene.id}
                ref={(el) => {
                  if (el) nodeRefs.current.set(scene.id, el);
                  else nodeRefs.current.delete(scene.id);
                }}
                onPointerDown={(e) => handleNodePointerDown(e, scene.id, pos.x, pos.y)}
                onDragOver={(e) => {
                  if (isDraggingKind(e.dataTransfer, draggingAsset)) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'copy';
                    setDropHoverSceneId(scene.id);
                  }
                }}
                onDragLeave={() => {
                  if (dropHoverSceneId === scene.id) setDropHoverSceneId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropHoverSceneId(null);
                  const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
                  if (payload) {
                    onAssignAssetToScene(scene.id, payload.assetId, payload.kind, payload.fileName);
                    endAssetDrag();
                    return;
                  }
                  const file = e.dataTransfer.files?.[0];
                  if (file && onUploadFileToScene) {
                    const kind: AssetKind | null = file.type.startsWith('audio/')
                      ? 'audio'
                      : file.type.startsWith('image/')
                        ? 'image'
                        : null;
                    if (kind) onUploadFileToScene(scene.id, file, kind);
                  }
                }}
                style={{
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  width: `${NODE_WIDTH}px`,
                  height: `${NODE_HEIGHT}px`,
                  touchAction: 'none',
                }}
                className={`touch-none select-none absolute flex cursor-grab flex-col justify-between rounded-lg border p-2.5 transition-colors active:cursor-grabbing ${
                  isDropTarget
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]'
                    : isSelected
                      ? 'border-[var(--ui-accent)] bg-[var(--ui-surface)] ring-1 ring-[var(--ui-accent)]'
                      : nodeMeta.warningCount > 0
                        ? 'border-[var(--ui-warning-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-accent-border)]'
                        : 'border-[var(--ui-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-border-strong)]'
                }`}
              >
                <div className="flex items-start gap-2">
                  {bgUrl ? (
                    <img
                      src={bgUrl}
                      alt=""
                      draggable={false}
                      referrerPolicy="no-referrer"
                      style={{imageRendering: bgMeta?.pixelArt ? 'pixelated' : 'auto'}}
                      className="h-9 w-12 shrink-0 rounded border border-[var(--ui-border)] object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-12 shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] text-[var(--ui-text-subtle)]">
                      <ImageIcon className="h-3.5 w-3.5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="font-studio-mono text-[10px] font-bold text-[var(--ui-accent-fg)] tabular-nums">
                          #{index + 1}
                        </span>
                        <span className="truncate text-xs font-semibold text-[var(--ui-text)]">
                          {displayTitle}
                        </span>
                      </div>
                      {nodeMeta.warningCount > 0 && (
                        <span
                          title={t('sceneNodes.nodeWarningAria', {count: nodeMeta.warningCount})}
                          className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[var(--ui-warning-soft)] px-1 py-0.5 text-[9px] font-semibold text-[var(--ui-warning-text)] tabular-nums"
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                          {nodeMeta.warningCount}
                        </span>
                      )}
                    </div>
                    <div className="font-studio-mono truncate text-[10px] text-[var(--ui-text-subtle)]">
                      /{virtualPath}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-1.5 text-[10px] text-[var(--ui-text-muted)]">
                  <span className="flex items-center gap-1.5 truncate tabular-nums">
                    {scene.musicMode === 'custom' && scene.musicAssetId && (
                      <Music className="h-3 w-3 shrink-0 text-[var(--ui-accent-fg)]" />
                    )}
                    {childCount > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <GitBranch className="h-3 w-3" />
                        {childCount}
                      </span>
                    )}
                    {choiceCount > 0 && (
                      <span>{t('sceneNodes.choiceCountTag', {count: choiceCount})}</span>
                    )}
                    {childCount === 0 && choiceCount === 0 && !nodeMeta.endsStory && (
                      <span>{t('stepScene.charCount', {count: scene.characters.length})}</span>
                    )}
                    {nodeMeta.endsStory && (
                      <span className="inline-flex items-center gap-0.5 text-[var(--ui-text-subtle)]">
                        <Flag className="h-2.5 w-2.5" />
                        <span>{t('sceneNodes.nodeEndTag')}</span>
                      </span>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddChildScene(scene.id);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] hover:text-[var(--ui-accent-fg)] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-2.5 w-2.5" />
                    <span>{t('sceneNodes.addChildBtn')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
