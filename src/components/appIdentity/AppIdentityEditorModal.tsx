import {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crop,
  Eye,
  FileJson,
  FolderOpen,
  Image as ImageIcon,
  Info,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import type {
  AppDisplayMode,
  AppIconSlotId,
  AppIdentityMetadata,
  AppOrientationMode,
  AssetMeta,
  TaleboundProject,
} from '../../types/project';
import {
  APP_DISPLAY_MODES,
  APP_ICON_SLOT_MAP,
  APP_ICON_SLOT_SPECS,
  APP_IDENTITY_ICON_FOLDER,
  APP_IDENTITY_LIMITS,
  APP_ORIENTATION_MODES,
  buildFutureWebAppManifestDraft,
  collectAppIdentityAssetIds,
  computeHexContrastRatio,
  createDefaultAppIdentity,
  DEFAULT_APP_BACKGROUND_COLOR,
  DEFAULT_APP_THEME_COLOR,
  normalizeAppHexColor,
  validateAppIdentity,
} from '../../utils/appIdentity';
import {AppIdentityPreviews} from './AppIdentityPreviews';
import {IconCropModal} from './IconCropModal';

type EditorTabId = 'identity' | 'icons' | 'previews' | 'validation';

interface PendingSlotChange {
  slotId: AppIconSlotId | 'original';
  nextAssetId: string;
  derivedFrom?: string;
}

interface AppIdentityEditorModalProps {
  isOpen: boolean;
  project: TaleboundProject;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  onEnsureAssetUrls: (assetIds: (string | null | undefined)[]) => Promise<void>;
  onUploadAssetToPool: (
    file: File,
    kind: 'image' | 'audio',
    options?: {
      pixelArt?: boolean;
      folderPath?: string;
      forceMoveFolder?: boolean;
      disableOptimize?: boolean;
    },
  ) => Promise<AssetMeta | null>;
  onUpdateAppIdentity: (patch: Partial<AppIdentityMetadata>) => void;
  onResetAppIdentity: () => void;
  onNotify?: (type: 'info' | 'success' | 'error', text: string) => void;
  onClose: () => void;
}

interface HexColorFieldProps {
  id: string;
  label: string;
  value: string;
  fallback: string;
  onChange: (hex: string) => void;
}

function HexColorField({id, label, value, fallback, onChange}: HexColorFieldProps) {
  const [draft, setDraft] = useState(value.toUpperCase());

  useEffect(() => {
    setDraft(value.toUpperCase());
  }, [value]);

  const safePickerVal = /^#[0-9A-Fa-f]{6}$/.test(value) ? value : fallback;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-[var(--ui-text)]">
        {label}
      </label>
      <div className="flex items-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 focus-within:border-[var(--ui-accent)]">
        <input
          id={id}
          type="color"
          value={safePickerVal}
          onChange={(e) => {
            const next = e.target.value.toUpperCase();
            setDraft(next);
            onChange(next);
          }}
          className="h-6 w-8 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={draft}
          aria-label={label}
          maxLength={7}
          onChange={(e) => {
            const next = e.target.value.trim();
            if (/^#[0-9A-Fa-f]{0,6}$/.test(next)) {
              setDraft(next.toUpperCase());
              if (/^#[0-9A-Fa-f]{6}$/.test(next)) {
                onChange(next.toUpperCase());
              }
            }
          }}
          onBlur={() => {
            if (!/^#[0-9A-Fa-f]{6}$/.test(draft)) {
              setDraft(safePickerVal.toUpperCase());
            }
          }}
          className="font-studio-mono w-full min-w-0 bg-transparent text-xs text-[var(--ui-text)] focus:outline-none"
        />
      </div>
    </div>
  );
}

export function AppIdentityEditorModal({
  isOpen,
  project,
  assetMetas,
  assetUrls,
  onEnsureAssetUrls,
  onUploadAssetToPool,
  onUpdateAppIdentity,
  onResetAppIdentity,
  onNotify,
  onClose,
}: AppIdentityEditorModalProps) {
  const {t} = useI18n();
  const [activeTab, setActiveTab] = useState<EditorTabId>('identity');
  const [cropSlotId, setCropSlotId] = useState<AppIconSlotId | null>(null);
  const [poolPickerTarget, setPoolPickerTarget] = useState<AppIconSlotId | 'original' | null>(null);
  const [pendingOverwrite, setPendingOverwrite] = useState<PendingSlotChange | null>(null);
  const [uploadTargetSlot, setUploadTargetSlot] = useState<AppIconSlotId | 'original' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const identity = useMemo(
    () => project.appIdentity ?? createDefaultAppIdentity(project),
    [project],
  );

  const imageAssets = useMemo(
    () => assetMetas.filter((m) => m.kind === 'image'),
    [assetMetas],
  );
  const assetMetaMap = useMemo(
    () => new Map(assetMetas.map((m) => [m.assetId, m])),
    [assetMetas],
  );

  const validation = useMemo(
    () => validateAppIdentity(identity, assetMetas),
    [identity, assetMetas],
  );

  const manifestDraft = useMemo(
    () => buildFutureWebAppManifestDraft(identity, project, assetMetas),
    [identity, project, assetMetas],
  );

  const contrastRatio = useMemo(
    () =>
      computeHexContrastRatio(
        normalizeAppHexColor(identity.themeColor, DEFAULT_APP_THEME_COLOR),
        normalizeAppHexColor(identity.backgroundColor, DEFAULT_APP_BACKGROUND_COLOR),
      ),
    [identity.themeColor, identity.backgroundColor],
  );

  useEffect(() => {
    if (!isOpen) return;
    const ids = collectAppIdentityAssetIds(identity);
    const allImageIds = imageAssets.slice(0, 24).map((m) => m.assetId);
    void onEnsureAssetUrls([...ids, ...allImageIds]);
  }, [isOpen, identity, imageAssets, onEnsureAssetUrls]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !cropSlotId && !poolPickerTarget && !pendingOverwrite) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, cropSlotId, poolPickerTarget, pendingOverwrite, onClose]);

  if (!isOpen) return null;

  const commitSlotChange = (change: PendingSlotChange) => {
    if (change.slotId === 'original') {
      onUpdateAppIdentity({originalSourceAssetId: change.nextAssetId});
      onNotify?.('success', t('appIdentity.sourceSavedNotice'));
      return;
    }
    const nextIcons = {...identity.icons, [change.slotId]: change.nextAssetId};
    const nextDerived = {...(identity.derivedFrom ?? {})};
    if (change.derivedFrom) {
      nextDerived[change.slotId] = change.derivedFrom;
    } else {
      delete nextDerived[change.slotId];
    }
    onUpdateAppIdentity({
      icons: nextIcons,
      derivedFrom: Object.keys(nextDerived).length > 0 ? nextDerived : undefined,
    });
    onNotify?.('success', t('appIdentity.slotSavedNotice'));
  };

  const requestSlotChange = (change: PendingSlotChange) => {
    const existingId =
      change.slotId === 'original'
        ? identity.originalSourceAssetId
        : identity.icons[change.slotId];
    if (existingId && existingId !== change.nextAssetId) {
      setPendingOverwrite(change);
      return;
    }
    commitSlotChange(change);
  };

  const clearSlot = (slotId: AppIconSlotId | 'original') => {
    if (slotId === 'original') {
      onUpdateAppIdentity({originalSourceAssetId: null});
    } else {
      const nextIcons = {...identity.icons, [slotId]: null};
      const nextDerived = {...(identity.derivedFrom ?? {})};
      delete nextDerived[slotId];
      onUpdateAppIdentity({
        icons: nextIcons,
        derivedFrom: Object.keys(nextDerived).length > 0 ? nextDerived : undefined,
      });
    }
    onNotify?.('info', t('appIdentity.slotClearedNotice'));
  };

  const triggerFileUpload = (slotId: AppIconSlotId | 'original') => {
    setUploadTargetSlot(slotId);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = uploadTargetSlot;
    e.target.value = '';
    setUploadTargetSlot(null);
    if (!file || !target) return;

    const uploaded = await onUploadAssetToPool(file, 'image', {
      folderPath: APP_IDENTITY_ICON_FOLDER,
      disableOptimize: true,
    });
    if (!uploaded) return;
    requestSlotChange({slotId: target, nextAssetId: uploaded.assetId});
  };

  const originalMeta = identity.originalSourceAssetId
    ? assetMetaMap.get(identity.originalSourceAssetId)
    : undefined;
  const originalUrl = identity.originalSourceAssetId
    ? assetUrls[identity.originalSourceAssetId]
    : undefined;

  const cropSlotSpec = cropSlotId ? APP_ICON_SLOT_MAP[cropSlotId] : null;

  const renderIssueText = (issue: (typeof validation.issues)[number]) => {
    const size =
      issue.expectedWidth && issue.expectedHeight
        ? `${issue.expectedWidth}×${issue.expectedHeight}`
        : '';
    const actual =
      issue.actualWidth && issue.actualHeight
        ? `${issue.actualWidth}×${issue.actualHeight}`
        : '';
    return t(`appIdentity.issues.${issue.code}`, {size, actual});
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-identity-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4 backdrop-blur-sm"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.gif,.avif,image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />

      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ui-border)] bg-[var(--ui-bg-subtle)] px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <Sparkles className="h-5 w-5 shrink-0 text-[var(--ui-accent-fg)]" />
              <h2
                id="app-identity-modal-title"
                className="font-display text-base font-bold text-[var(--ui-text)] sm:text-lg"
              >
                {t('appIdentity.modalTitle')}
              </h2>
              <span className="font-studio-mono rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ui-accent-fg)] tabular-nums">
                {t('appIdentity.readinessLabel')}: {validation.readinessScore}%
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--ui-text-muted)]">
              {t('appIdentity.modalSubtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetAppIdentity}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('appIdentity.resetBtn')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('appIdentity.closeBtn')}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)]"
            >
              <X className="h-4 w-4" />
              <span>{t('appIdentity.closeBtn')}</span>
            </button>
          </div>
        </div>

        {/* Non-export reminder banner */}
        <div className="flex items-center gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-5 py-2 text-[11px] text-[var(--ui-text-muted)]">
          <Info className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
          <span>{t('appIdentity.futureNote')}</span>
        </div>

        {/* Inline Overwrite Confirmation Bar (never window.confirm) */}
        {pendingOverwrite && (
          <div
            role="alertdialog"
            aria-labelledby="overwrite-slot-title"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] px-5 py-3 text-xs"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-warning-text)]" />
              <div>
                <p id="overwrite-slot-title" className="font-semibold text-[var(--ui-warning-text)]">
                  {t('appIdentity.overwriteTitle')}
                </p>
                <p className="text-[11px] text-[var(--ui-text)]">
                  {t('appIdentity.overwriteDesc')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPendingOverwrite(null)}
                className="rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-1.5 font-medium text-[var(--ui-text)]"
              >
                {t('appIdentity.overwriteCancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  commitSlotChange(pendingOverwrite);
                  setPendingOverwrite(null);
                }}
                className="rounded-lg bg-[var(--ui-accent)] px-3 py-1.5 font-semibold text-[var(--ui-accent-text)]"
              >
                {t('appIdentity.overwriteConfirm')}
              </button>
            </div>
          </div>
        )}

        {/* Tab Bar */}
        <div
          role="tablist"
          className="flex gap-1 overflow-x-auto border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-5 pt-2"
        >
          {(
            [
              {id: 'identity', label: t('appIdentity.tabIdentity'), icon: Sparkles},
              {id: 'icons', label: t('appIdentity.tabIcons'), icon: ImageIcon},
              {id: 'previews', label: t('appIdentity.tabPreviews'), icon: Eye},
              {id: 'validation', label: t('appIdentity.tabValidation'), icon: ShieldCheck},
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[var(--ui-accent)] text-[var(--ui-accent-fg)]'
                    : 'border-transparent text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'validation' && validation.errors.length > 0 && (
                  <span className="font-studio-mono rounded bg-[var(--ui-danger-soft)] px-1.5 py-0.5 text-[10px] text-[var(--ui-danger-text)] tabular-nums">
                    {validation.errors.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {activeTab === 'identity' && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="ai-app-name"
                    className="block text-xs font-medium text-[var(--ui-text)]"
                  >
                    {t('appIdentity.appNameLabel')}
                  </label>
                  <input
                    id="ai-app-name"
                    type="text"
                    maxLength={APP_IDENTITY_LIMITS.MAX_APP_NAME_LENGTH}
                    value={identity.appName}
                    onChange={(e) => onUpdateAppIdentity({appName: e.target.value})}
                    placeholder={t('appIdentity.appNamePlaceholder')}
                    className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ai-short-name"
                      className="text-xs font-medium text-[var(--ui-text)]"
                    >
                      {t('appIdentity.shortNameLabel')}
                    </label>
                    <span
                      className={`font-studio-mono text-[11px] tabular-nums ${
                        identity.shortName.trim().length >
                        APP_IDENTITY_LIMITS.RECOMMENDED_SHORT_NAME_MAX
                          ? 'text-[var(--ui-warning-text)]'
                          : 'text-[var(--ui-text-muted)]'
                      }`}
                    >
                      {identity.shortName.trim().length}/
                      {APP_IDENTITY_LIMITS.RECOMMENDED_SHORT_NAME_MAX}
                    </span>
                  </div>
                  <input
                    id="ai-short-name"
                    type="text"
                    maxLength={APP_IDENTITY_LIMITS.MAX_SHORT_NAME_LENGTH}
                    value={identity.shortName}
                    onChange={(e) => onUpdateAppIdentity({shortName: e.target.value})}
                    placeholder={t('appIdentity.shortNamePlaceholder')}
                    className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[var(--ui-text-muted)]">
                    {t('appIdentity.shortNameHint')}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="ai-description"
                    className="block text-xs font-medium text-[var(--ui-text)]"
                  >
                    {t('appIdentity.descriptionLabel')}
                  </label>
                  <textarea
                    id="ai-description"
                    rows={3}
                    maxLength={APP_IDENTITY_LIMITS.MAX_DESCRIPTION_LENGTH}
                    value={identity.description}
                    onChange={(e) => onUpdateAppIdentity({description: e.target.value})}
                    placeholder={t('appIdentity.descriptionPlaceholder')}
                    className="mt-1.5 w-full resize-none rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ai-author"
                    className="block text-xs font-medium text-[var(--ui-text)]"
                  >
                    {t('appIdentity.authorLabel')}
                  </label>
                  <input
                    id="ai-author"
                    type="text"
                    maxLength={APP_IDENTITY_LIMITS.MAX_AUTHOR_LENGTH}
                    value={identity.author}
                    onChange={(e) => onUpdateAppIdentity({author: e.target.value})}
                    placeholder={t('appIdentity.authorPlaceholder')}
                    className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <HexColorField
                    id="ai-theme-color"
                    label={t('appIdentity.themeColorLabel')}
                    value={identity.themeColor}
                    fallback={DEFAULT_APP_THEME_COLOR}
                    onChange={(hex) => onUpdateAppIdentity({themeColor: hex})}
                  />
                  <HexColorField
                    id="ai-bg-color"
                    label={t('appIdentity.backgroundColorLabel')}
                    value={identity.backgroundColor}
                    fallback={DEFAULT_APP_BACKGROUND_COLOR}
                    onChange={(hex) => onUpdateAppIdentity({backgroundColor: hex})}
                  />
                </div>

                {/* Live Theme/BG Preview Swatch */}
                <div
                  className="flex items-center justify-between rounded-xl border border-[var(--ui-border)] p-3"
                  style={{backgroundColor: identity.backgroundColor}}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-5 w-5 rounded-md border border-white/25"
                      style={{backgroundColor: identity.themeColor}}
                    />
                    <span
                      className="font-studio-mono text-[11px] font-semibold"
                      style={{color: identity.themeColor}}
                    >
                      {identity.appName.trim() || 'App'}
                    </span>
                  </div>
                  <span className="font-studio-mono rounded bg-black/45 px-2 py-0.5 text-[10px] text-white tabular-nums">
                    {contrastRatio.toFixed(2)}:1
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="ai-display-mode"
                      className="block text-xs font-medium text-[var(--ui-text)]"
                    >
                      {t('appIdentity.displayModeLabel')}
                    </label>
                    <select
                      id="ai-display-mode"
                      value={identity.displayMode}
                      onChange={(e) =>
                        onUpdateAppIdentity({displayMode: e.target.value as AppDisplayMode})
                      }
                      className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                    >
                      {APP_DISPLAY_MODES.map((dm) => (
                        <option key={dm} value={dm}>
                          {t(`appIdentity.displayModes.${dm}`)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ai-orientation"
                      className="block text-xs font-medium text-[var(--ui-text)]"
                    >
                      {t('appIdentity.orientationLabel')}
                    </label>
                    <select
                      id="ai-orientation"
                      value={identity.orientation}
                      onChange={(e) =>
                        onUpdateAppIdentity({orientation: e.target.value as AppOrientationMode})
                      }
                      className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                    >
                      {APP_ORIENTATION_MODES.map((ori) => (
                        <option key={ori} value={ori}>
                          {t(`appIdentity.orientations.${ori}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="ai-start-url"
                      className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                    >
                      {t('appIdentity.startUrlHintLabel')}
                    </label>
                    <input
                      id="ai-start-url"
                      type="text"
                      value={identity.startUrlHint}
                      onChange={(e) => onUpdateAppIdentity({startUrlHint: e.target.value})}
                      className="font-studio-mono mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ai-scope-hint"
                      className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                    >
                      {t('appIdentity.scopeHintLabel')}
                    </label>
                    <input
                      id="ai-scope-hint"
                      type="text"
                      value={identity.scopeHint}
                      onChange={(e) => onUpdateAppIdentity({scopeHint: e.target.value})}
                      className="font-studio-mono mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'icons' && (
            <div className="space-y-5">
              {/* Preserved Original Source Card */}
              <div className="rounded-xl border border-[var(--ui-accent-border)] bg-[var(--ui-surface-2)] p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)]">
                    {originalUrl ? (
                      <img
                        src={originalUrl}
                        alt={t('appIdentity.originalSourceTitle')}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-7 w-7 text-[var(--ui-text-subtle)]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-xs font-semibold text-[var(--ui-text)]">
                      {t('appIdentity.originalSourceTitle')}
                    </h3>
                    <p className="text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
                      {t('appIdentity.originalSourceHint')}
                    </p>
                    <p className="font-studio-mono truncate text-[11px] text-[var(--ui-accent-fg)]">
                      {originalMeta
                        ? `${originalMeta.fileName}${originalMeta.width && originalMeta.height ? ` · ${originalMeta.width}×${originalMeta.height}` : ''}`
                        : t('appIdentity.originalMissing')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerFileUpload('original')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-text)] hover:bg-[var(--ui-accent-hover)]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{t('appIdentity.uploadOriginalBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPoolPickerTarget('original')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                      <span>{t('appIdentity.pickFromPoolBtn')}</span>
                    </button>
                    {identity.originalSourceAssetId && (
                      <button
                        type="button"
                        onClick={() => clearSlot('original')}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text-muted)] hover:text-[var(--ui-danger-text)]"
                        title={t('appIdentity.clearRefBtn')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 9 Icon & Splash Slots Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {APP_ICON_SLOT_SPECS.map((spec) => {
                  const assetId = identity.icons[spec.id];
                  const meta = assetId ? assetMetaMap.get(assetId) : undefined;
                  const url = assetId ? assetUrls[assetId] : undefined;
                  const isDerived = Boolean(identity.derivedFrom?.[spec.id]);
                  const hasBrokenRef = Boolean(assetId && !meta);

                  return (
                    <div
                      key={spec.id}
                      className={`flex flex-col gap-3 rounded-xl border p-3.5 ${
                        hasBrokenRef
                          ? 'border-[var(--ui-danger-border)] bg-[var(--ui-danger-soft)]'
                          : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)]">
                          {url ? (
                            <img
                              src={url}
                              alt={t(`appIdentity.slots.${spec.id}`)}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="h-5 w-5 text-[var(--ui-text-subtle)]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-[var(--ui-text)]">
                            {t(`appIdentity.slots.${spec.id}`)}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="font-studio-mono text-[var(--ui-text-muted)] tabular-nums">
                              {spec.targetWidth}×{spec.targetHeight}
                            </span>
                            <span
                              className={
                                spec.requiredForPwa
                                  ? 'font-semibold text-[var(--ui-accent-fg)]'
                                  : 'text-[var(--ui-text-subtle)]'
                              }
                            >
                              {spec.requiredForPwa
                                ? t('appIdentity.slotRequired')
                                : t('appIdentity.slotRecommended')}
                            </span>
                            {isDerived && (
                              <span className="text-[var(--ui-success-text)]">
                                · {t('appIdentity.slotDerivedBadge')}
                              </span>
                            )}
                          </div>
                          <div className="font-studio-mono mt-1 truncate text-[10px] text-[var(--ui-text-subtle)]">
                            {meta
                              ? `${meta.width ?? '?'}×${meta.height ?? '?'}`
                              : hasBrokenRef
                                ? t('appIdentity.issues.broken-asset-ref')
                                : t('appIdentity.slotEmpty')}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--ui-border)] pt-2.5">
                        <button
                          type="button"
                          onClick={() => triggerFileUpload(spec.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-text)] hover:border-[var(--ui-accent-border)]"
                        >
                          <Upload className="h-3 w-3" />
                          <span>{t('appIdentity.uploadSlotBtn')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!originalUrl) {
                              onNotify?.('info', t('appIdentity.noSourceAlert'));
                              return;
                            }
                            setCropSlotId(spec.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-text)] hover:border-[var(--ui-accent-border)]"
                        >
                          <Crop className="h-3 w-3 text-[var(--ui-accent-fg)]" />
                          <span>{t('appIdentity.cropFromSourceBtn')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPoolPickerTarget(spec.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]"
                          title={t('appIdentity.pickFromPoolBtn')}
                        >
                          <FolderOpen className="h-3 w-3" />
                        </button>
                        {assetId && (
                          <button
                            type="button"
                            onClick={() => clearSlot(spec.id)}
                            className="ms-auto inline-flex items-center rounded-md p-1 text-[var(--ui-text-muted)] hover:text-[var(--ui-danger-text)]"
                            title={t('appIdentity.clearSlotBtn')}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'previews' && (
            <AppIdentityPreviews
              identity={identity}
              assetUrls={assetUrls}
              fallbackTitle={project.mainMenu.gameTitle}
            />
          )}

          {activeTab === 'validation' && (
            <div className="space-y-5">
              {/* Checklist */}
              <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
                <h3 className="mb-3 text-xs font-semibold text-[var(--ui-text)]">
                  {t('appIdentity.checklistTitle')}
                </h3>
                <ul className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  {[
                    {ok: validation.checklist.hasIdentityFields, label: t('appIdentity.checkIdentity')},
                    {ok: validation.checklist.hasColors, label: t('appIdentity.checkColors')},
                    {ok: validation.checklist.hasFavicon, label: t('appIdentity.checkFavicon')},
                    {ok: validation.checklist.hasPwaIcons, label: t('appIdentity.checkPwaIcons')},
                    {ok: validation.checklist.hasMaskableIcon, label: t('appIdentity.checkMaskable')},
                    {ok: validation.checklist.hasAppleTouchIcon, label: t('appIdentity.checkAppleTouch')},
                    {ok: validation.checklist.hasSplashImage, label: t('appIdentity.checkSplash')},
                  ].map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2"
                    >
                      {item.ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ui-success)]" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--ui-warning-text)]" />
                      )}
                      <span className="text-[var(--ui-text)]">{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Issues */}
              {validation.issues.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] p-4 text-xs font-medium text-[var(--ui-success-text)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{t('appIdentity.validationAllClear')}</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {validation.errors.length > 0 && (
                    <div className="rounded-xl border border-[var(--ui-danger-border)] bg-[var(--ui-danger-soft)] p-4">
                      <h4 className="mb-2 text-xs font-semibold text-[var(--ui-danger-text)]">
                        {t('appIdentity.validationErrors', {count: validation.errors.length})}
                      </h4>
                      <ul className="space-y-1.5 text-[11px] text-[var(--ui-text)]">
                        {validation.errors.map((issue, idx) => (
                          <li key={`${issue.code}-${issue.field ?? idx}`} className="flex items-start gap-1.5">
                            <span className="mt-0.5 text-[var(--ui-danger-text)]">•</span>
                            <span>
                              {issue.slotId ? `${t(`appIdentity.slots.${issue.slotId}`)}: ` : ''}
                              {renderIssueText(issue)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {validation.warnings.length > 0 && (
                    <div className="rounded-xl border border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] p-4">
                      <h4 className="mb-2 text-xs font-semibold text-[var(--ui-warning-text)]">
                        {t('appIdentity.validationWarnings', {count: validation.warnings.length})}
                      </h4>
                      <ul className="space-y-1.5 text-[11px] text-[var(--ui-text)]">
                        {validation.warnings.map((issue, idx) => (
                          <li key={`${issue.code}-${issue.field ?? idx}`} className="flex items-start gap-1.5">
                            <span className="mt-0.5 text-[var(--ui-warning-text)]">•</span>
                            <span>
                              {issue.slotId ? `${t(`appIdentity.slots.${issue.slotId}`)}: ` : ''}
                              {renderIssueText(issue)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Read-Only Future Manifest Draft */}
              <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ui-text)]">
                  <FileJson className="h-4 w-4 text-[var(--ui-accent-fg)]" />
                  <span>{t('appIdentity.manifestDraftTitle')}</span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--ui-text-muted)]">
                  {t('appIdentity.manifestDraftHint')}
                </p>
                <pre className="font-studio-mono mt-3 max-h-64 overflow-auto rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3 text-[11px] leading-relaxed text-[var(--ui-text)]">
                  {JSON.stringify(manifestDraft, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pool Picker Dialog */}
      {poolPickerTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pool-picker-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
        >
          <div className="flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--ui-border)] px-4 py-3">
              <h3 id="pool-picker-title" className="text-sm font-semibold text-[var(--ui-text)]">
                {t('appIdentity.poolPickerTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setPoolPickerTarget(null)}
                className="rounded-lg p-1 text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {imageAssets.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--ui-text-muted)]">
                  {t('appIdentity.poolPickerEmpty')}
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {imageAssets.map((meta) => (
                    <button
                      key={meta.assetId}
                      type="button"
                      onClick={() => {
                        const target = poolPickerTarget;
                        setPoolPickerTarget(null);
                        requestSlotChange({slotId: target, nextAssetId: meta.assetId});
                      }}
                      className="flex flex-col gap-1.5 overflow-hidden rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-1.5 text-left transition-colors hover:border-[var(--ui-accent)]"
                    >
                      <div className="flex h-20 w-full items-center justify-center overflow-hidden rounded bg-[var(--ui-surface)]">
                        {assetUrls[meta.assetId] ? (
                          <img
                            src={assetUrls[meta.assetId]}
                            alt={meta.fileName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="h-5 w-5 text-[var(--ui-text-subtle)]" />
                        )}
                      </div>
                      <span className="truncate text-[10px] font-medium text-[var(--ui-text)]">
                        {meta.fileName}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Non-destructive Crop & Resize Modal */}
      {cropSlotSpec && originalUrl && (
        <IconCropModal
          isOpen
          sourceUrl={originalUrl}
          slotSpec={cropSlotSpec}
          defaultBgColor={normalizeAppHexColor(
            identity.backgroundColor,
            DEFAULT_APP_BACKGROUND_COLOR,
          )}
          onApply={async (file) => {
            const uploaded = await onUploadAssetToPool(file, 'image', {
              folderPath: APP_IDENTITY_ICON_FOLDER,
              disableOptimize: true,
            });
            if (!uploaded) return;
            const targetSlot = cropSlotSpec.id;
            const sourceId = identity.originalSourceAssetId ?? undefined;
            setCropSlotId(null);
            requestSlotChange({
              slotId: targetSlot,
              nextAssetId: uploaded.assetId,
              derivedFrom: sourceId,
            });
          }}
          onClose={() => setCropSlotId(null)}
        />
      )}
    </div>
  );
}
