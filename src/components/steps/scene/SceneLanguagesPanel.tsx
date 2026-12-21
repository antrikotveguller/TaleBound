import {useState} from 'react';
import {Languages, Plus, X} from 'lucide-react';
import {useI18n} from '../../../i18n/I18nContext';
import {
  CustomGameLanguage,
  LanguageCode,
  LanguageSwitcherLayout,
} from '../../../types/project';
import {
  WORLD_PRESET_GAME_LANGUAGES,
  getPrimaryLanguageOption,
  normalizeLangCode,
} from '../../../utils/gameLanguages';

interface SceneLanguagesPanelProps {
  gameLanguage: LanguageCode;
  additionalLanguages: CustomGameLanguage[];
  languageSwitcherLayout: LanguageSwitcherLayout;
  onSetLanguageSwitcherLayout: (layout: LanguageSwitcherLayout) => void;
  onAddAdditionalLanguage: (code: string, name: string) => boolean;
  onRemoveAdditionalLanguage: (code: string) => void;
}

export function SceneLanguagesPanel({
  gameLanguage,
  additionalLanguages,
  languageSwitcherLayout,
  onSetLanguageSwitcherLayout,
  onAddAdditionalLanguage,
  onRemoveAdditionalLanguage,
}: SceneLanguagesPanelProps) {
  const {t} = useI18n();
  const [showAddLangForm, setShowAddLangForm] = useState(false);
  const [selectedPresetCode, setSelectedPresetCode] = useState<string>('');
  const [customLangCode, setCustomLangCode] = useState('');
  const [customLangName, setCustomLangName] = useState('');
  const [addLangError, setAddLangError] = useState<string | null>(null);

  const primaryLangInfo = getPrimaryLanguageOption(gameLanguage);
  const isAlreadyAdded = (code: string) =>
    code === gameLanguage || additionalLanguages.some((added) => added.code === code);

  const availablePresets = WORLD_PRESET_GAME_LANGUAGES.filter((p) => !isAlreadyAdded(p.code));

  const handleOpenAddLang = () => {
    const defaultPreset = availablePresets[0];
    if (defaultPreset) {
      setSelectedPresetCode(defaultPreset.code);
      setCustomLangCode(defaultPreset.code);
      setCustomLangName(defaultPreset.name);
    } else {
      setSelectedPresetCode('');
      setCustomLangCode('');
      setCustomLangName('');
    }
    setAddLangError(null);
    setShowAddLangForm(true);
  };

  const handlePresetChange = (value: string) => {
    setSelectedPresetCode(value);
    setAddLangError(null);
    const found = availablePresets.find((p) => p.code === value);
    if (found) {
      setCustomLangCode(found.code);
      setCustomLangName(found.name);
    }
  };

  const handleConfirmAddLanguage = (e: React.FormEvent) => {
    e.preventDefault();
    const normCode = normalizeLangCode(customLangCode);
    if (!normCode || !customLangName.trim()) return;
    if (
      normCode === gameLanguage ||
      additionalLanguages.some((item) => item.code === normCode)
    ) {
      setAddLangError(t('stepScene.addLangDuplicateError'));
      return;
    }
    const ok = onAddAdditionalLanguage(normCode, customLangName);
    if (!ok) {
      setAddLangError(t('stepScene.addLangDuplicateError'));
      return;
    }
    setShowAddLangForm(false);
    setAddLangError(null);
  };

  return (
    <div className="min-w-0 space-y-3 border-t border-[var(--ui-border)] pt-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Languages className="h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-fg)]" />
            <h2 className="text-xs font-semibold tracking-wide text-[var(--ui-text)]">
              {t('stepScene.multiLangHeading')}
            </h2>
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
            {t('stepScene.multiLangHint')}
          </p>
        </div>

        {availablePresets.length > 0 && (
          <button
            type="button"
            onClick={handleOpenAddLang}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-fg)] transition-colors hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-text)] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t('stepScene.addLangButton')}</span>
          </button>
        )}
      </div>

      {/* Active languages list */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--ui-text)]">
          <span className="font-studio-mono text-[10px] uppercase text-[var(--ui-accent-fg)]">
            {primaryLangInfo.code}
          </span>
          <span>{t('stepScene.primaryLangBadge', {name: primaryLangInfo.name})}</span>
        </div>

        {additionalLanguages.map((extraLang) => (
          <div
            key={extraLang.code}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-accent-border)] bg-[var(--ui-surface-2)] py-1 ps-2.5 pe-1 text-xs font-medium text-[var(--ui-text)]"
          >
            <span
              dir="ltr"
              className="font-studio-mono text-[10px] uppercase text-[var(--ui-accent-fg)] bidi-isolate"
            >
              {extraLang.code}
            </span>
            <span>{extraLang.name}</span>
            <button
              type="button"
              onClick={() => onRemoveAdditionalLanguage(extraLang.code)}
              aria-label={t('stepScene.removeLangAria', {name: extraLang.name})}
              className="rounded p-0.5 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Inline Add Language Form (restricted to the 7 active languages) */}
      {showAddLangForm && availablePresets.length > 0 && (
        <form
          onSubmit={handleConfirmAddLanguage}
          className="space-y-3 rounded-lg border border-[var(--ui-accent-border)] bg-[var(--ui-surface-2)] p-3"
        >
          <div>
            <label
              htmlFor="add-lang-preset"
              className="block text-[11px] font-medium text-[var(--ui-text)]"
            >
              {t('stepScene.addLangPresetLabel')}
            </label>
            <select
              id="add-lang-preset"
              value={selectedPresetCode}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="mt-1 w-full min-w-0 max-w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
            >
              {availablePresets.map((preset) => (
                <option key={preset.code} value={preset.code}>
                  {preset.name} ({preset.code.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          {addLangError && (
            <p className="text-[11px] font-medium text-[var(--ui-danger-text)]">{addLangError}</p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddLangForm(false);
                setAddLangError(null);
              }}
              className="rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]"
            >
              {t('stepScene.addLangCancel')}
            </button>
            <button
              type="submit"
              className="rounded-md bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ui-accent-text)] hover:bg-[var(--ui-accent-hover)]"
            >
              {t('stepScene.addLangConfirm')}
            </button>
          </div>
        </form>
      )}

      {/* Language Switcher Layout Selector (visible when extra languages exist) */}
      {additionalLanguages.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2">
          <span className="text-xs font-medium text-[var(--ui-text)]">
            {t('stepScene.switcherLayoutLabel')}
          </span>
          <div
            role="group"
            aria-label={t('stepScene.switcherLayoutLabel')}
            className="inline-flex rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={languageSwitcherLayout === 'buttons'}
              onClick={() => onSetLanguageSwitcherLayout('buttons')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                languageSwitcherLayout === 'buttons'
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
              }`}
            >
              {t('stepScene.switcherLayoutButtons')}
            </button>
            <button
              type="button"
              aria-pressed={languageSwitcherLayout === 'dropdown'}
              onClick={() => onSetLanguageSwitcherLayout('dropdown')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                languageSwitcherLayout === 'dropdown'
                  ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                  : 'text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]'
              }`}
            >
              {t('stepScene.switcherLayoutDropdown')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
