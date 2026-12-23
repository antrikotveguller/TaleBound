import {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  CheckCircle2,
  FileCode2,
  Loader2,
  Monitor,
  Play,
  WifiOff,
} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import {
  AssetMeta,
  ExportPackageMode,
  GameResolutionId,
  LanguageCode,
  PwaExportConfig,
  TaleboundProject,
  WizardStep,
} from '../../types/project';
import {createDefaultPwaExportConfig} from '../../utils/export/pwaBuilder';
import {formatBytesTr} from '../../utils/formatters';
import {
  auditProjectExportReadiness,
  estimateExportSizes,
  exportPwaGamePackage,
  exportSingleHtmlGame,
  exportZipGamePackage,
} from '../../utils/gameExporter';
import {formatBytesAsMb, MEDIA_LIMITS} from '../../utils/mediaProcessor';
import {analyzeProjectForExport, ExportValidationReport} from '../../utils/projectValidation';
import {GAME_RESOLUTIONS} from '../../utils/resolution';
import {GameLanguageSelector} from '../GameLanguageSelector';
import {ExportPreflightModal} from '../ExportPreflightModal';
import {PwaExportCard} from '../export/PwaExportCard';

interface StepPreviewAndExportProps {
  project: TaleboundProject;
  assetMetas: AssetMeta[];
  onOpenPlayer: () => void;
  onOpenAppIdentity?: () => void;
  onJumpToStep?: (step: WizardStep, sceneId?: string) => void;
  onChangePreferredExportMode: (mode: ExportPackageMode) => void;
  onUpdatePwaConfig?: (config: PwaExportConfig) => void;
  onChangeGameLanguage: (lang: LanguageCode) => void;
  onChangeResolution: (resolution: GameResolutionId) => void;
  onNotify: (type: 'info' | 'success' | 'error', text: string) => void;
}

export function StepPreviewAndExport({
  project,
  assetMetas,
  onOpenPlayer,
  onOpenAppIdentity,
  onJumpToStep,
  onChangePreferredExportMode,
  onUpdatePwaConfig,
  onChangeGameLanguage,
  onChangeResolution,
  onNotify,
}: StepPreviewAndExportProps) {
  const {lang, t} = useI18n();
  const [exportingMode, setExportingMode] = useState<ExportPackageMode | null>(null);
  const [offlineStrict, setOfflineStrict] = useState<boolean>(false);
  const [fallbackPwaConfig, setFallbackPwaConfig] = useState<PwaExportConfig>(() =>
    project.pwaConfig ?? createDefaultPwaExportConfig(project, 'standalone'),
  );
  const pwaConfig = project.pwaConfig ?? fallbackPwaConfig;

  const handleChangePwaConfig = (nextConfig: PwaExportConfig) => {
    setFallbackPwaConfig(nextConfig);
    onUpdatePwaConfig?.(nextConfig);
  };
  const [pendingPreflight, setPendingPreflight] = useState<{
    mode: ExportPackageMode;
    report: ExportValidationReport;
  } | null>(null);

  const sizeEstimate = useMemo(
    () => estimateExportSizes(project, assetMetas),
    [project, assetMetas],
  );

  const readinessReport = useMemo(
    () =>
      analyzeProjectForExport(
        project,
        assetMetas.map((m) => m.assetId),
      ),
    [project, assetMetas],
  );

  const preferredMode = project.preferredExportMode ?? 'single-html';

  const exportAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      exportAbortRef.current?.abort();
      exportAbortRef.current = null;
    };
  }, []);

  const cancelActiveExport = () => {
    exportAbortRef.current?.abort();
  };

  const executeExport = async (mode: ExportPackageMode) => {
    if (exportingMode) return;
    const controller = new AbortController();
    exportAbortRef.current = controller;
    onChangePreferredExportMode(mode);
    setExportingMode(mode);
    try {
      const result =
        mode === 'single-html'
          ? await exportSingleHtmlGame(project, {offlineStrict, signal: controller.signal})
          : mode === 'zip-package'
            ? await exportZipGamePackage(project, {offlineStrict, signal: controller.signal})
            : await exportPwaGamePackage(project, pwaConfig, {
                offlineStrict: offlineStrict || pwaConfig.offlineStrictFonts,
                signal: controller.signal,
              });

      if (!mountedRef.current) return;
      if (result.missingAssetIds.length > 0 || result.report.hasIssues) {
        onNotify(
          'info',
          t('exporter.exportCompletedWithWarnings', {
            missing: result.missingAssetIds.length,
            warnings: result.report.totalWarnings,
          }),
        );
      } else {
        onNotify(
          'success',
          t(
            mode === 'single-html'
              ? 'exporter.exportSuccessHtml'
              : mode === 'zip-package'
                ? 'exporter.exportSuccessZip'
                : 'pwaExport.exportSuccess',
          ),
        );
      }
    } catch (err) {
      if (!mountedRef.current) return;
      if (err instanceof Error && err.name === 'AbortError') {
        onNotify('info', t('exporter.exportCancelled'));
      } else {
        onNotify('error', err instanceof Error ? err.message : t('exporter.exportError'));
      }
    } finally {
      if (exportAbortRef.current === controller) {
        exportAbortRef.current = null;
      }
      if (mountedRef.current) {
        setExportingMode(null);
        setPendingPreflight(null);
      }
    }
  };

  const isLargeMediaForSingleHtml =
    sizeEstimate.rawMediaBytes > MEDIA_LIMITS.LARGE_HTML_MEDIA_WARN_BYTES;

  const requestExport = async (mode: ExportPackageMode) => {
    if (exportingMode) return;
    try {
      const liveReport = await auditProjectExportReadiness(project);
      if (liveReport.hasIssues || (mode === 'single-html' && isLargeMediaForSingleHtml)) {
        setPendingPreflight({mode, report: liveReport});
        return;
      }
      await executeExport(mode);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : t('exporter.exportError'));
    }
  };

  const handleExportSingleHtml = () => void requestExport('single-html');
  const handleExportZip = () => void requestExport('zip-package');
  const handleExportPwa = () => void requestExport('pwa-package');

  return (
    <section aria-labelledby="step-5-heading" className="space-y-6">
      <div>
        <h1
          id="step-5-heading"
          className="font-display text-xl font-bold text-[var(--ui-text)] sm:text-2xl"
        >
          {t('exporter.heading')}
        </h1>
        <p className="mt-1 text-sm text-[var(--ui-text-muted)]">{t('exporter.subheading')}</p>
      </div>

      {/* Full Game Player Launch Card */}
      <div className="rounded-xl border border-[var(--ui-accent-border)] bg-[var(--ui-surface-2)] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-[var(--ui-text)]">
              {t('exporter.playCardTitle')}
            </h2>
            <p className="text-xs leading-relaxed text-[var(--ui-text-muted)]">
              {t('exporter.playCardDesc')}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPlayer}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--ui-accent)] px-5 py-2.5 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap"
          >
            <Play className="h-4 w-4" />
            <span>{t('exporter.playButton')}</span>
          </button>
        </div>
      </div>

      {/* Target Game Language Selector for HTML/ZIP Export */}
      <GameLanguageSelector
        idPrefix="step5"
        label={t('exporter.gameLangCardTitle')}
        hint={t('exporter.gameLangCardDesc')}
        gameLanguage={project.gameLanguage}
        onChangeGameLanguage={onChangeGameLanguage}
        t={t}
      />

      {/* Game Resolution & Aspect Ratio Card */}
      <div className="space-y-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
        <div className="flex items-start gap-2.5">
          <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" />
          <div>
            <h2 className="text-xs font-semibold text-[var(--ui-text)]">
              {t('exporter.resolutionCardTitle')}
            </h2>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
              {t('exporter.resolutionCardDesc')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {GAME_RESOLUTIONS.map((res) => {
            const active = project.resolution === res.id;
            return (
              <button
                key={res.id}
                type="button"
                onClick={() => onChangeResolution(res.id)}
                aria-pressed={active}
                className={`tb-text-left flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  active
                    ? 'border-[var(--ui-accent)] bg-[var(--ui-surface)] text-[var(--ui-text)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]'
                }`}
              >
                <span className="font-studio-mono font-semibold tabular-nums">
                  {res.width} × {res.height}
                </span>
                <span
                  className={`text-[11px] ${
                    active ? 'text-[var(--ui-accent-fg)]' : 'text-[var(--ui-text-muted)]'
                  }`}
                >
                  {t(`resolution.shortTags.${res.id}`)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Deduplicated Asset & Size Estimate Bar */}
      <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4">
        <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('exporter.uniqueAssetsLabel')}</dt>
            <dd className="mt-1 font-medium text-[var(--ui-text)] tabular-nums">
              {t('exporter.fileCountSize', {
                count: sizeEstimate.uniqueAssetCount,
                size: formatBytesTr(sizeEstimate.rawMediaBytes, lang),
              })}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('exporter.estimatedHtmlSize')}</dt>
            <dd dir="ltr" className="font-studio-mono mt-1 font-semibold text-[var(--ui-accent-fg)] tabular-nums bidi-isolate text-start">
              ~{formatBytesTr(sizeEstimate.estimatedSingleHtmlBytes, lang)}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('exporter.estimatedZipSize')}</dt>
            <dd dir="ltr" className="font-studio-mono mt-1 font-semibold text-[var(--ui-success-text)] tabular-nums bidi-isolate text-start">
              ~{formatBytesTr(sizeEstimate.estimatedZipBytes, lang)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Live Pre-Export Validation Status Banner */}
      <div
        className={`rounded-xl border p-4 text-xs ${
          readinessReport.hasIssues
            ? 'border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)]'
            : 'border-[var(--ui-success-border)] bg-[var(--ui-success-soft)]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {readinessReport.hasIssues ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-warning-text)]" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-success)]" />
            )}
            <div>
              <p
                className={`font-semibold ${
                  readinessReport.hasIssues
                    ? 'text-[var(--ui-warning-text)]'
                    : 'text-[var(--ui-success-text)]'
                }`}
              >
                {readinessReport.hasIssues
                  ? t('exporter.preflightSummaryWarnTitle', {
                      count: readinessReport.totalWarnings,
                    })
                  : t('exporter.preflightSummaryCleanTitle')}
              </p>
              <p className="mt-0.5 leading-relaxed text-[var(--ui-text)]">
                {readinessReport.hasIssues
                  ? t('exporter.preflightSummaryWarnDesc')
                  : t('exporter.preflightSummaryCleanDesc')}
              </p>
            </div>
          </div>

          {readinessReport.hasIssues && onJumpToStep && (
            <button
              type="button"
              onClick={() => {
                const firstMissing = readinessReport.missingAssets[0];
                const firstSceneId =
                  firstMissing?.sceneId ??
                  readinessReport.unlinkedChoices[0]?.sceneId ??
                  readinessReport.deadNextScenes[0]?.sceneId ??
                  readinessReport.emptyDialogues[0]?.sceneId ??
                  readinessReport.emptyCustomAudio[0]?.sceneId;
                if (firstSceneId) {
                  onJumpToStep(3, firstSceneId);
                } else {
                  onJumpToStep(2);
                }
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-surface)] px-3 py-1.5 font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] whitespace-nowrap"
            >
              <span>{t('exportPreflightModal.fixBtn')}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            </button>
          )}
        </div>
      </div>

      {/* Strict Offline Package Toggle */}
      <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 text-xs transition-colors hover:border-[var(--ui-border-strong)]">
        <div className="flex items-start gap-2.5">
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" />
          <div>
            <div className="font-semibold text-[var(--ui-text)]">
              {t('exporter.offlineStrictLabel')}
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
              {t('exporter.offlineStrictDesc')}
            </p>
          </div>
        </div>
        <input
          type="checkbox"
          checked={offlineStrict}
          onChange={(e) => setOfflineStrict(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--ui-accent)]"
        />
      </label>

      {/* Export Option 1: Single HTML (Base64 Embedded) */}
      <div
        className={`rounded-xl border p-5 transition-colors ${
          preferredMode === 'single-html'
            ? 'border-[var(--ui-accent-border)] bg-[var(--ui-surface-2)]'
            : 'border-[var(--ui-border)] bg-[var(--ui-surface)]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]">
              <FileCode2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-semibold text-[var(--ui-text)]">
                  {t('exporter.singleHtmlTitle')}
                </h2>
                {preferredMode === 'single-html' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-accent-fg)]">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>{t('exporter.selectedPreference')}</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ui-text-muted)]">
                {t('exporter.singleHtmlDesc')}
              </p>
              <p className="mt-2 text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                {t('exporter.estimatedHtmlSize')}:{' '}
                <strong className="text-[var(--ui-text)]">
                  ~{formatBytesTr(sizeEstimate.estimatedSingleHtmlBytes, lang)}
                </strong>
              </p>
              {isLargeMediaForSingleHtml && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] p-2.5 text-[11px] leading-relaxed">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ui-warning-text)]" />
                  <div>
                    <div className="font-semibold text-[var(--ui-warning-text)]">
                      {t('exporter.largeHtmlZipTitle', {
                        size: formatBytesTr(sizeEstimate.rawMediaBytes, lang),
                        limit: formatBytesAsMb(MEDIA_LIMITS.LARGE_HTML_MEDIA_WARN_BYTES),
                      })}
                    </div>
                    <p className="mt-0.5 text-[var(--ui-text)]">
                      {t('exporter.largeHtmlZipDesc')}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] pt-3.5">
          <button
            type="button"
            onClick={() => onChangePreferredExportMode('single-html')}
            className="text-xs font-medium text-[var(--ui-text-muted)] transition-colors hover:text-[var(--ui-text)]"
          >
            {t('exporter.setAsDefault')}
          </button>

          <div className="flex items-center gap-2">
            {exportingMode === 'single-html' && (
              <button
                type="button"
                onClick={cancelActiveExport}
                className="inline-flex items-center rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
              >
                {t('exporter.cancelExport')}
              </button>
            )}
            <button
              type="button"
              disabled={exportingMode !== null}
              onClick={handleExportSingleHtml}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] disabled:opacity-50 whitespace-nowrap"
            >
              {exportingMode === 'single-html' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{t('exporter.preparingExport')}</span>
                </>
              ) : (
                <>
                  <FileCode2 className="h-3.5 w-3.5" />
                  <span>{t('exporter.singleHtmlButton')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Export Option 2: ZIP Package (index.html + assets/) */}
      <div
        className={`rounded-xl border p-5 transition-colors ${
          preferredMode === 'zip-package'
            ? 'border-[var(--ui-success-border)] bg-[var(--ui-surface-2)]'
            : 'border-[var(--ui-border)] bg-[var(--ui-surface)]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-success-soft)] text-[var(--ui-success-text)]">
              <Archive className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-semibold text-[var(--ui-text)]">
                  {t('exporter.zipTitle')}
                </h2>
                {preferredMode === 'zip-package' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-success-text)]">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>{t('exporter.selectedPreference')}</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ui-text-muted)]">
                {t('exporter.zipDesc')}
              </p>
              <p className="mt-2 text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                {t('exporter.estimatedZipSize')}:{' '}
                <strong className="text-[var(--ui-text)]">
                  ~{formatBytesTr(sizeEstimate.estimatedZipBytes, lang)}
                </strong>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-border)] pt-3.5">
          <button
            type="button"
            onClick={() => onChangePreferredExportMode('zip-package')}
            className="text-xs font-medium text-[var(--ui-text-muted)] transition-colors hover:text-[var(--ui-text)]"
          >
            {t('exporter.setAsDefault')}
          </button>

          <div className="flex items-center gap-2">
            {exportingMode === 'zip-package' && (
              <button
                type="button"
                onClick={cancelActiveExport}
                className="inline-flex items-center rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
              >
                {t('exporter.cancelExport')}
              </button>
            )}
            <button
              type="button"
              disabled={exportingMode !== null}
              onClick={handleExportZip}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] px-4 py-2 text-xs font-semibold text-[var(--ui-success-text)] transition-colors hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
            >
              {exportingMode === 'zip-package' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{t('exporter.preparingExport')}</span>
                </>
              ) : (
                <>
                  <Archive className="h-3.5 w-3.5" />
                  <span>{t('exporter.zipButton')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Export Option 3: Progressive Web App (PWA) Package */}
      <PwaExportCard
        project={project}
        assetMetas={assetMetas}
        config={pwaConfig}
        estimatedZipBytes={sizeEstimate.estimatedZipBytes}
        rawMediaBytes={sizeEstimate.rawMediaBytes}
        isPreferred={preferredMode === 'pwa-package'}
        isExporting={exportingMode === 'pwa-package'}
        isDisabled={exportingMode !== null}
        onChangeConfig={handleChangePwaConfig}
        onSetPreferred={() => onChangePreferredExportMode('pwa-package')}
        onExport={handleExportPwa}
        onCancel={cancelActiveExport}
        onOpenAppIdentity={onOpenAppIdentity}
      />

      <ExportPreflightModal
        isOpen={Boolean(pendingPreflight)}
        exportMode={pendingPreflight?.mode ?? null}
        report={pendingPreflight?.report ?? null}
        rawMediaBytes={sizeEstimate.rawMediaBytes}
        isExporting={exportingMode !== null}
        onConfirmExportAnyway={() => {
          if (pendingPreflight) {
            void executeExport(pendingPreflight.mode);
          }
        }}
        onSwitchToZip={() => {
          if (pendingPreflight) {
            if (!pendingPreflight.report.hasIssues) {
              void executeExport('zip-package');
            } else {
              setPendingPreflight({...pendingPreflight, mode: 'zip-package'});
            }
          }
        }}
        onFixMenu={() => {
          setPendingPreflight(null);
          onJumpToStep?.(2);
        }}
        onFixScene={(sceneId) => {
          setPendingPreflight(null);
          onJumpToStep?.(3, sceneId);
        }}
        onCancel={() => {
          if (!exportingMode) {
            setPendingPreflight(null);
          }
        }}
      />
    </section>
  );
}
