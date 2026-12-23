import {useEffect, useMemo, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  FolderTree,
  GitBranch,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  isDraggingKind,
  readDraggedAsset,
  useDragAsset,
} from '../../../context/DragAssetContext';
import {useI18n} from '../../../i18n/I18nContext';
import {AssetKind, AssetMeta, SceneItem} from '../../../types/project';
import {buildSceneTree} from '../../../utils/virtualFs';
import {ConfirmDeleteSceneModal} from '../../ConfirmDeleteSceneModal';
import {SceneNodeGraph} from '../../SceneNodeGraph';

interface SceneFlowPanelProps {
  scenes: SceneItem[];
  selectedScene: SceneItem | null;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  onSelectScene: (sceneId: string) => void;
  onClearPointPickTarget: () => void;
  onAddScene: () => void;
  onAddChildScene: (
    parentSceneId: string,
    choiceLabel?: string,
    targetChoiceId?: string,
  ) => string | null;
  onMoveScene: (sceneId: string, direction: 'up' | 'down') => void;
  onDuplicateScene: (sceneId: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onUpdateScene: (sceneId: string, patch: Partial<SceneItem>) => void;
  onUploadAssetToPool: (
    file: File,
    kind: 'image' | 'audio',
    options?: {pixelArt?: boolean; folderPath?: string},
  ) => Promise<AssetMeta | null>;
  onEnsureAssetUrls?: (assetIds: (string | null | undefined)[]) => Promise<void> | void;
  onNotify?: (type: 'info' | 'success' | 'error', text: string) => void;
}

export function SceneFlowPanel({
  scenes,
  selectedScene,
  assetMetas,
  assetUrls,
  onSelectScene,
  onClearPointPickTarget,
  onAddScene,
  onAddChildScene,
  onMoveScene,
  onDuplicateScene,
  onDeleteScene,
  onUpdateScene,
  onUploadAssetToPool,
  onEnsureAssetUrls,
  onNotify,
}: SceneFlowPanelProps) {
  const {t} = useI18n();
  const {draggingAsset, endAssetDrag} = useDragAsset();
  const [flowViewMode, setFlowViewMode] = useState<'list' | 'nodes'>('list');
  const [dropRowSceneId, setDropRowSceneId] = useState<string | null>(null);
  const [pendingDeleteSceneId, setPendingDeleteSceneId] = useState<string | null>(null);

  useEffect(() => {
    if (flowViewMode !== 'nodes' || !onEnsureAssetUrls) return;
    void onEnsureAssetUrls(scenes.map((scene) => scene.backgroundAssetId));
  }, [flowViewMode, scenes, onEnsureAssetUrls]);

  const sceneTree = useMemo(() => buildSceneTree(scenes), [scenes]);

  const pendingDeleteScene = pendingDeleteSceneId
    ? scenes.find((s) => s.id === pendingDeleteSceneId) ?? null
    : null;
  const pendingDeleteSceneTitle = pendingDeleteScene
    ? pendingDeleteScene.title.trim() ||
      t('stepScene.sceneFallbackTitle', {
        index: Math.max(1, scenes.findIndex((s) => s.id === pendingDeleteScene.id) + 1),
      })
    : '';
  const pendingDeleteChildCount = pendingDeleteScene
    ? scenes.filter((s) => s.parentId === pendingDeleteScene.id).length
    : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold tracking-wide text-[var(--ui-text)]">
          {t('stepScene.flowHeading', {count: scenes.length})}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {scenes.length > 0 && (
            <div
              role="group"
              className="inline-flex rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setFlowViewMode('list')}
                aria-pressed={flowViewMode === 'list'}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  flowViewMode === 'list'
                    ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                    : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                }`}
              >
                <FolderTree className="h-3 w-3" />
                <span>{t('sceneNodes.viewList')}</span>
              </button>
              <button
                type="button"
                onClick={() => setFlowViewMode('nodes')}
                aria-pressed={flowViewMode === 'nodes'}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  flowViewMode === 'nodes'
                    ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                    : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                }`}
              >
                <Share2 className="h-3 w-3" />
                <span>{t('sceneNodes.viewNodes')}</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onAddScene}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t('stepScene.addScene')}</span>
          </button>
        </div>
      </div>

      {scenes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] p-6 text-center">
          <p className="text-xs text-[var(--ui-text-muted)]">{t('stepScene.emptyFlow')}</p>
          <button
            type="button"
            onClick={onAddScene}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-3.5 py-2 text-xs font-semibold text-[var(--ui-accent-text)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t('stepScene.createFirstScene')}</span>
          </button>
        </div>
      ) : flowViewMode === 'nodes' ? (
        <SceneNodeGraph
          scenes={scenes}
          selectedSceneId={selectedScene?.id ?? null}
          assetMetas={assetMetas}
          assetUrls={assetUrls}
          onSelectScene={(sceneId) => {
            onSelectScene(sceneId);
            onClearPointPickTarget();
          }}
          onAddChildScene={(parentId) => onAddChildScene(parentId)}
          onUpdateScene={onUpdateScene}
          onAssignAssetToScene={(sceneId, assetId, kind, fileName) => {
            if (kind === 'image') {
              onUpdateScene(sceneId, {backgroundAssetId: assetId});
              onNotify?.('success', t('dragDrop.assignedBgNotice', {fileName}));
            } else {
              onUpdateScene(sceneId, {musicMode: 'custom', musicAssetId: assetId});
              onNotify?.('success', t('dragDrop.assignedAudioNotice', {fileName}));
            }
          }}
          onUploadFileToScene={async (sceneId, file, kind) => {
            const asset = await onUploadAssetToPool(file, kind, {
              folderPath: kind === 'audio' ? 'audio' : 'backgrounds',
            });
            if (asset) {
              if (kind === 'image') {
                onUpdateScene(sceneId, {backgroundAssetId: asset.assetId});
              } else {
                onUpdateScene(sceneId, {musicMode: 'custom', musicAssetId: asset.assetId});
              }
            }
          }}
        />
      ) : (
        <ul className="space-y-2">
          {sceneTree.map((entry) => {
            const {scene, index, depth, virtualPath, childCount} = entry;
            const isSelected = selectedScene?.id === scene.id;
            const isDropHover = dropRowSceneId === scene.id;
            const displayTitle =
              scene.title.trim() || t('stepScene.sceneFallbackTitle', {index: index + 1});
            const choiceCount = scene.choices?.length ?? 0;

            return (
              <li
                key={scene.id}
                onDragOver={(e) => {
                  if (isDraggingKind(e.dataTransfer, draggingAsset)) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'copy';
                    setDropRowSceneId(scene.id);
                  }
                }}
                onDragLeave={() => {
                  if (dropRowSceneId === scene.id) setDropRowSceneId(null);
                }}
                onDrop={async (e) => {
                  e.preventDefault();
                  setDropRowSceneId(null);
                  const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
                  if (payload) {
                    if (payload.kind === 'image') {
                      onUpdateScene(scene.id, {backgroundAssetId: payload.assetId});
                      onNotify?.(
                        'success',
                        t('dragDrop.assignedBgNotice', {fileName: payload.fileName}),
                      );
                    } else {
                      onUpdateScene(scene.id, {
                        musicMode: 'custom',
                        musicAssetId: payload.assetId,
                      });
                      onNotify?.(
                        'success',
                        t('dragDrop.assignedAudioNotice', {fileName: payload.fileName}),
                      );
                    }
                    endAssetDrag();
                    return;
                  }
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    const kind: AssetKind | null = file.type.startsWith('audio/')
                      ? 'audio'
                      : file.type.startsWith('image/')
                        ? 'image'
                        : null;
                    if (kind) {
                      const asset = await onUploadAssetToPool(file, kind, {
                        folderPath: kind === 'audio' ? 'audio' : 'backgrounds',
                      });
                      if (asset) {
                        if (kind === 'image') {
                          onUpdateScene(scene.id, {backgroundAssetId: asset.assetId});
                        } else {
                          onUpdateScene(scene.id, {
                            musicMode: 'custom',
                            musicAssetId: asset.assetId,
                          });
                        }
                      }
                    }
                  }
                }}
                style={{marginLeft: `${Math.min(depth, 3) * 14}px`}}
                className={`flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors ${
                  isDropHover
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]'
                    : isSelected
                      ? 'border-[var(--ui-accent)] bg-[var(--ui-surface-2)]'
                      : 'border-[var(--ui-border)] bg-[var(--ui-surface)] hover:border-[var(--ui-border-strong)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectScene(scene.id);
                    onClearPointPickTarget();
                  }}
                  className="tb-text-left flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-bold tabular-nums ${
                      isSelected
                        ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                        : 'bg-[var(--ui-surface-2)] text-[var(--ui-text-muted)]'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {depth > 0 && (
                        <GitBranch className="h-3 w-3 shrink-0 text-[var(--ui-accent-fg)]" />
                      )}
                      <span className="truncate text-xs font-semibold text-[var(--ui-text)]">
                        {displayTitle}
                      </span>
                    </div>
                    <div className="truncate text-[11px] text-[var(--ui-text-muted)]">
                      <span className="font-studio-mono text-[10px] text-[var(--ui-text-subtle)]">
                        /{virtualPath}
                      </span>
                      {' · '}
                      {t('stepScene.charCount', {count: scene.characters.length})}
                      {childCount > 0 ? ` · ${t('sceneNodes.childCountTag', {count: childCount})}` : ''}
                      {choiceCount > 0 ? ` · ${t('sceneNodes.choiceCountTag', {count: choiceCount})}` : ''}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAddChildScene(scene.id)}
                    title={t('sceneNodes.addChildBtn')}
                    className="inline-flex items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-1.5 py-1 text-[10px] font-semibold text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-accent-border)] hover:text-[var(--ui-accent-fg)] whitespace-nowrap"
                  >
                    <Plus className="h-3 w-3" />
                    <span className="hidden sm:inline">{t('sceneNodes.addChildBtn')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => onMoveScene(scene.id, 'up')}
                    aria-label={t('stepScene.moveUpAria', {title: displayTitle})}
                    className="rounded p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)] disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === scenes.length - 1}
                    onClick={() => onMoveScene(scene.id, 'down')}
                    aria-label={t('stepScene.moveDownAria', {title: displayTitle})}
                    className="rounded p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)] disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateScene(scene.id)}
                    aria-label={t('stepScene.duplicateAria', {title: displayTitle})}
                    className="rounded p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={scenes.length <= 1}
                    onClick={() => setPendingDeleteSceneId(scene.id)}
                    title={
                      scenes.length <= 1
                        ? t('stepScene.cannotDeleteLastScene')
                        : t('stepScene.deleteAria', {title: displayTitle})
                    }
                    aria-label={
                      scenes.length <= 1
                        ? t('stepScene.cannotDeleteLastScene')
                        : t('stepScene.deleteAria', {title: displayTitle})
                    }
                    className="rounded p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)] disabled:pointer-events-none disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDeleteSceneModal
        isOpen={Boolean(pendingDeleteScene) && scenes.length > 1}
        sceneTitle={pendingDeleteSceneTitle}
        childCount={pendingDeleteChildCount}
        onConfirm={() => {
          if (pendingDeleteScene && scenes.length > 1) {
            onDeleteScene(pendingDeleteScene.id);
          }
          setPendingDeleteSceneId(null);
        }}
        onCancel={() => setPendingDeleteSceneId(null)}
      />
    </div>
  );
}
