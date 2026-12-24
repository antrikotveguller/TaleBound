import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Crosshair,
  Image as ImageIcon,
  MapPin,
  Play,
  Plus,
  Square,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  isDraggingKind,
  readDraggedAsset,
  useDragAsset,
} from '../../../context/DragAssetContext';
import {useBufferedRange} from '../../../hooks/useBufferedRange';
import {useI18n} from '../../../i18n/I18nContext';
import {
  AssetMeta,
  CharacterFlipMode,
  CharacterTimingMode,
  SceneCharacter,
  SceneItem,
  StageLocation,
  VisualEffectConfig,
  VisualEffectScope,
  VisualEffectTarget,
} from '../../../types/project';
import {formatBytesTr} from '../../../utils/formatters';
import {getAllStageLocations, getLocalizedLocationLabel} from '../../../utils/virtualFs';
import {DitherLabPanel, EffectCompareState} from '../../DitherLabPanel';

export type PointPickTarget = 'A' | 'B' | null;

function clampPercent(val: number): number {
  if (Number.isNaN(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val)));
}

interface SceneCharacterMotionPanelProps {
  scene: SceneItem;
  poolImages: AssetMeta[];
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  locations: StageLocation[];
  activeCharacterId: string | null;
  pointPickTarget: PointPickTarget;
  isMotionTesting: boolean;
  compareState: EffectCompareState;
  onChangeCompareState: (patch: Partial<EffectCompareState>) => void;
  onSelectCharacter: (characterId: string | null) => void;
  onSetPointPickTarget: (target: PointPickTarget) => void;
  onTriggerMotionTest: () => void;
  onStopMotionTest: () => void;
  onAddCharacter: (sceneId: string) => string | null;
  onUpdateCharacter: (
    sceneId: string,
    characterId: string,
    patch: Partial<SceneCharacter>,
  ) => void;
  onRemoveCharacter: (sceneId: string, characterId: string) => void;
  onAddStageLocation: (label: string, path: string, x: number, y: number) => StageLocation;
  onDeleteStageLocation: (locationId: string) => void;
  onUploadAssetToPool: (
    file: File,
    kind: 'image' | 'audio',
    options?: {pixelArt?: boolean; folderPath?: string},
  ) => Promise<AssetMeta | null>;
  onTogglePixelArt: (assetId: string, pixelArt: boolean) => void;
  onApplyEffect: (
    target: VisualEffectTarget,
    effect: VisualEffectConfig,
    scope: VisualEffectScope,
  ) => void;
  onNotify?: (type: 'info' | 'success' | 'error', text: string) => void;
}

export function SceneCharacterMotionPanel({
  scene,
  poolImages,
  assetMetas,
  assetUrls,
  locations,
  activeCharacterId,
  pointPickTarget,
  isMotionTesting,
  compareState,
  onChangeCompareState,
  onSelectCharacter,
  onSetPointPickTarget,
  onTriggerMotionTest,
  onStopMotionTest,
  onAddCharacter,
  onUpdateCharacter,
  onRemoveCharacter,
  onAddStageLocation,
  onDeleteStageLocation,
  onUploadAssetToPool,
  onTogglePixelArt,
  onApplyEffect,
  onNotify,
}: SceneCharacterMotionPanelProps) {
  const {lang, t} = useI18n();
  const {draggingAsset, endAssetDrag} = useDragAsset();
  const spriteUploadRef = useRef<HTMLInputElement>(null);
  const [uploadSpriteAsPixelArt, setUploadSpriteAsPixelArt] = useState(false);
  const [isSpriteDropOver, setIsSpriteDropOver] = useState(false);
  const [showManageLocations, setShowManageLocations] = useState(false);
  const [newLocLabel, setNewLocLabel] = useState('');
  const [newLocPath, setNewLocPath] = useState('');
  const [newLocX, setNewLocX] = useState(50);
  const [newLocY, setNewLocY] = useState(58);

  const allStageLocations = useMemo(() => getAllStageLocations({locations}), [locations]);
  const customLocations = useMemo(
    () => allStageLocations.filter((loc) => !loc.isBuiltIn),
    [allStageLocations],
  );

  // Keep active character synced with selected scene
  useEffect(() => {
    if (scene.characters.length === 0) {
      if (activeCharacterId !== null) onSelectCharacter(null);
      return;
    }
    const stillExists = scene.characters.some((c) => c.id === activeCharacterId);
    if (!stillExists) {
      onSelectCharacter(scene.characters[0].id);
    }
  }, [scene, activeCharacterId, onSelectCharacter]);

  const activeCharacter =
    scene.characters.find((c) => c.id === activeCharacterId) ?? scene.characters[0] ?? null;

  const scaleRange = useBufferedRange({
    value: activeCharacter?.scale ?? 100,
    onCommit: (nextVal) => {
      if (activeCharacter) {
        onUpdateCharacter(scene.id, activeCharacter.id, {scale: Math.round(nextVal)});
      }
    },
  });
  const durationRange = useBufferedRange({
    value: activeCharacter?.durationMs ?? 1200,
    onCommit: (nextVal) => {
      if (activeCharacter) {
        onUpdateCharacter(scene.id, activeCharacter.id, {durationMs: Math.round(nextVal)});
      }
    },
  });

  const spriteMeta = activeCharacter?.assetId
    ? assetMetas.find((m) => m.assetId === activeCharacter.assetId)
    : undefined;
  const spriteUrl = activeCharacter?.assetId ? assetUrls[activeCharacter.assetId] : undefined;

  const handleCharacterSpriteUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeCharacter) {
      const asset = await onUploadAssetToPool(file, 'image', {
        pixelArt: uploadSpriteAsPixelArt,
      });
      if (asset) {
        onUpdateCharacter(scene.id, activeCharacter.id, {assetId: asset.assetId});
      }
    }
    e.target.value = '';
  };

  const handleAddCharacterClick = () => {
    const nextId = onAddCharacter(scene.id);
    if (nextId) {
      onSelectCharacter(nextId);
    }
  };

  return (
    <div className="space-y-4 border-t border-[var(--ui-border)] pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-[var(--ui-text)]">
            {t('stepScene.charsHeading', {count: scene.characters.length})}
          </h2>
          <p className="text-[11px] text-[var(--ui-text-muted)]">{t('stepScene.charsHint')}</p>
        </div>

        <div className="flex items-center gap-2">
          {scene.characters.length > 0 && (
            <button
              type="button"
              onClick={isMotionTesting ? onStopMotionTest : onTriggerMotionTest}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                isMotionTesting
                  ? 'border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] text-[var(--ui-warning-text)]'
                  : 'border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] text-[var(--ui-success-text)] hover:opacity-90'
              }`}
            >
              {isMotionTesting ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  <span>{t('stepScene.stopTest')}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>{t('stepScene.testMotion')}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleAddCharacterClick}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
          >
            <UserPlus className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{t('stepScene.addCharacter')}</span>
          </button>
        </div>
      </div>

      {scene.characters.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] p-5 text-center">
          <p className="text-xs text-[var(--ui-text-muted)]">{t('stepScene.emptyChars')}</p>
        </div>
      ) : (
        <>
          {/* Character Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {scene.characters.map((ch, idx) => {
              const isCharSelected = activeCharacter?.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    onSelectCharacter(ch.id);
                    onSetPointPickTarget(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isCharSelected
                      ? 'border-[var(--ui-accent)] bg-[var(--ui-surface-2)] text-[var(--ui-text)]'
                      : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]'
                  }`}
                >
                  {ch.name.trim() || t('stepScene.charFallbackName', {index: idx + 1})}
                </button>
              );
            })}
          </div>

          {/* Active Character Settings */}
          {activeCharacter && (
            <div className="space-y-4 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <label
                    htmlFor="char-name"
                    className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                  >
                    {t('stepScene.charNameLabel')}
                  </label>
                  <input
                    id="char-name"
                    type="text"
                    value={activeCharacter.name}
                    onChange={(e) =>
                      onUpdateCharacter(scene.id, activeCharacter.id, {
                        name: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onRemoveCharacter(scene.id, activeCharacter.id);
                    onSetPointPickTarget(null);
                  }}
                  aria-label={t('stepScene.removeCharAria')}
                  className="mt-5 inline-flex items-center gap-1 rounded-lg border border-[var(--ui-danger-border)] bg-[var(--ui-danger-soft)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-danger-text)] hover:opacity-90 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t('stepScene.removeChar')}</span>
                </button>
              </div>

              {/* Sprite Picker / Upload (supports Drag & Drop) */}
              <div
                onDragOver={(e) => {
                  if (isDraggingKind(e.dataTransfer, draggingAsset, 'image')) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'copy';
                    setIsSpriteDropOver(true);
                  }
                }}
                onDragLeave={() => setIsSpriteDropOver(false)}
                onDrop={async (e) => {
                  e.preventDefault();
                  setIsSpriteDropOver(false);
                  const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
                  if (payload && payload.kind === 'image') {
                    onUpdateCharacter(scene.id, activeCharacter.id, {
                      assetId: payload.assetId,
                    });
                    onNotify?.(
                      'success',
                      t('dragDrop.assignedCharNotice', {fileName: payload.fileName}),
                    );
                    endAssetDrag();
                    return;
                  }
                  const file = e.dataTransfer.files?.[0];
                  if (file && file.type.startsWith('image/')) {
                    const asset = await onUploadAssetToPool(file, 'image', {
                      pixelArt: uploadSpriteAsPixelArt,
                      folderPath: 'characters',
                    });
                    if (asset) {
                      onUpdateCharacter(scene.id, activeCharacter.id, {
                        assetId: asset.assetId,
                      });
                    }
                  }
                }}
                className={`space-y-2 border-t border-[var(--ui-border)] pt-3 transition-colors ${
                  isSpriteDropOver || draggingAsset?.kind === 'image'
                    ? 'rounded-lg border border-dashed border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] p-2.5'
                    : ''
                }`}
              >
                {(isSpriteDropOver || draggingAsset?.kind === 'image') && (
                  <div className="text-[11px] font-semibold text-[var(--ui-accent-fg)]">
                    {t('dragDrop.dropCharSprite', {
                      name:
                        activeCharacter.name || t('stepScene.charFallbackName', {index: 1}),
                    })}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--ui-text)]">
                    {t('stepScene.spriteHeading')}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ui-text-muted)]">
                      <input
                        type="checkbox"
                        checked={uploadSpriteAsPixelArt}
                        onChange={(e) => setUploadSpriteAsPixelArt(e.target.checked)}
                        className="h-3.5 w-3.5 rounded accent-[var(--ui-accent)]"
                      />
                      <span>{t('stepScene.uploadAsPixelArt')}</span>
                    </label>

                    <input
                      ref={spriteUploadRef}
                      type="file"
                      accept="image/png,image/webp,image/gif,image/jpeg"
                      onChange={handleCharacterSpriteUpload}
                      className="sr-only"
                      aria-label={t('stepScene.uploadSpriteAria')}
                    />
                    <button
                      type="button"
                      onClick={() => spriteUploadRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] whitespace-nowrap"
                    >
                      <Upload className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                      <span>{t('stepScene.uploadSprite')}</span>
                    </button>
                  </div>
                </div>

                {poolImages.length > 0 && (
                  <select
                    aria-label={t('stepScene.spritePoolAria')}
                    value={activeCharacter.assetId ?? ''}
                    onChange={(e) =>
                      onUpdateCharacter(scene.id, activeCharacter.id, {
                        assetId: e.target.value || null,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                  >
                    <option value="">{t('stepScene.spriteDefaultOption')}</option>
                    {poolImages.map((img) => (
                      <option key={img.assetId} value={img.assetId}>
                        {img.fileName} ({formatBytesTr(img.size, lang)}
                        {img.hasAlpha ? ` · ${t('stepMenu.transparentTag')}` : ''})
                      </option>
                    ))}
                  </select>
                )}

                {spriteMeta && spriteUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={spriteUrl}
                        alt={spriteMeta.fileName}
                        referrerPolicy="no-referrer"
                        style={{imageRendering: spriteMeta.pixelArt ? 'pixelated' : 'auto'}}
                        className="h-9 w-9 rounded border border-[var(--ui-border)] bg-[var(--ui-stage-backdrop)] object-contain"
                      />
                      <div className="text-[11px]">
                        <div className="font-medium text-[var(--ui-text)]">
                          {spriteMeta.fileName}
                        </div>
                        <div className="text-[var(--ui-text-muted)]">
                          {spriteMeta.width && spriteMeta.height
                            ? `${spriteMeta.width}×${spriteMeta.height}px`
                            : ''}
                          {spriteMeta.hasAlpha
                            ? ` · ${t('stepScene.transparencyPreserved')}`
                            : ''}
                        </div>
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ui-text)]">
                      <input
                        type="checkbox"
                        checked={Boolean(spriteMeta.pixelArt)}
                        onChange={(e) =>
                          onTogglePixelArt(spriteMeta.assetId, e.target.checked)
                        }
                        className="h-3.5 w-3.5 rounded accent-[var(--ui-accent)]"
                      />
                      <span>{t('stepScene.pixelArtLabel')}</span>
                    </label>
                  </div>
                )}

                {!spriteMeta && (
                  <div className="flex items-center gap-2 text-[11px] text-[var(--ui-text-muted)]">
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{t('stepScene.noSpriteHint')}</span>
                  </div>
                )}
              </div>

              {/* Scale Slider */}
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="char-scale"
                    className="text-xs font-medium text-[var(--ui-text)]"
                  >
                    {t('stepScene.scaleLabel')}
                  </label>
                  <span className="font-studio-mono text-xs font-medium text-[var(--ui-accent-fg)] tabular-nums">
                    {Math.round(scaleRange.displayValue)}%
                  </span>
                </div>
                <input
                  id="char-scale"
                  type="range"
                  min={50}
                  max={160}
                  step={5}
                  {...scaleRange.inputProps}
                  className="touch-none mt-1.5 h-2 w-full cursor-pointer accent-[var(--ui-accent)]"
                />
              </div>

              {/* A -> B Coordinates & Click-to-Pick */}
              <div className="space-y-3 border-t border-[var(--ui-border)] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--ui-text)]">
                    {t('stepScene.coordsHeading')}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSetPointPickTarget(pointPickTarget === 'A' ? null : 'A')
                      }
                      aria-pressed={pointPickTarget === 'A'}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        pointPickTarget === 'A'
                          ? 'border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] text-[var(--ui-success-text)]'
                          : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-success-border)]'
                      }`}
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                      <span>
                        {pointPickTarget === 'A'
                          ? t('stepScene.pickingPointA')
                          : t('stepScene.pickPointA')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSetPointPickTarget(pointPickTarget === 'B' ? null : 'B')
                      }
                      aria-pressed={pointPickTarget === 'B'}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        pointPickTarget === 'B'
                          ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                          : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-accent-border)]'
                      }`}
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                      <span>
                        {pointPickTarget === 'B'
                          ? t('stepScene.pickingPointB')
                          : t('stepScene.pickPointB')}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label
                      htmlFor="char-start-x"
                      className="block text-[11px] font-medium text-[var(--ui-success-text)]"
                    >
                      A · X (%)
                    </label>
                    <input
                      id="char-start-x"
                      type="number"
                      min={0}
                      max={100}
                      value={activeCharacter.startX}
                      onChange={(e) =>
                        onUpdateCharacter(scene.id, activeCharacter.id, {
                          startX: clampPercent(Number(e.target.value)),
                          startLocationId: null,
                        })
                      }
                      className="font-studio-mono mt-1 w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] tabular-nums focus:border-[var(--ui-success)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="char-start-y"
                      className="block text-[11px] font-medium text-[var(--ui-success-text)]"
                    >
                      A · Y (%)
                    </label>
                    <input
                      id="char-start-y"
                      type="number"
                      min={0}
                      max={100}
                      value={activeCharacter.startY}
                      onChange={(e) =>
                        onUpdateCharacter(scene.id, activeCharacter.id, {
                          startY: clampPercent(Number(e.target.value)),
                          startLocationId: null,
                        })
                      }
                      className="font-studio-mono mt-1 w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] tabular-nums focus:border-[var(--ui-success)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="char-end-x"
                      className="block text-[11px] font-medium text-[var(--ui-accent-fg)]"
                    >
                      B · X (%)
                    </label>
                    <input
                      id="char-end-x"
                      type="number"
                      min={0}
                      max={100}
                      value={activeCharacter.endX}
                      onChange={(e) =>
                        onUpdateCharacter(scene.id, activeCharacter.id, {
                          endX: clampPercent(Number(e.target.value)),
                          endLocationId: null,
                        })
                      }
                      className="font-studio-mono mt-1 w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] tabular-nums focus:border-[var(--ui-accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="char-end-y"
                      className="block text-[11px] font-medium text-[var(--ui-accent-fg)]"
                    >
                      B · Y (%)
                    </label>
                    <input
                      id="char-end-y"
                      type="number"
                      min={0}
                      max={100}
                      value={activeCharacter.endY}
                      onChange={(e) =>
                        onUpdateCharacter(scene.id, activeCharacter.id, {
                          endY: clampPercent(Number(e.target.value)),
                          endLocationId: null,
                        })
                      }
                      className="font-studio-mono mt-1 w-full rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] tabular-nums focus:border-[var(--ui-accent)] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Filesystem Named Location Waypoints */}
                <div className="space-y-2.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ui-text)]">
                      <MapPin className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                      <span>{t('locations.heading')}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowManageLocations((v) => !v)}
                      className="text-[11px] font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
                    >
                      {t('locations.manageToggle', {count: customLocations.length})}
                    </button>
                  </div>

                  <p className="text-[11px] text-[var(--ui-text-muted)]">{t('locations.hint')}</p>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="char-start-loc"
                        className="block text-[11px] font-medium text-[var(--ui-success-text)]"
                      >
                        {t('locations.startLocationLabel')}
                      </label>
                      <select
                        id="char-start-loc"
                        value={activeCharacter.startLocationId ?? '__custom__'}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__custom__') {
                            onUpdateCharacter(scene.id, activeCharacter.id, {
                              startLocationId: null,
                            });
                            return;
                          }
                          const loc = allStageLocations.find((l) => l.id === val);
                          if (loc) {
                            onUpdateCharacter(scene.id, activeCharacter.id, {
                              startLocationId: loc.id,
                              startX: loc.x,
                              startY: loc.y,
                            });
                          }
                        }}
                        className="mt-1 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-success)] focus:outline-none"
                      >
                        <option value="__custom__">{t('locations.customCoordsOption')}</option>
                        {allStageLocations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            /{loc.path} · {getLocalizedLocationLabel(loc, lang)} ({loc.x}%, {loc.y}%)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="char-end-loc"
                        className="block text-[11px] font-medium text-[var(--ui-accent-fg)]"
                      >
                        {t('locations.endLocationLabel')}
                      </label>
                      <select
                        id="char-end-loc"
                        value={activeCharacter.endLocationId ?? '__custom__'}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__custom__') {
                            onUpdateCharacter(scene.id, activeCharacter.id, {
                              endLocationId: null,
                            });
                            return;
                          }
                          const loc = allStageLocations.find((l) => l.id === val);
                          if (loc) {
                            onUpdateCharacter(scene.id, activeCharacter.id, {
                              endLocationId: loc.id,
                              endX: loc.x,
                              endY: loc.y,
                            });
                          }
                        }}
                        className="mt-1 w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                      >
                        <option value="__custom__">{t('locations.customCoordsOption')}</option>
                        {allStageLocations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            /{loc.path} · {getLocalizedLocationLabel(loc, lang)} ({loc.x}%, {loc.y}%)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {showManageLocations && (
                    <div className="space-y-2.5 border-t border-[var(--ui-border)] pt-2.5">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                        <input
                          type="text"
                          value={newLocLabel}
                          onChange={(e) => setNewLocLabel(e.target.value)}
                          placeholder={t('locations.newLabelPlaceholder')}
                          className="sm:col-span-2 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={newLocPath}
                          onChange={(e) => setNewLocPath(e.target.value)}
                          placeholder={t('locations.newPathPlaceholder')}
                          className="font-studio-mono sm:col-span-2 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={newLocX}
                          onChange={(e) => setNewLocX(clampPercent(Number(e.target.value)))}
                          aria-label="X (%)"
                          className="font-studio-mono w-16 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-xs text-[var(--ui-text)] tabular-nums"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={newLocY}
                          onChange={(e) => setNewLocY(clampPercent(Number(e.target.value)))}
                          aria-label="Y (%)"
                          className="font-studio-mono w-16 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-xs text-[var(--ui-text)] tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const created = onAddStageLocation(
                              newLocLabel || t('locations.defaultLabelA'),
                              newLocPath,
                              activeCharacter.startX,
                              activeCharacter.startY,
                            );
                            onUpdateCharacter(scene.id, activeCharacter.id, {
                              startLocationId: created.id,
                            });
                            setNewLocLabel('');
                            setNewLocPath('');
                          }}
                          className="rounded-md border border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] px-2 py-1 text-[11px] font-medium text-[var(--ui-success-text)] whitespace-nowrap"
                        >
                          {t('locations.saveFromA')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const created = onAddStageLocation(
                              newLocLabel || t('locations.defaultLabelB'),
                              newLocPath,
                              activeCharacter.endX,
                              activeCharacter.endY,
                            );
                            onUpdateCharacter(scene.id, activeCharacter.id, {
                              endLocationId: created.id,
                            });
                            setNewLocLabel('');
                            setNewLocPath('');
                          }}
                          className="rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2 py-1 text-[11px] font-medium text-[var(--ui-accent-fg)] whitespace-nowrap"
                        >
                          {t('locations.saveFromB')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onAddStageLocation(
                              newLocLabel || t('locations.customLabel'),
                              newLocPath,
                              newLocX,
                              newLocY,
                            );
                            setNewLocLabel('');
                            setNewLocPath('');
                          }}
                          className="ms-auto inline-flex items-center gap-1 rounded-md bg-[var(--ui-accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent-text)] whitespace-nowrap"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{t('locations.addCustomBtn')}</span>
                        </button>
                      </div>

                      {customLocations.length === 0 ? (
                        <p className="text-[11px] text-[var(--ui-text-subtle)]">
                          {t('locations.emptyCustom')}
                        </p>
                      ) : (
                        <ul className="space-y-1">
                          {customLocations.map((loc) => (
                            <li
                              key={loc.id}
                              className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1 text-[11px]"
                            >
                              <span className="truncate">
                                <span className="font-semibold text-[var(--ui-text)]">
                                  {loc.label}
                                </span>{' '}
                                <span className="font-studio-mono text-[var(--ui-text-muted)]">
                                  /{loc.path} ({loc.x}%, {loc.y}%)
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => onDeleteStageLocation(loc.id)}
                                aria-label={t('locations.deleteAria', {name: loc.label})}
                                className="rounded p-0.5 text-[var(--ui-text-muted)] hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Duration, Timing Mode, Flip Mode */}
              <div className="space-y-3 border-t border-[var(--ui-border)] pt-3">
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="char-duration"
                      className="text-xs font-medium text-[var(--ui-text)]"
                    >
                      {t('stepScene.durationLabel')}
                    </label>
                    <span className="font-studio-mono text-xs font-medium text-[var(--ui-accent-fg)] tabular-nums">
                      {t('stepScene.durationSec', {
                        ms: Math.round(durationRange.displayValue),
                        sec: (durationRange.displayValue / 1000).toFixed(1),
                      })}
                    </span>
                  </div>
                  <input
                    id="char-duration"
                    type="range"
                    min={300}
                    max={5000}
                    step={100}
                    {...durationRange.inputProps}
                    className="touch-none mt-1.5 h-2 w-full cursor-pointer accent-[var(--ui-accent)]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="char-timing"
                      className="block text-xs font-medium text-[var(--ui-text)]"
                    >
                      {t('stepScene.timingLabel')}
                    </label>
                    <select
                      id="char-timing"
                      value={activeCharacter.timingMode}
                      onChange={(e) =>
                        onUpdateCharacter(scene.id, activeCharacter.id, {
                          timingMode: e.target.value as CharacterTimingMode,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-2 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                    >
                      <option value="with-scene">{t('stepScene.timingWithScene')}</option>
                      <option value="before-dialogue">
                        {t('stepScene.timingBeforeDialogue')}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="char-flip"
                      className="block text-xs font-medium text-[var(--ui-text)]"
                    >
                      {t('stepScene.flipLabel')}
                    </label>
                    <select
                      id="char-flip"
                      value={activeCharacter.flipMode}
                      onChange={(e) =>
                        onUpdateCharacter(scene.id, activeCharacter.id, {
                          flipMode: e.target.value as CharacterFlipMode,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-2 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                    >
                      <option value="auto">{t('stepScene.flipAuto')}</option>
                      <option value="normal">{t('stepScene.flipNormal')}</option>
                      <option value="flipped">{t('stepScene.flipFlipped')}</option>
                    </select>
                  </div>
                </div>
              </div>

              <DitherLabPanel
                target={{
                  kind: 'character',
                  sceneId: scene.id,
                  characterId: activeCharacter.id,
                }}
                effect={activeCharacter.effect}
                sourceUrl={spriteUrl}
                hasAsset={Boolean(activeCharacter.assetId)}
                compareState={compareState}
                onChangeCompareState={onChangeCompareState}
                onApplyEffect={onApplyEffect}
                onNotify={onNotify}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
