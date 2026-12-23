import {useEffect} from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  FileWarning,
  GitBranch,
  Loader2,
  MessageSquareOff,
  VolumeX,
  X,
} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';
import {ExportPackageMode} from '../types/project';
import {formatBytesTr} from '../utils/formatters';
import {formatBytesAsMb,MEDIA_LIMITS} from '../utils/mediaProcessor';
import {ExportValidationReport, MissingAssetIssue} from '../utils/projectValidation';

interface ExportPreflightModalProps {
  isOpen: boolean;
  exportMode: ExportPackageMode | null;
  report: ExportValidationReport | null;
  rawMediaBytes?: number;
  isExporting: boolean;
  onConfirmExportAnyway: () => void;
  onSwitchToZip?: () => void;
  onFixMenu: () => void;
  onFixScene: (sceneId?: string) => void;
  onCancel: () => void;
}

export function ExportPreflightModal({
  isOpen,
  exportMode,
  report,
  rawMediaBytes = 0,
  isExporting,
  onConfirmExportAnyway,
  onSwitchToZip,
  onFixMenu,
  onFixScene,
  onCancel,
}: ExportPreflightModalProps) {
  const {lang, t} = useI18n();

  useEffect(() => {
    if (!isOpen || isExporting) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isExporting, onCancel]);

  if (!isOpen || !report || !exportMode) return null;

  const isLargeHtmlAdvisory =
    exportMode === 'single-html' && rawMediaBytes > MEDIA_LIMITS.LARGE_HTML_MEDIA_WARN_BYTES;

  const formatSceneName = (sceneIndex?: number, sceneTitle?: string) => {
    if (sceneTitle && sceneTitle.trim().length > 0) {
      return sceneIndex !== undefined ? `#${sceneIndex + 1} ${sceneTitle.trim()}` : sceneTitle.trim();
    }
    return t('stepScene.sceneFallbackTitle', {index: (sceneIndex ?? 0) + 1});
  };

  const formatMissingLocation = (item: MissingAssetIssue) => {
    switch (item.locationKind) {
      case 'menu-bg':
        return t('exportPreflightModal.locationMenuBg');
      case 'menu-intro':
        return t('exportPreflightModal.locationMenuIntro');
      case 'menu-music':
        return t('exportPreflightModal.locationMenuMusic');
      case 'scene-bg':
        return t('exportPreflightModal.locationSceneBg', {
          scene: formatSceneName(item.sceneIndex, item.sceneTitle),
        });
      case 'scene-music':
        return t('exportPreflightModal.locationSceneMusic', {
          scene: formatSceneName(item.sceneIndex, item.sceneTitle),
        });
      case 'character-sprite':
        return t('exportPreflightModal.locationCharSprite', {
          scene: formatSceneName(item.sceneIndex, item.sceneTitle),
          character: item.characterName || '—',
        });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-preflight-title"
      onClick={() => {
        if (!isExporting) onCancel();
      }}
      style={{backgroundColor: 'var(--ui-scrim)'}}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-warning-soft)] text-[var(--ui-warning-text)]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="export-preflight-title"
                className="font-display text-base font-semibold text-[var(--ui-text)]"
              >
                {t('exportPreflightModal.title')}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ui-text-muted)]">
                {report.hasIssues
                  ? t('exportPreflightModal.subtitle', {count: report.totalWarnings})
                  : t('exportPreflightModal.largeMediaSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onCancel}
            aria-label={t('exportPreflightModal.closeAria')}
            className="rounded-lg p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)] disabled:pointer-events-none disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {report.hasIssues && (
          <p className="mt-3 text-xs leading-relaxed text-[var(--ui-text-muted)]">
            {t('exportPreflightModal.body')}
          </p>
        )}

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pe-1 text-xs">
          {/* Large project (>40 MB) advisory for Single-File HTML */}
          {isLargeHtmlAdvisory && (
            <div className="rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] p-3">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--ui-warning-text)]">
                <Archive className="h-4 w-4 shrink-0" />
                <span>
                  {t('exportPreflightModal.largeHtmlZipTitle', {
                    size: formatBytesTr(rawMediaBytes, lang),
                    limit: formatBytesAsMb(MEDIA_LIMITS.LARGE_HTML_MEDIA_WARN_BYTES),
                  })}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-[var(--ui-text)]">
                {t('exportPreflightModal.largeHtmlZipDesc')}
              </p>
            </div>
          )}

          {/* Missing Assets */}
          {report.missingAssets.length > 0 && (
            <div className="rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] p-3">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--ui-warning-text)]">
                <FileWarning className="h-4 w-4 shrink-0" />
                <span>
                  {t('exportPreflightModal.missingAssetsHeading', {
                    count: report.missingAssets.length,
                  })}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {report.missingAssets.map((item, idx) => {
                  const isMenu =
                    item.locationKind === 'menu-bg' ||
                    item.locationKind === 'menu-intro' ||
                    item.locationKind === 'menu-music';
                  return (
                    <li
                      key={`${item.assetId}-${item.locationKind}-${item.sceneId ?? 'menu'}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[var(--ui-text)]">
                          {formatMissingLocation(item)}
                        </div>
                        <div className="font-studio-mono truncate text-[10px] text-[var(--ui-text-subtle)]">
                          assetId: {item.assetId}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={() => (isMenu ? onFixMenu() : onFixScene(item.sceneId))}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] font-medium text-[var(--ui-accent-fg)] hover:border-[var(--ui-accent-border)]"
                      >
                        <span>{t('exportPreflightModal.fixBtn')}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Unlinked or dead-target choices */}
          {report.unlinkedChoices.length > 0 && (
            <div className="rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-surface-2)] p-3">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--ui-warning-text)]">
                <GitBranch className="h-4 w-4 shrink-0" />
                <span>
                  {t('exportPreflightModal.unlinkedChoicesHeading', {
                    count: report.unlinkedChoices.length,
                  })}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {report.unlinkedChoices.map((item) => (
                  <li
                    key={`${item.sceneId}-${item.choiceId}`}
                    className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[var(--ui-text)]">
                        {formatSceneName(item.sceneIndex, item.sceneTitle)} ·{' '}
                        {item.choiceLabel || `#${item.choiceIndex + 1}`}
                      </div>
                      <div className="text-[11px] text-[var(--ui-text-muted)]">
                        {item.reason === 'dead-target'
                          ? t('exportPreflightModal.deadTargetHint', {
                              targetId: item.deadTargetId ?? '',
                            })
                          : t('exportPreflightModal.unsetTargetHint')}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => onFixScene(item.sceneId)}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] font-medium text-[var(--ui-accent-fg)] hover:border-[var(--ui-accent-border)]"
                    >
                      <span>{t('exportPreflightModal.fixBtn')}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Dead nextSceneId */}
          {report.deadNextScenes.length > 0 && (
            <div className="rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-surface-2)] p-3">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--ui-warning-text)]">
                <GitBranch className="h-4 w-4 shrink-0" />
                <span>
                  {t('exportPreflightModal.deadNextHeading', {
                    count: report.deadNextScenes.length,
                  })}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {report.deadNextScenes.map((item) => (
                  <li
                    key={`dead-next-${item.sceneId}`}
                    className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[var(--ui-text)]">
                        {formatSceneName(item.sceneIndex, item.sceneTitle)}
                      </div>
                      <div className="font-studio-mono truncate text-[10px] text-[var(--ui-text-muted)]">
                        nextSceneId: {item.deadTargetId}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => onFixScene(item.sceneId)}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] font-medium text-[var(--ui-accent-fg)] hover:border-[var(--ui-accent-border)]"
                    >
                      <span>{t('exportPreflightModal.fixBtn')}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Empty dialogues */}
          {report.emptyDialogues.length > 0 && (
            <div className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--ui-text)]">
                <MessageSquareOff className="h-4 w-4 shrink-0 text-[var(--ui-warning-text)]" />
                <span>
                  {t('exportPreflightModal.emptyDialoguesHeading', {
                    count: report.emptyDialogues.length,
                  })}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {report.emptyDialogues.map((item) => (
                  <li
                    key={`empty-dlg-${item.sceneId}`}
                    className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5"
                  >
                    <span className="truncate font-medium text-[var(--ui-text)]">
                      {formatSceneName(item.sceneIndex, item.sceneTitle)}
                    </span>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => onFixScene(item.sceneId)}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] font-medium text-[var(--ui-accent-fg)] hover:border-[var(--ui-accent-border)]"
                    >
                      <span>{t('exportPreflightModal.fixBtn')}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Empty custom audio */}
          {report.emptyCustomAudio.length > 0 && (
            <div className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--ui-text)]">
                <VolumeX className="h-4 w-4 shrink-0 text-[var(--ui-warning-text)]" />
                <span>
                  {t('exportPreflightModal.emptyCustomAudioHeading', {
                    count: report.emptyCustomAudio.length,
                  })}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {report.emptyCustomAudio.map((item) => (
                  <li
                    key={`empty-audio-${item.sceneId}`}
                    className="flex items-center justify-between gap-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5"
                  >
                    <span className="truncate font-medium text-[var(--ui-text)]">
                      {formatSceneName(item.sceneIndex, item.sceneTitle)}
                    </span>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => onFixScene(item.sceneId)}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-[11px] font-medium text-[var(--ui-accent-fg)] hover:border-[var(--ui-accent-border)]"
                    >
                      <span>{t('exportPreflightModal.fixBtn')}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-[var(--ui-border)] pt-4">
          <button
            type="button"
            disabled={isExporting}
            onClick={onCancel}
            className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] disabled:pointer-events-none disabled:opacity-40"
          >
            {t('exportPreflightModal.cancelBtn')}
          </button>
          {isLargeHtmlAdvisory && onSwitchToZip && (
            <button
              type="button"
              disabled={isExporting}
              onClick={onSwitchToZip}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] px-4 py-2 text-xs font-semibold text-[var(--ui-success-text)] transition-colors hover:opacity-90 disabled:pointer-events-none disabled:opacity-60"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>{t('exportPreflightModal.switchToZipBtn')}</span>
            </button>
          )}
          <button
            type="button"
            disabled={isExporting}
            onClick={onConfirmExportAnyway}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] disabled:pointer-events-none disabled:opacity-60"
          >
            {isExporting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>
              {exportMode === 'zip-package'
                ? t('exportPreflightModal.exportAnywayZipBtn')
                : exportMode === 'pwa-package'
                  ? t('pwaExport.exportPreflightBtn')
                  : t('exportPreflightModal.exportAnywayHtmlBtn')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
