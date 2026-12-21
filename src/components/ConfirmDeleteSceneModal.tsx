import {useEffect} from 'react';
import {AlertTriangle, Trash2, X} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';

interface ConfirmDeleteSceneModalProps {
  isOpen: boolean;
  sceneTitle: string;
  childCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteSceneModal({
  isOpen,
  sceneTitle,
  childCount,
  onConfirm,
  onCancel,
}: ConfirmDeleteSceneModalProps) {
  const {t} = useI18n();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-scene-modal-title"
      onClick={onCancel}
      style={{backgroundColor: 'var(--ui-scrim)'}}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{boxShadow: 'var(--ui-modal-shadow)'}}
        className="w-full max-w-md rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-danger-soft)] text-[var(--ui-danger-text)]">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="delete-scene-modal-title"
                className="font-display text-base font-semibold text-[var(--ui-text)]"
              >
                {t('deleteSceneModal.title')}
              </h2>
              <p className="mt-0.5 truncate text-xs text-[var(--ui-text-muted)]">
                {sceneTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('deleteSceneModal.closeAria')}
            className="rounded-lg p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--ui-text-muted)]">
          {t('deleteSceneModal.body', {title: sceneTitle})}
        </p>

        {childCount > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)] px-3 py-2 text-xs text-[var(--ui-warning-text)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t('deleteSceneModal.childWarning', {count: childCount})}</span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)]"
          >
            {t('deleteSceneModal.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg border border-[var(--ui-danger-border)] bg-[var(--ui-danger)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:opacity-90"
          >
            {t('deleteSceneModal.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
