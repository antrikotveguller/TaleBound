import {useEffect} from 'react';
import {AlertTriangle, X} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';

interface ConfirmResetModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmResetModal({isOpen, onConfirm, onCancel}: ConfirmResetModalProps) {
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
      aria-labelledby="reset-modal-title"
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
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-warning-soft)] text-[var(--ui-warning-text)]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="reset-modal-title"
                className="font-display text-base font-semibold text-[var(--ui-text)]"
              >
                {t('resetModal.title')}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ui-text-muted)]">
                {t('resetModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('resetModal.closeAria')}
            className="rounded-lg p-1.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-hover)] hover:text-[var(--ui-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--ui-text-muted)]">
          {t('resetModal.body')}
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-4 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-surface-hover)]"
          >
            {t('resetModal.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)]"
          >
            {t('resetModal.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
