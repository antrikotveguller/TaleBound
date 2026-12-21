import {useRef, useState} from 'react';
import {Music, Trash2, Upload, VolumeX} from 'lucide-react';
import {
  isDraggingKind,
  readDraggedAsset,
  useDragAsset,
} from '../../../context/DragAssetContext';
import {useI18n} from '../../../i18n/I18nContext';
import {
  AssetMeta,
  GameResolutionId,
  MediaProcessingSettings,
  SceneItem,
  SceneMusicMode,
  ThemeSettings,
  VisualEffectConfig,
  VisualEffectScope,
  VisualEffectTarget,
} from '../../../types/project';
import {formatBytesTr} from '../../../utils/formatters';
import {getResolutionSpec} from '../../../utils/resolution';
import {DitherLabPanel, EffectCompareState} from '../../DitherLabPanel';

interface SceneMediaPanelProps {
  scene: SceneItem;
  theme: ThemeSettings;
  resolution: GameResolutionId;
  poolImages: AssetMeta[];
  poolAudios: AssetMeta[];
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  mediaSettings: MediaProcessingSettings;
  compareState: EffectCompareState;
  onChangeCompareState: (patch: Partial<EffectCompareState>) => void;
  onUpdateScene: (sceneId: string, patch: Partial<SceneItem>) => void;
  onUploadAssetToPool: (
    file: File,
    kind: 'image' | 'audio',
    options?: {pixelArt?: boolean; folderPath?: string},
  ) => Promise<AssetMeta | null>;
  onTogglePixelArt: (assetId: string, pixelArt: boolean) => void;
  onUpdateMediaSettings: (patch: Partial<MediaProcessingSettings>) => void;
  onApplyEffect: (
    target: VisualEffectTarget,
    effect: VisualEffectConfig,
    scope: VisualEffectScope,
  ) => void;
  onNotify?: (type: 'info' | 'success' | 'error', text: string) => void;
}

export function SceneMediaPanel({
  scene,
  theme,
  resolution,
  poolImages,
  poolAudios,
  assetMetas,
  assetUrls,
  mediaSettings,
  compareState,
  onChangeCompareState,
  onUpdateScene,
  onUploadAssetToPool,
  onTogglePixelArt,
  onUpdateMediaSettings,
  onApplyEffect,
  onNotify,
}: SceneMediaPanelProps) {
  const {lang, t} = useI18n();
  const {draggingAsset, endAssetDrag} = useDragAsset();
  const bgUploadRef = useRef<HTMLInputElement>(null);
  const audioUploadRef = useRef<HTMLInputElement>(null);
  const [isSceneBgDropOver, setIsSceneBgDropOver] = useState(false);
  const [isSceneAudioDropOver, setIsSceneAudioDropOver] = useState(false);

  const resSpec = getResolutionSpec(resolution);
  const sceneBgMeta = scene.backgroundAssetId
    ? assetMetas.find((m) => m.assetId === scene.backgroundAssetId)
    : undefined;
  const sceneBgUrl = scene.backgroundAssetId ? assetUrls[scene.backgroundAssetId] : undefined;
  const sceneAudioMeta = scene.musicAssetId
    ? assetMetas.find((m) => m.assetId === scene.musicAssetId)
    : undefined;

  const handleSceneBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const asset = await onUploadAssetToPool(file, 'image');
      if (asset) {
        onUpdateScene(scene.id, {backgroundAssetId: asset.assetId});
      }
    }
    e.target.value = '';
  };

  const handleSceneAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const asset = await onUploadAssetToPool(file, 'audio');
      if (asset) {
        onUpdateScene(scene.id, {
          musicMode: 'custom',
          musicAssetId: asset.assetId,
        });
      }
    }
    e.target.value = '';
  };

  return (
    <>
      {/* Scene Background (supports Drag & Drop) */}
      <div
        onDragOver={(e) => {
          if (isDraggingKind(e.dataTransfer, draggingAsset, 'image')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            setIsSceneBgDropOver(true);
          }
        }}
        onDragLeave={() => setIsSceneBgDropOver(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setIsSceneBgDropOver(false);
          const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
          if (payload && payload.kind === 'image') {
            onUpdateScene(scene.id, {backgroundAssetId: payload.assetId});
            onNotify?.('success', t('dragDrop.assignedBgNotice', {fileName: payload.fileName}));
            endAssetDrag();
            return;
          }
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('image/')) {
            const asset = await onUploadAssetToPool(file, 'image', {folderPath: 'backgrounds'});
            if (asset) {
              onUpdateScene(scene.id, {backgroundAssetId: asset.assetId});
            }
          }
        }}
        className={`space-y-3 border-t border-[var(--ui-border)] pt-5 transition-colors ${
          isSceneBgDropOver || draggingAsset?.kind === 'image'
            ? 'rounded-xl border border-dashed border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] p-3'
            : ''
        }`}
      >
        {(isSceneBgDropOver || draggingAsset?.kind === 'image') && (
          <div className="text-[11px] font-semibold text-[var(--ui-accent-fg)]">
            {t('dragDrop.dropSceneBg')}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-[var(--ui-text)]">
              {t('stepScene.bgHeading')}
            </h2>
            <p className="text-[11px] text-[var(--ui-text-muted)]">{t('stepScene.bgHint')}</p>
          </div>
          <input
            ref={bgUploadRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleSceneBgUpload}
            className="sr-only"
            aria-label={t('stepScene.bgUploadAria')}
          />
          <button
            type="button"
            onClick={() => bgUploadRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{t('stepScene.bgUpload')}</span>
          </button>
        </div>

        {poolImages.length > 0 && (
          <div>
            <label htmlFor="scene-bg-pool" className="sr-only">
              {t('stepScene.bgPoolAria')}
            </label>
            <select
              id="scene-bg-pool"
              value={scene.backgroundAssetId ?? ''}
              onChange={(e) =>
                onUpdateScene(scene.id, {
                  backgroundAssetId: e.target.value || null,
                })
              }
              className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
            >
              <option value="">{t('stepScene.bgDefaultOption')}</option>
              {poolImages.map((img) => (
                <option key={img.assetId} value={img.assetId}>
                  {img.fileName} ({formatBytesTr(img.size, lang)}
                  {img.width && img.height ? ` · ${img.width}×${img.height}` : ''})
                </option>
              ))}
            </select>
          </div>
        )}

        {sceneBgMeta && sceneBgUrl && (
          <div className="space-y-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={sceneBgUrl}
                  alt={sceneBgMeta.fileName}
                  referrerPolicy="no-referrer"
                  style={{imageRendering: sceneBgMeta.pixelArt ? 'pixelated' : 'auto'}}
                  className="h-11 w-18 shrink-0 rounded border border-[var(--ui-border)] object-cover"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-[var(--ui-text)]">
                    {sceneBgMeta.fileName}
                  </div>
                  <div className="text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                    {formatBytesTr(sceneBgMeta.size, lang)}
                    {sceneBgMeta.width && sceneBgMeta.height
                      ? ` · ${sceneBgMeta.width}×${sceneBgMeta.height}px`
                      : ''}
                    {sceneBgMeta.hasAlpha ? ` · ${t('stepMenu.transparentTag')}` : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateScene(scene.id, {backgroundAssetId: null})}
                aria-label={t('stepScene.bgRemoveAria')}
                className="rounded p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-2 border-t border-[var(--ui-border)] pt-2 text-[11px] text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={Boolean(sceneBgMeta.pixelArt)}
                onChange={(e) => onTogglePixelArt(sceneBgMeta.assetId, e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ui-accent)]"
              />
              <span>{t('stepScene.pixelArtLabel')}</span>
            </label>
          </div>
        )}

        {/* Optional safe optimization toggle */}
        <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-[11px] text-[var(--ui-text-muted)]">
          <input
            type="checkbox"
            checked={mediaSettings.safeOptimizeLargeImages}
            onChange={(e) =>
              onUpdateMediaSettings({safeOptimizeLargeImages: e.target.checked})
            }
            className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-[var(--ui-accent)]"
          />
          <span>
            {t('stepScene.safeOptimizeLabel', {
              maxPx: Math.max(mediaSettings.maxDimensionPx, resSpec.width, resSpec.height),
              resW: resSpec.width,
              resH: resSpec.height,
            })}
          </span>
        </label>

        <DitherLabPanel
          target={{kind: 'scene-bg', sceneId: scene.id}}
          effect={scene.backgroundEffect}
          sourceUrl={sceneBgUrl}
          hasAsset={Boolean(scene.backgroundAssetId)}
          fallbackBackdrop={{
            genreId: theme.genreId,
            accentColor: theme.accentColor,
            width: Math.min(resSpec.width, 960),
            height: Math.min(resSpec.height, 960),
          }}
          compareState={compareState}
          onChangeCompareState={onChangeCompareState}
          onApplyEffect={onApplyEffect}
          onNotify={onNotify}
        />
      </div>

      {/* Scene Music / Ambience (supports Drag & Drop) */}
      <div
        onDragOver={(e) => {
          if (isDraggingKind(e.dataTransfer, draggingAsset, 'audio')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            setIsSceneAudioDropOver(true);
          }
        }}
        onDragLeave={() => setIsSceneAudioDropOver(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setIsSceneAudioDropOver(false);
          const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
          if (payload && payload.kind === 'audio') {
            onUpdateScene(scene.id, {
              musicMode: 'custom',
              musicAssetId: payload.assetId,
            });
            onNotify?.('success', t('dragDrop.assignedAudioNotice', {fileName: payload.fileName}));
            endAssetDrag();
            return;
          }
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('audio/')) {
            const asset = await onUploadAssetToPool(file, 'audio', {folderPath: 'audio'});
            if (asset) {
              onUpdateScene(scene.id, {
                musicMode: 'custom',
                musicAssetId: asset.assetId,
              });
            }
          }
        }}
        className={`space-y-3 border-t border-[var(--ui-border)] pt-5 transition-colors ${
          isSceneAudioDropOver || draggingAsset?.kind === 'audio'
            ? 'rounded-xl border border-dashed border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] p-3'
            : ''
        }`}
      >
        {(isSceneAudioDropOver || draggingAsset?.kind === 'audio') && (
          <div className="text-[11px] font-semibold text-[var(--ui-accent-fg)]">
            {t('dragDrop.dropSceneAudio')}
          </div>
        )}
        <h2 className="text-xs font-semibold text-[var(--ui-text)]">
          {t('stepScene.musicHeading')}
        </h2>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(
            [
              {id: 'continue', label: t('stepScene.musicModeContinue')},
              {id: 'mute', label: t('stepScene.musicModeMute')},
              {id: 'custom', label: t('stepScene.musicModeCustom')},
            ] as {id: SceneMusicMode; label: string}[]
          ).map((modeOption) => {
            const active = scene.musicMode === modeOption.id;
            return (
              <button
                key={modeOption.id}
                type="button"
                onClick={() => onUpdateScene(scene.id, {musicMode: modeOption.id})}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-surface-2)] text-[var(--ui-text)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]'
                }`}
              >
                {modeOption.id === 'mute' ? (
                  <VolumeX className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Music className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{modeOption.label}</span>
              </button>
            );
          })}
        </div>

        {scene.musicMode === 'custom' && (
          <div className="space-y-2.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--ui-text-muted)]">
                {t('stepScene.musicFormatHint')}
              </span>
              <input
                ref={audioUploadRef}
                type="file"
                accept=".mp3,.ogg,.wav,.m4a,audio/mpeg,audio/ogg,audio/wav,audio/mp4,audio/x-m4a"
                onChange={handleSceneAudioUpload}
                className="sr-only"
                aria-label={t('stepScene.musicUploadAria')}
              />
              <button
                type="button"
                onClick={() => audioUploadRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-text)] hover:border-[var(--ui-accent-border)] whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                <span>{t('stepScene.musicUpload')}</span>
              </button>
            </div>

            {poolAudios.length > 0 ? (
              <select
                aria-label={t('stepScene.musicSelectAria')}
                value={scene.musicAssetId ?? ''}
                onChange={(e) =>
                  onUpdateScene(scene.id, {
                    musicAssetId: e.target.value || null,
                  })
                }
                className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                <option value="">{t('stepScene.musicPoolPlaceholder')}</option>
                {poolAudios.map((aud) => (
                  <option key={aud.assetId} value={aud.assetId}>
                    {aud.fileName} ({formatBytesTr(aud.size, lang)})
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-[11px] text-[var(--ui-text-muted)]">
                {t('stepScene.musicEmptyPool')}
              </p>
            )}

            {sceneAudioMeta &&
              (sceneAudioMeta.mimeType.includes('wav') ||
                /\.wav$/i.test(sceneAudioMeta.fileName)) &&
              sceneAudioMeta.size >= 3 * 1024 * 1024 && (
                <p className="text-[11px] leading-relaxed text-[var(--ui-warning-text)]">
                  {t('stepMenu.wavWarning')}
                </p>
              )}
          </div>
        )}
      </div>
    </>
  );
}
