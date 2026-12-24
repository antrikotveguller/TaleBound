import {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  Palette,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import type {
  AppDisplayMode,
  AppOrientationMode,
  AssetMeta,
  PwaExportConfig,
  PwaExportProfile,
  TaleboundProject,
} from '../../types/project';
import {APP_DISPLAY_MODES, APP_ORIENTATION_MODES} from '../../utils/appIdentity';
import {
  PWA_PROFILE_DEFAULTS,
  buildPwaCacheVersion,
  buildPwaClientScript,
  buildPwaManifest,
  buildPwaOfflineHtml,
  buildPwaServiceWorkerScript,
  buildSafePwaScopeSlug,
  type PwaIconAssetEntry,
  sanitizePwaCacheVersion,
  validatePwaPackage,
} from '../../utils/export/pwaBuilder';
import {formatBytesTr} from '../../utils/formatters';

export interface PwaExportCardProps {
  project: TaleboundProject;
  assetMetas: AssetMeta[];
  config: PwaExportConfig;
  estimatedZipBytes: number;
  rawMediaBytes: number;
  isPreferred: boolean;
  isExporting: boolean;
  isDisabled: boolean;
  onChangeConfig: (config: PwaExportConfig) => void;
  onSetPreferred: () => void;
  onExport: () => void;
  onCancel: () => void;
  onOpenAppIdentity?: () => void;
}

const PREVIEW_ICON_ENTRIES: readonly PwaIconAssetEntry[] = [
  {path: 'assets/icons/favicon-16x16.png', width: 16, height: 16, mimeType: 'image/png', purpose: 'favicon', source: 'generated-default'},
  {path: 'assets/icons/favicon-32x32.png', width: 32, height: 32, mimeType: 'image/png', purpose: 'favicon', source: 'generated-default'},
  {path: 'assets/icons/favicon-48x48.png', width: 48, height: 48, mimeType: 'image/png', purpose: 'favicon', source: 'generated-default'},
  {path: 'assets/icons/apple-touch-icon.png', width: 180, height: 180, mimeType: 'image/png', purpose: 'apple-touch', source: 'generated-default'},
  {path: 'assets/icons/icon-192.png', width: 192, height: 192, mimeType: 'image/png', purpose: 'any', source: 'generated-default'},
  {path: 'assets/icons/icon-512.png', width: 512, height: 512, mimeType: 'image/png', purpose: 'any', source: 'generated-default'},
  {path: 'assets/icons/icon-maskable-512.png', width: 512, height: 512, mimeType: 'image/png', purpose: 'maskable', source: 'generated-default', hasSafeZonePadding: true},
];

const PWA_PROFILE_CARDS: ReadonlyArray<{
  id: PwaExportProfile;
  titleKey: 'pwaExport.profileStandaloneTitle' | 'pwaExport.profileOfflineTitle' | 'pwaExport.profileZipTitle';
  descKey: 'pwaExport.profileStandaloneDesc' | 'pwaExport.profileOfflineDesc' | 'pwaExport.profileZipDesc';
  icon: typeof Smartphone;
}> = [
  {
    id: 'standalone',
    titleKey: 'pwaExport.profileStandaloneTitle',
    descKey: 'pwaExport.profileStandaloneDesc',
    icon: Smartphone,
  },
  {
    id: 'offline-ready',
    titleKey: 'pwaExport.profileOfflineTitle',
    descKey: 'pwaExport.profileOfflineDesc',
    icon: WifiOff,
  },
  {
    id: 'zip-package',
    titleKey: 'pwaExport.profileZipTitle',
    descKey: 'pwaExport.profileZipDesc',
    icon: Archive,
  },
];

export function PwaExportCard({
  project,
  assetMetas,
  config,
  estimatedZipBytes,
  rawMediaBytes,
  isPreferred,
  isExporting,
  isDisabled,
  onChangeConfig,
  onSetPreferred,
  onExport,
  onCancel,
  onOpenAppIdentity,
}: PwaExportCardProps) {
  const {lang, t} = useI18n();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [validationOpen, setValidationOpen] = useState(false);

  const previewValidation = useMemo(() => {
    const identity = project.appIdentity;
    const simulatedIcons: PwaIconAssetEntry[] = PREVIEW_ICON_ENTRIES.map((base) => {
      const slotMap: Record<string, string | null | undefined> = {
        'favicon-16x16.png': identity?.icons?.favicon16 ?? identity?.icons?.favicon,
        'favicon-32x32.png': identity?.icons?.favicon32 ?? identity?.icons?.favicon,
        'favicon-48x48.png': identity?.icons?.favicon48 ?? identity?.icons?.favicon,
        'apple-touch-icon.png': identity?.icons?.appleTouchIcon,
        'icon-192.png': identity?.icons?.icon192,
        'icon-512.png': identity?.icons?.icon512,
        'icon-maskable-512.png': identity?.icons?.maskableIcon,
      };
      const fileName = base.path.replace('assets/icons/', '');
      const hasUploaded = Boolean(slotMap[fileName]);
      return {
        ...base,
        source: hasUploaded
          ? 'uploaded'
          : identity?.originalSourceAssetId
            ? 'derived-from-source'
            : 'generated-default',
      };
    });

    const manifest = buildPwaManifest({
      project,
      config,
      icons: simulatedIcons,
    });
    const scopeSlug = buildSafePwaScopeSlug(project);
    const offlineHtml = config.includeOfflinePage
      ? buildPwaOfflineHtml({
          title: manifest.name,
          themeColor: manifest.theme_color,
          backgroundColor: manifest.background_color,
          lang: project.gameLanguage,
          iconRelPath: 'assets/icons/icon-192.png',
        })
      : null;

    const shellFiles = [
      'index.html',
      'styles.css',
      'runtime.js',
      'pwa-client.js',
      'manifest.webmanifest',
      ...(offlineHtml ? ['offline.html'] : []),
      ...simulatedIcons.map((i) => i.path),
    ];

    const swCode = buildPwaServiceWorkerScript({
      scopeSlug,
      cacheVersion: config.cacheVersion,
      shellFiles,
      imageFiles: [],
      audioFiles: [],
      fontFiles: [],
      hasOfflinePage: Boolean(offlineHtml),
      allowGoogleFonts: !config.offlineStrictFonts,
      maxCacheMb: config.maxCacheMb,
    });
    const pwaClientCode = buildPwaClientScript({
      themeColor: manifest.theme_color,
      backgroundColor: manifest.background_color,
      lang: project.gameLanguage,
      enableInstallPrompt: config.enableInstallPrompt,
    });

    const allPackagedPaths = [...shellFiles, 'sw.js', 'README.txt'];
    const runtimeMarkers = 'talebound_vn_saves_ tbExportSaveSlot tbValidateAndParseSaveFile';

    return validatePwaPackage({
      project,
      config,
      manifest,
      icons: simulatedIcons,
      serviceWorkerCode: swCode,
      offlineHtml,
      pwaClientCode,
      runtimeJs: runtimeMarkers,
      missingAssetIds: [],
      rawMediaBytes,
      allPackagedPaths,
    });
  }, [project, config, rawMediaBytes]);

  const handleSelectProfile = (profile: PwaExportProfile) => {
    const preset = PWA_PROFILE_DEFAULTS[profile];
    onChangeConfig({
      ...config,
      profile,
      displayMode: preset.displayMode,
      includeOfflinePage: preset.includeOfflinePage,
      enableInstallPrompt: preset.enableInstallPrompt,
      maxCacheMb: preset.maxCacheMb,
      offlineStrictFonts: preset.offlineStrictFonts,
    });
  };

  const configuredAssetCount = assetMetas.length;

  return (
    <div
      data-testid="pwa-export-card"
      className={`rounded-xl border p-5 transition-colors ${
        isPreferred
          ? 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)]'
          : 'border-[var(--ui-border)] bg-[var(--ui-surface)]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-semibold text-[var(--ui-text)]">
                {t('pwaExport.title')}
              </h2>
              <span className="rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[var(--ui-accent)]">
                {t('pwaExport.badge')}
              </span>
              {isPreferred && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-accent)]">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{t('exporter.selectedPreference')}</span>
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ui-text-muted)]">
              {t('pwaExport.subtitle')}
            </p>
            <p className="mt-1.5 text-[11px] text-[var(--ui-text-muted)] tabular-nums">
              {t('exporter.estimatedZipSize')}:{' '}
              <strong className="text-[var(--ui-text)]">
                ~{formatBytesTr(estimatedZipBytes + 140_000, lang)}
              </strong>
              {configuredAssetCount > 0 ? ` · ${configuredAssetCount} media` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen((prev) => !prev)}
          aria-expanded={settingsOpen}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)]"
        >
          <span>{settingsOpen ? t('pwaExport.hideSettingsBtn') : t('pwaExport.showSettingsBtn')}</span>
          {settingsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* 3 PWA Profiles */}
      <div className="mt-4">
        <div className="mb-2 text-[11px] font-semibold text-[var(--ui-text-muted)]">
          {t('pwaExport.profileLabel')}
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {PWA_PROFILE_CARDS.map((card) => {
            const Icon = card.icon;
            const active = config.profile === card.id;
            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectProfile(card.id)}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-bg)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-bg)]/50 hover:bg-[var(--ui-surface-hover)]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ui-text)]">
                    <Icon className={`h-3.5 w-3.5 ${active ? 'text-[var(--ui-accent)]' : 'text-[var(--ui-text-muted)]'}`} />
                    <span>{t(card.titleKey)}</span>
                  </span>
                  {active && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent)]" />}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
                  {t(card.descKey)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Settings Panel */}
      {settingsOpen && (
        <div className="mt-4 space-y-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-bg)]/60 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-[var(--ui-text-muted)]">
                {t('pwaExport.displayModeLabel')}
              </span>
              <select
                value={config.displayMode}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    displayMode: e.target.value as AppDisplayMode,
                  })
                }
                className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                {APP_DISPLAY_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {t(`appIdentity.displayModes.${mode}`)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-[var(--ui-text-muted)]">
                {t('pwaExport.orientationLabel')}
              </span>
              <select
                value={config.orientation}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    orientation: e.target.value as AppOrientationMode,
                  })
                }
                className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
              >
                {APP_ORIENTATION_MODES.map((ori) => (
                  <option key={ori} value={ori}>
                    {t(`appIdentity.orientations.${ori}`)}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="mb-1 block text-[11px] font-semibold text-[var(--ui-text-muted)]">
                {t('pwaExport.cacheVersionLabel')}
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={32}
                  value={config.cacheVersion}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      cacheVersion: sanitizePwaCacheVersion(e.target.value, config.cacheVersion),
                    })
                  }
                  className="min-w-0 flex-1 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={t('pwaExport.regenerateVersionAria')}
                  onClick={() =>
                    onChangeConfig({
                      ...config,
                      cacheVersion: buildPwaCacheVersion(
                        project.storyUid || project.mainMenu.gameTitle || 'vn',
                      ),
                    })
                  }
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-[var(--ui-text-muted)]">
                {t('pwaExport.maxCacheMbLabel')}
              </span>
              <input
                type="number"
                min={10}
                max={250}
                value={config.maxCacheMb}
                onChange={(e) => {
                  const val = Math.max(10, Math.min(250, Math.round(Number(e.target.value) || 40)));
                  onChangeConfig({...config, maxCacheMb: val});
                }}
                className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={config.includeOfflinePage}
                onChange={(e) =>
                  onChangeConfig({...config, includeOfflinePage: e.target.checked})
                }
                className="h-3.5 w-3.5 accent-[var(--ui-accent)]"
              />
              <span>{t('pwaExport.includeOfflinePageLabel')}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={config.enableInstallPrompt}
                onChange={(e) =>
                  onChangeConfig({...config, enableInstallPrompt: e.target.checked})
                }
                className="h-3.5 w-3.5 accent-[var(--ui-accent)]"
              />
              <span>{t('pwaExport.enableInstallPromptLabel')}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={config.offlineStrictFonts}
                onChange={(e) =>
                  onChangeConfig({...config, offlineStrictFonts: e.target.checked})
                }
                className="h-3.5 w-3.5 accent-[var(--ui-accent)]"
              />
              <span>{t('pwaExport.offlineStrictFontsLabel')}</span>
            </label>
          </div>

          {onOpenAppIdentity && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenAppIdentity}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent)] transition-opacity hover:opacity-90"
              >
                <Palette className="h-3.5 w-3.5" />
                <span>{t('pwaExport.editIdentityBtn')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* HTTPS / localhost notice + 12-point validation checklist */}
      <div className="mt-3.5 space-y-2.5">
        <div className="flex items-start gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-bg)]/50 px-3 py-2 text-[11px] text-[var(--ui-text-muted)]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ui-accent)]" />
          <div>
            <strong className="text-[var(--ui-text)]">{t('pwaExport.httpsNoticeTitle')}:</strong>{' '}
            <span>{t('pwaExport.httpsNoticeDesc')}</span>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-bg)]/40">
          <button
            type="button"
            onClick={() => setValidationOpen((prev) => !prev)}
            aria-expanded={validationOpen}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-xs"
          >
            <span className="flex items-center gap-1.5 font-semibold text-[var(--ui-text)]">
              <ShieldCheck
                className={`h-3.5 w-3.5 ${
                  previewValidation.isValid ? 'text-[var(--ui-success-text)]' : 'text-amber-400'
                }`}
              />
              <span>{t('pwaExport.validationToggleLabel')}</span>
            </span>
            <span className="flex items-center gap-2 text-[11px] text-[var(--ui-text-muted)]">
              <span>
                {previewValidation.errors.length > 0
                  ? t('pwaExport.validationHasErrors', {errors: previewValidation.errors.length})
                  : t('pwaExport.validationReady', {warnings: previewValidation.warnings.length})}
              </span>
              {validationOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {validationOpen && (
            <div className="border-t border-[var(--ui-border)] px-3 py-2.5">
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {previewValidation.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-[var(--ui-border)]/70 bg-[var(--ui-surface)]/50 px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 truncate text-[var(--ui-text)]">
                      {chk.passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ui-success-text)]" />
                      ) : chk.severity === 'error' ? (
                        <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      )}
                      <span className="truncate">{t(`pwaExport.checks.${chk.id}`)}</span>
                    </span>
                    <span className="shrink-0 text-[10px] text-[var(--ui-text-muted)]">{chk.detail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] pt-3.5">
        <button
          type="button"
          onClick={onSetPreferred}
          className="text-xs font-medium text-[var(--ui-text-muted)] transition-colors hover:text-[var(--ui-text)]"
        >
          {t('exporter.setAsDefault')}
        </button>

        <div className="flex items-center gap-2">
          {isExporting && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
            >
              {t('exporter.cancelExport')}
            </button>
          )}
          <button
            type="button"
            disabled={isDisabled}
            onClick={onExport}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[#070A14] transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{t('exporter.preparingExport')}</span>
              </>
            ) : (
              <>
                <Smartphone className="h-3.5 w-3.5" />
                <span>{t('pwaExport.exportButton')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
