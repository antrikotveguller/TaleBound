import {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Folder,
  FolderOpen,
  FolderPlus,
  GripVertical,
  Image as ImageIcon,
  Music,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  TALEBOUND_ASSET_MIME,
  readDraggedAsset,
  useDragAsset,
} from '../context/DragAssetContext';
import {useI18n} from '../i18n/I18nContext';
import {AssetKind, AssetMeta, TaleboundProject} from '../types/project';
import {formatBytesTr} from '../utils/formatters';
import {isSvgOrMarkupFile} from '../utils/mediaProcessor';
import {
  buildAssetUsageCountMap,
  DEFAULT_MEDIA_FOLDERS,
  getProjectMediaFolders,
  inferAssetFolder,
} from '../utils/virtualFs';

const MEDIA_PAGE_SIZE = 48;

interface MediaExplorerWindowProps {
  isOpen: boolean;
  project: TaleboundProject;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  onClose: () => void;
  onCreateFolder: (folderPath: string) => void;
  onDeleteFolder: (folderPath: string) => void;
  onMoveAssetToFolder: (assetId: string, folderPath: string) => void;
  onDeleteAsset: (assetId: string) => Promise<void>;
  onTogglePixelArt: (assetId: string, pixelArt: boolean) => void;
  onEnsureAssetUrls?: (assetIds: string[]) => void;
  onUploadAsset: (
    file: File,
    kind: AssetKind,
    options?: {pixelArt?: boolean; folderPath?: string; forceMoveFolder?: boolean},
  ) => Promise<AssetMeta | null>;
}

type FilterMode = 'all' | 'image' | 'audio';

function detectFileKind(file: File): AssetKind | null {
  if (isSvgOrMarkupFile(file)) {
    return null;
  }
  if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif)$/i.test(file.name)) {
    return 'image';
  }
  if (file.type.startsWith('audio/') || /\.(mp3|ogg|wav|m4a|aac|flac|webm)$/i.test(file.name)) {
    return 'audio';
  }
  return null;
}

export function MediaExplorerWindow({
  isOpen,
  project,
  assetMetas,
  assetUrls,
  onClose,
  onCreateFolder,
  onDeleteFolder,
  onMoveAssetToFolder,
  onDeleteAsset,
  onTogglePixelArt,
  onEnsureAssetUrls,
  onUploadAsset,
}: MediaExplorerWindowProps) {
  const {lang, t} = useI18n();
  const {draggingAsset, startAssetDrag, endAssetDrag} = useDragAsset();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFolder, setSelectedFolder] = useState<string>('__all__');
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<FilterMode>('all');
  const [newFolderInput, setNewFolderInput] = useState('');
  const [dropTargetFolder, setDropTargetFolder] = useState<string | null>(null);
  const [isGridDropOver, setIsGridDropOver] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{
    meta: AssetMeta;
    usageCount: number;
  } | null>(null);
  const [isDeletingAsset, setIsDeletingAsset] = useState(false);
  const [failedThumbUrls, setFailedThumbUrls] = useState<Record<string, boolean>>({});
  const [visibleLimit, setVisibleLimit] = useState<number>(MEDIA_PAGE_SIZE);

  useEffect(() => {
    setVisibleLimit(MEDIA_PAGE_SIZE);
  }, [selectedFolder, searchQuery, kindFilter, isOpen]);

  useEffect(() => {
    if (!pendingDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeletingAsset) {
        e.preventDefault();
        setPendingDelete(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingDelete, isDeletingAsset]);

  const folders = useMemo(
    () => (isOpen ? getProjectMediaFolders(project) : []),
    [isOpen, project],
  );

  const assetFolderMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!isOpen) return map;
    for (const meta of assetMetas) {
      map.set(meta.assetId, inferAssetFolder(meta, project));
    }
    return map;
  }, [isOpen, assetMetas, project]);

  const assetUsageCounts = useMemo(
    () => (isOpen ? buildAssetUsageCountMap(project) : new Map<string, number>()),
    [isOpen, project],
  );

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (!isOpen) return counts;
    for (const f of folders) counts.set(f, 0);
    for (const folder of assetFolderMap.values()) {
      counts.set(folder, (counts.get(folder) ?? 0) + 1);
    }
    return counts;
  }, [isOpen, folders, assetFolderMap]);

  const filteredAssets = useMemo(() => {
    if (!isOpen) return [];
    const q = searchQuery.trim().toLowerCase();
    return assetMetas.filter((meta) => {
      if (kindFilter !== 'all' && meta.kind !== kindFilter) return false;
      const folder = assetFolderMap.get(meta.assetId) ?? 'misc';
      if (selectedFolder !== '__all__' && folder !== selectedFolder) return false;
      if (q && !meta.fileName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [isOpen, assetMetas, assetFolderMap, kindFilter, searchQuery, selectedFolder]);

  const visibleAssets = useMemo(
    () => filteredAssets.slice(0, visibleLimit),
    [filteredAssets, visibleLimit],
  );

  const remainingAssetCount = Math.max(0, filteredAssets.length - visibleAssets.length);

  useEffect(() => {
    if (!isOpen || !onEnsureAssetUrls) return;
    // Hydrate the most recent page slice (up to 48 thumbnails) to stay within Object URL budget.
    const start = Math.max(0, visibleAssets.length - MEDIA_PAGE_SIZE);
    const visibleImageIds = visibleAssets
      .slice(start)
      .filter((meta) => meta.kind === 'image')
      .map((meta) => meta.assetId);
    if (visibleImageIds.length > 0) {
      onEnsureAssetUrls(visibleImageIds);
    }
  }, [isOpen, visibleAssets, onEnsureAssetUrls]);

  if (!isOpen) return null;

  const formatFolderDisplay = (folder: string) => {
    if ((DEFAULT_MEDIA_FOLDERS as readonly string[]).includes(folder)) {
      return t(`mediaExplorer.folderLabels.${folder}`);
    }
    return `${folder}/`;
  };

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderInput.trim()) return;
    onCreateFolder(newFolderInput);
    setNewFolderInput('');
  };

  const resolveUploadFolder = (kind: AssetKind): string => {
    if (selectedFolder !== '__all__') return selectedFolder;
    return kind === 'audio' ? 'audio' : 'backgrounds';
  };

  const handleFilesUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const forceMoveFolder = selectedFolder !== '__all__';
    for (const file of Array.from(fileList)) {
      const kind = detectFileKind(file);
      if (!kind) continue;
      await onUploadAsset(file, kind, {
        folderPath: resolveUploadFolder(kind),
        forceMoveFolder,
      });
    }
  };

  const handleRequestDeleteAsset = (meta: AssetMeta, usageCount: number) => {
    if (usageCount > 0) {
      setPendingDelete({meta, usageCount});
      return;
    }
    void onDeleteAsset(meta.assetId);
  };

  const handleConfirmDeleteAsset = async () => {
    if (!pendingDelete || isDeletingAsset) return;
    setIsDeletingAsset(true);
    try {
      await onDeleteAsset(pendingDelete.meta.assetId);
      setPendingDelete(null);
    } finally {
      setIsDeletingAsset(false);
    }
  };

  return (
    <section
      aria-label={t('mediaExplorer.title')}
      className="border-b border-[var(--ui-border)] bg-[var(--ui-bg-subtle)]"
    >
      <div className="mx-auto w-full max-w-[1680px] px-3 py-4 sm:px-6 lg:px-8">
        <div
          style={{boxShadow: 'var(--ui-card-shadow)'}}
          className="overflow-hidden rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)]"
        >
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <FolderOpen className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-display text-sm font-semibold text-[var(--ui-text)]">
                    {t('mediaExplorer.title')}
                  </h2>
                  <span className="font-studio-mono text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                    ({assetMetas.length})
                  </span>
                </div>
                <p className="truncate text-[11px] text-[var(--ui-text-muted)]">
                  {t('mediaExplorer.subtitle')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden text-[11px] text-[var(--ui-accent-fg)] xl:inline">
                {t('mediaExplorer.dragHint')}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,.mp3,.ogg,.wav,.m4a,audio/*"
                onChange={async (e) => {
                  await handleFilesUpload(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{t('mediaExplorer.uploadHere')}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('mediaExplorer.closeBtn')}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)] whitespace-nowrap shrink-0"
              >
                <X className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('mediaExplorer.closeBtn')}</span>
              </button>
            </div>
          </div>

          {/* Explorer Body: Folder Sidebar + File Pane */}
          <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]">
            {/* Virtual Directory Tree */}
            <aside className="min-w-0 border-b border-[var(--ui-border)] bg-[var(--ui-bg-subtle)] p-3 md:border-r md:border-b-0">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedFolder('__all__')}
                  className={`tb-text-left flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                    selectedFolder === '__all__'
                      ? 'bg-[var(--ui-accent-soft)] font-semibold text-[var(--ui-accent-fg)]'
                      : 'text-[var(--ui-text)] hover:bg-[var(--ui-surface-hover)]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <FolderOpen className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t('mediaExplorer.folderAll')}</span>
                  </span>
                  <span className="font-studio-mono text-[11px] opacity-75 tabular-nums">
                    {assetMetas.length}
                  </span>
                </button>

                {folders.map((folder) => {
                  const isActive = selectedFolder === folder;
                  const isDefault = (DEFAULT_MEDIA_FOLDERS as readonly string[]).includes(folder);
                  const isDropOver = dropTargetFolder === folder;
                  const count = folderCounts.get(folder) ?? 0;

                  return (
                    <div
                      key={folder}
                      onDragOver={(e) => {
                        if (draggingAsset || Array.from(e.dataTransfer.types).includes(TALEBOUND_ASSET_MIME)) {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          setDropTargetFolder(folder);
                        }
                      }}
                      onDragLeave={() => {
                        if (dropTargetFolder === folder) setDropTargetFolder(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDropTargetFolder(null);
                        const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
                        if (payload) {
                          onMoveAssetToFolder(payload.assetId, folder);
                          endAssetDrag();
                        }
                      }}
                      className={`group flex items-center justify-between gap-1 rounded-lg border px-2 py-1 text-xs transition-colors ${
                        isDropOver
                          ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]'
                          : isActive
                            ? 'border-[var(--ui-accent-border)] bg-[var(--ui-surface)] font-semibold text-[var(--ui-text)]'
                            : 'border-transparent text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedFolder(folder)}
                        className="flex min-w-0 flex-1 items-center gap-2 py-0.5 text-start"
                      >
                        <Folder
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isActive || isDropOver ? 'text-[var(--ui-accent-fg)]' : ''
                          }`}
                        />
                        <span className="font-studio-mono truncate text-[11px]">
                          {formatFolderDisplay(folder)}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-studio-mono text-[11px] opacity-75 tabular-nums">
                          {count}
                        </span>
                        {!isDefault && (
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedFolder === folder) setSelectedFolder('__all__');
                              onDeleteFolder(folder);
                            }}
                            aria-label={t('mediaExplorer.deleteFolderAria', {folder})}
                            className="rounded p-0.5 text-[var(--ui-text-muted)] hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Create New Virtual Folder */}
              <form
                onSubmit={handleCreateFolderSubmit}
                className="mt-3 border-t border-[var(--ui-border)] pt-3"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newFolderInput}
                    onChange={(e) => setNewFolderInput(e.target.value)}
                    placeholder={t('mediaExplorer.newFolderPlaceholder')}
                    className="font-studio-mono min-w-0 flex-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-[11px] text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    title={t('mediaExplorer.createFolderBtn')}
                    aria-label={t('mediaExplorer.createFolderBtn')}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-accent-fg)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)]"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </aside>

            {/* Right Pane: Filter Bar + Draggable Asset Grid */}
            <div
              onDragOver={(e) => {
                if (Array.from(e.dataTransfer.types).includes('Files')) {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'copy';
                  setIsGridDropOver(true);
                }
              }}
              onDragLeave={() => setIsGridDropOver(false)}
              onDrop={async (e) => {
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  e.preventDefault();
                  setIsGridDropOver(false);
                  await handleFilesUpload(e.dataTransfer.files);
                }
              }}
              className={`flex min-w-0 flex-col p-3.5 ${
                isGridDropOver ? 'bg-[var(--ui-accent-soft)]' : ''
              }`}
            >
              {/* Search & Type Filter Bar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="relative min-w-[180px] flex-1 max-w-xs">
                  <Search className="pointer-events-none absolute top-1/2 start-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-text-subtle)]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('mediaExplorer.searchPlaceholder')}
                    className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] py-1.5 pe-2.5 ps-8 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-0.5">
                  {(
                    [
                      {id: 'all', label: t('mediaExplorer.filterAll')},
                      {id: 'image', label: t('mediaExplorer.filterImages')},
                      {id: 'audio', label: t('mediaExplorer.filterAudio')},
                    ] as {id: FilterMode; label: string}[]
                  ).map((tab) => {
                    const active = kindFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setKindFilter(tab.id)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                            : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Files Grid */}
              {filteredAssets.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] px-4 py-8 text-center">
                  <ImageIcon className="mb-2 h-5 w-5 text-[var(--ui-text-muted)]" />
                  <p className="text-xs text-[var(--ui-text-muted)]">
                    {t('mediaExplorer.emptyFolder')}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--ui-text-subtle)]">
                    {t('mediaExplorer.uploadDropHint')}
                  </p>
                </div>
              ) : (
                <>
                <div className="grid max-h-[300px] grid-cols-1 gap-2.5 overflow-y-auto pe-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {visibleAssets.map((meta) => {
                    const url = assetUrls[meta.assetId];
                    const folder = assetFolderMap.get(meta.assetId) ?? 'misc';
                    const usageCount = assetUsageCounts.get(meta.assetId) ?? 0;

                    return (
                      <div
                        key={meta.assetId}
                        draggable
                        onDragStart={(e) => {
                          startAssetDrag({
                            assetId: meta.assetId,
                            kind: meta.kind,
                            fileName: meta.fileName,
                          });
                          e.dataTransfer.setData(
                            TALEBOUND_ASSET_MIME,
                            JSON.stringify({
                              assetId: meta.assetId,
                              kind: meta.kind,
                              fileName: meta.fileName,
                            }),
                          );
                          e.dataTransfer.effectAllowed = 'copyMove';
                        }}
                        onDragEnd={() => endAssetDrag()}
                        className="group flex cursor-grab flex-col justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-2.5 transition-colors hover:border-[var(--ui-accent-border)] active:cursor-grabbing"
                      >
                        <div className="flex items-start gap-2.5">
                          {meta.kind === 'image' && url && !failedThumbUrls[url] ? (
                            <div
                              style={{
                                backgroundImage:
                                  'linear-gradient(45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.06) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.06) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.06) 75%)',
                                backgroundSize: '12px 12px',
                                backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
                              }}
                              className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--ui-border)] bg-[var(--ui-stage-backdrop)]"
                            >
                              <img
                                src={url}
                                alt={meta.fileName}
                                loading="lazy"
                                decoding="async"
                                draggable={false}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedThumbUrls((prev) => ({...prev, [url]: true}))
                                }
                                style={{imageRendering: meta.pixelArt ? 'pixelated' : 'auto'}}
                                className="h-full w-full object-contain"
                              />
                            </div>
                          ) : meta.kind === 'image' ? (
                            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)]">
                              <ImageIcon className="h-5 w-5" />
                            </div>
                          ) : (
                            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]">
                              <Music className="h-5 w-5" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-1">
                              <div className="truncate text-xs font-medium text-[var(--ui-text)]">
                                {meta.fileName}
                              </div>
                              <GripVertical className="h-3.5 w-3.5 shrink-0 text-[var(--ui-text-subtle)] group-hover:text-[var(--ui-accent-fg)]" />
                            </div>
                            <div className="mt-0.5 text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                              {formatBytesTr(meta.size, lang)}
                              {meta.width && meta.height ? ` · ${meta.width}×${meta.height}` : ''}
                              {meta.hasAlpha ? ` · ${t('mediaExplorer.alphaTag')}` : ''}
                              {usageCount > 0 ? (
                                <span className="text-[var(--ui-accent-fg)]">
                                  {` · ${t('mediaExplorer.usageCountTag', {count: usageCount})}`}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-[var(--ui-border)] pt-2">
                          <select
                            aria-label={`${meta.fileName} ${t('mediaExplorer.moveFolderLabel')}`}
                            value={folder}
                            onChange={(e) => onMoveAssetToFolder(meta.assetId, e.target.value)}
                            className="font-studio-mono min-w-0 flex-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-1 text-[10px] text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                          >
                            {folders.map((f) => (
                              <option key={f} value={f}>
                                {formatFolderDisplay(f)}
                              </option>
                            ))}
                          </select>

                          {meta.kind === 'image' && (
                            <label className="flex cursor-pointer items-center gap-1 text-[10px] text-[var(--ui-text-muted)] whitespace-nowrap">
                              <input
                                type="checkbox"
                                checked={Boolean(meta.pixelArt)}
                                onChange={(e) => onTogglePixelArt(meta.assetId, e.target.checked)}
                                className="h-3 w-3 rounded accent-[var(--ui-accent)]"
                              />
                              <span>{t('mediaExplorer.pixelArtTag')}</span>
                            </label>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRequestDeleteAsset(meta, usageCount)}
                            aria-label={t('mediaExplorer.deleteAssetAria', {name: meta.fileName})}
                            className="rounded p-1 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {remainingAssetCount > 0 && (
                  <div className="mt-2.5 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((prev) => prev + MEDIA_PAGE_SIZE)}
                      className="rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] px-4 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)]"
                    >
                      {t('mediaExplorer.showMoreBtn', {count: remainingAssetCount})}
                    </button>
                  </div>
                )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Asset Usage Confirmation Modal */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-asset-modal-title"
          onClick={() => {
            if (!isDeletingAsset) setPendingDelete(null);
          }}
          style={{backgroundColor: 'var(--ui-scrim)'}}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{boxShadow: 'var(--ui-modal-shadow)'}}
            className="w-full max-w-md rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-danger-soft)] text-[var(--ui-danger-text)]">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="delete-asset-modal-title"
                    className="font-display text-base font-semibold text-[var(--ui-text)]"
                  >
                    {t('mediaExplorer.deleteConfirmTitle')}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-[var(--ui-text-muted)]">
                    {pendingDelete.meta.fileName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeletingAsset}
                onClick={() => setPendingDelete(null)}
                aria-label={t('mediaExplorer.deleteConfirmCancel')}
                className="rounded-lg p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)] disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[var(--ui-text-muted)]">
              {t('mediaExplorer.deleteConfirmBody', {
                name: pendingDelete.meta.fileName,
                count: pendingDelete.usageCount,
              })}
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isDeletingAsset}
                onClick={() => setPendingDelete(null)}
                className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] disabled:opacity-40"
              >
                {t('mediaExplorer.deleteConfirmCancel')}
              </button>
              <button
                type="button"
                disabled={isDeletingAsset}
                onClick={() => void handleConfirmDeleteAsset()}
                className="rounded-lg border border-[var(--ui-danger-border)] bg-[var(--ui-danger)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:opacity-90 disabled:opacity-50"
              >
                {t('mediaExplorer.deleteConfirmSubmit')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
