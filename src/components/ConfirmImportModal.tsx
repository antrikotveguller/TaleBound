import {useEffect, useState} from 'react';
import {AlertTriangle, CheckCircle2, Download, FileJson2, X} from 'lucide-react';
import {ProjectBackupInspection} from '../db/indexedDb';
import {useI18n} from '../i18n/I18nContext';

interface ConfirmImportModalProps {
  isOpen: boolean;
  fileName: string;
  inspection: ProjectBackupInspection | null;
  canDownloadCurrentBackup: boolean;
  isImporting: boolean;
  onConfirm: (downloadCurrentFirst: boolean) => void;
  onCancel: () => void;
}

export function ConfirmImportModal({
  isOpen,
  fileName,
  inspection,
  canDownloadCurrentBackup,
  isImporting,
  onConfirm,
  onCancel,
}: ConfirmImportModalProps) {
  const {t} = useI18n();
  const [downloadCurrentFirst, setDownloadCurrentFirst] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDownloadCurrentFirst(false);
    }
  }, [isOpen, fileName]);

  useEffect(() => {
    if (!isOpen || isImporting) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isImporting, onCancel]);

  if (!isOpen || !inspection) return null;

  const hasIntegrityWarnings =
    inspection.missingAssetIds.length > 0 || inspection.invalidAssetEntriesCount > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onClick={() => {
        if (!isImporting) onCancel();
      }}
      style={{backgroundColor: 'var(--ui-scrim)'}}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        className="w-full max-w-lg rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-warning-soft)] text-[var(--ui-warning-text)]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="import-modal-title"
                className="font-display text-base font-semibold text-[var(--ui-text)]"
              >
                {t('importModal.title')}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ui-text-muted)]">
                {t('importModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isImporting}
            onClick={onCancel}
            aria-label={t('importModal.closeAria')}
            className="rounded-lg p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)] disabled:pointer-events-none disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[var(--ui-text-muted)]">
          {t('importModal.body')}
        </p>

        {/* Parsed backup metadata summary */}
        <div className="mt-4 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[var(--ui-text)]">
            <FileJson2 className="h-4 w-4 shrink-0 text-[var(--ui-accent-fg)]" />
            <span className="truncate">{fileName}</span>
          </div>
          <dl className="mt-2.5 grid grid-cols-3 gap-2 border-t border-[var(--ui-border)] pt-2.5 text-[11px]">
            <div>
              <dt className="text-[var(--ui-text-subtle)]">{t('importModal.gameLabel')}</dt>
              <dd className="mt-0.5 truncate font-medium text-[var(--ui-text)]">
                {inspection.gameTitle}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ui-text-subtle)]">{t('importModal.scenesLabel')}</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-[var(--ui-text)]">
                {t('importModal.sceneCountValue', {count: inspection.sceneCount})}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ui-text-subtle)]">{t('importModal.assetsLabel')}</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-[var(--ui-text)]">
                {t('importModal.assetCountValue', {count: inspection.assetCount})}
              </dd>
            </div>
          </dl>
        </div>

        {/* Asset reference integrity inspection */}
        <div
          className={`mt-3 rounded-lg border px-3.5 py-2.5 text-xs ${
            hasIntegrityWarnings
              ? 'border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] text-[var(--ui-warning-text)]'
              : 'border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] text-[var(--ui-success-text)]'
          }`}
        >
          {hasIntegrityWarnings ? (
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-1 leading-relaxed">
                {inspection.missingAssetIds.length > 0 && (
                  <p>
                    {t('importModal.missingAssetsWarning', {
                      count: inspection.missingAssetIds.length,
                    })}
                  </p>
                )}
                {inspection.invalidAssetEntriesCount > 0 && (
                  <p>
                    {t('importModal.invalidAssetsWarning', {
                      count: inspection.invalidAssetEntriesCount,
                    })}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {t('importModal.integrityOk', {count: inspection.referencedAssetCount})}
              </span>
            </div>
          )}
        </div>

        {/* Pre-import backup checkbox */}
        {canDownloadCurrentBackup && (
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3 text-xs transition-colors hover:border-[var(--ui-accent-border)]">
            <input
              type="checkbox"
              checked={downloadCurrentFirst}
              disabled={isImporting}
              onChange={(e) => setDownloadCurrentFirst(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-[var(--ui-accent)]"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--ui-text)]">
                <Download className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                <span>{t('importModal.downloadCurrentFirstLabel')}</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
                {t('importModal.downloadCurrentFirstHint')}
              </p>
            </div>
          </label>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isImporting}
            onClick={onCancel}
            className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)] disabled:pointer-events-none disabled:opacity-40"
          >
            {t('importModal.cancel')}
          </button>
          <button
            type="button"
            disabled={isImporting}
            onClick={() => onConfirm(downloadCurrentFirst)}
            className="rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] disabled:pointer-events-none disabled:opacity-60"
          >
            {isImporting ? t('importModal.importing') : t('importModal.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
