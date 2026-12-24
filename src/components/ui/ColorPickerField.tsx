import {useEffect, useState} from 'react';
import {useI18n} from '../../i18n/I18nContext';
import {normalizeHex, safeHex} from '../../utils/colorMath';
import {ColorPickerModal} from './ColorPickerModal';

export type ColorPickerFieldVariant = 'default' | 'compact' | 'swatch-only' | 'full-width';

export interface ColorPickerFieldProps {
  id?: string;
  label?: string;
  value: string;
  fallback?: string;
  colorCodeAria?: string;
  variant?: ColorPickerFieldVariant;
  onChange: (hex: string) => void;
}

export function ColorPickerField({
  id,
  label,
  value,
  fallback = '#181B20',
  colorCodeAria,
  variant = 'default',
  onChange,
}: ColorPickerFieldProps) {
  const {t} = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const safeValue = safeHex(value, fallback);
  const [draft, setDraft] = useState(safeValue);

  useEffect(() => {
    setDraft(safeValue);
  }, [safeValue]);

  const effectiveAria = colorCodeAria ?? label ?? t('colorPicker.title');
  const openAria = t('colorPicker.openAria', {label: label ?? effectiveAria});

  const handleInlineChange = (raw: string) => {
    const cleaned = raw.trim().toUpperCase().replace(/[^#0-9A-F]/g, '');
    const withHash = cleaned.startsWith('#') ? cleaned.slice(0, 7) : `#${cleaned.slice(0, 6)}`;
    setDraft(withHash);
    const normalized = normalizeHex(withHash);
    if (normalized && withHash.length === 7) {
      onChange(normalized);
    }
  };

  const handleInlineBlur = () => {
    const normalized = normalizeHex(draft);
    if (normalized) {
      setDraft(normalized);
      onChange(normalized);
    } else {
      setDraft(safeValue);
    }
  };

  if (variant === 'swatch-only') {
    return (
      <>
        <button
          id={id}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={openAria}
          title={`${effectiveAria} (${safeValue})`}
          style={{backgroundColor: safeValue}}
          className="h-6 w-7 shrink-0 cursor-pointer rounded border border-[var(--ui-swatch-border)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
        />
        <ColorPickerModal
          isOpen={isOpen}
          label={label ?? effectiveAria}
          initialColor={safeValue}
          fallbackColor={fallback}
          onApply={onChange}
          onClose={() => setIsOpen(false)}
        />
      </>
    );
  }

  if (variant === 'full-width') {
    return (
      <>
        <button
          id={id}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={openAria}
          className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-1.5 text-left transition-colors hover:border-[var(--ui-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
        >
          <span className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              style={{backgroundColor: safeValue}}
              className="h-6 w-8 shrink-0 rounded-md border border-[var(--ui-swatch-border)]"
            />
            <span className="font-studio-mono text-xs font-semibold text-[var(--ui-text)] tabular-nums">
              {safeValue}
            </span>
          </span>
          <span className="text-[11px] font-medium text-[var(--ui-accent-fg)]">
            {t('colorPicker.title')}
          </span>
        </button>
        <ColorPickerModal
          isOpen={isOpen}
          label={label ?? effectiveAria}
          initialColor={safeValue}
          fallbackColor={fallback}
          onApply={onChange}
          onClose={() => setIsOpen(false)}
        />
      </>
    );
  }

  const isCompact = variant === 'compact';

  return (
    <div className={isCompact ? 'flex flex-col gap-1' : 'flex flex-col gap-1.5'}>
      {label && (
        <label
          htmlFor={id}
          className={
            isCompact
              ? 'text-[11px] font-medium text-[var(--ui-text-muted)]'
              : 'text-xs font-medium text-[var(--ui-text)]'
          }
        >
          {label}
        </label>
      )}
      <div
        className={`flex items-center rounded-lg border border-[var(--ui-border)] transition-colors focus-within:border-[var(--ui-accent)] ${
          isCompact
            ? 'gap-1.5 bg-[var(--ui-surface)] px-2 py-1'
            : 'gap-2 bg-[var(--ui-surface-2)] px-2.5 py-1.5'
        }`}
      >
        <button
          id={id}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={openAria}
          title={openAria}
          style={{backgroundColor: safeValue}}
          className={`shrink-0 cursor-pointer rounded border border-[var(--ui-swatch-border)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] ${
            isCompact ? 'h-6 w-7' : 'h-7 w-9'
          }`}
        />
        <input
          type="text"
          value={draft}
          aria-label={effectiveAria}
          maxLength={7}
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(e) => handleInlineChange(e.target.value)}
          onBlur={handleInlineBlur}
          className="font-studio-mono w-full min-w-0 bg-transparent text-xs font-medium text-[var(--ui-text)] focus:outline-none"
        />
      </div>
      <ColorPickerModal
        isOpen={isOpen}
        label={label ?? effectiveAria}
        initialColor={safeValue}
        fallbackColor={fallback}
        onApply={onChange}
        onClose={() => setIsOpen(false)}
      />
    </div>
  );
}
