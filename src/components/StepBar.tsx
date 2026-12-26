import {memo} from 'react';
import {Check, FolderOpen} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';
import {WizardStep} from '../types/project';

interface StepBarProps {
  currentStep: WizardStep;
  onSelectStep: (step: WizardStep) => void;
  isMediaOpen?: boolean;
  mediaCount?: number;
  onToggleMedia?: () => void;
}

const STEP_META: Array<{step: WizardStep; titleKey: string; subKey: string}> = [
  {step: 1, titleKey: 'steps.items.s1Title', subKey: 'steps.items.s1Sub'},
  {step: 2, titleKey: 'steps.items.s2Title', subKey: 'steps.items.s2Sub'},
  {step: 3, titleKey: 'steps.items.s3Title', subKey: 'steps.items.s3Sub'},
  {step: 4, titleKey: 'steps.items.s4Title', subKey: 'steps.items.s4Sub'},
  {step: 5, titleKey: 'steps.items.s5Title', subKey: 'steps.items.s5Sub'},
];

export const StepBar = memo(function StepBar({
  currentStep,
  onSelectStep,
  isMediaOpen = false,
  mediaCount = 0,
  onToggleMedia,
}: StepBarProps) {
  const {t} = useI18n();

  return (
    <nav
      aria-label={t('steps.navAria')}
      className="border-b border-[var(--ui-border)] bg-[var(--ui-bg-subtle)]"
    >
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-3 px-3 py-3 sm:px-6 sm:py-3.5 lg:px-8 2xl:flex-row 2xl:items-center 2xl:justify-between 2xl:gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 2xl:shrink-0 2xl:justify-start">
          <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 text-xs font-medium text-[var(--ui-text-muted)] 2xl:flex-nowrap">
            <span className="font-semibold text-[var(--ui-accent-fg)]">{t('steps.stageLabel')}</span>
            <span aria-hidden="true" className="opacity-60">{'\u00A0/\u00A0'}</span>
            <span className="min-w-0 break-words">{t('steps.stageSubtitle')}</span>
          </div>

          {onToggleMedia && (
            <button
              type="button"
              onClick={onToggleMedia}
              aria-expanded={isMediaOpen}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 2xl:hidden ${
                isMediaOpen
                  ? 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                  : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
              <span>{t('mediaExplorer.topTabLabel')}</span>
              <span dir="ltr" className="font-studio-mono text-[11px] opacity-75 tabular-nums bidi-isolate">
                ({mediaCount})
              </span>
            </button>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-2 2xl:flex-1 2xl:flex-row 2xl:items-center 2xl:justify-end">
          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 2xl:flex 2xl:min-w-0 2xl:flex-1 2xl:items-center 2xl:gap-2">
            {STEP_META.map((item) => {
              const isActive = currentStep === item.step;
              const isCompleted = currentStep > item.step;

              return (
                <li key={item.step} className="min-w-0 2xl:flex-1 2xl:min-w-[152px]">
                  <button
                    type="button"
                    onClick={() => onSelectStep(item.step)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`tb-text-left flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)] ${
                      isActive
                        ? 'border-[var(--ui-accent-border)] bg-[var(--ui-surface)] text-[var(--ui-text)]'
                        : isCompleted
                          ? 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]'
                          : 'border-transparent bg-transparent text-[var(--ui-text-muted)] hover:border-[var(--ui-border)] hover:bg-[var(--ui-surface)] hover:text-[var(--ui-text)]'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                        isActive
                          ? 'bg-[var(--ui-accent)] text-[var(--ui-accent-text)]'
                          : isCompleted
                            ? 'bg-[var(--ui-success-soft)] text-[var(--ui-success-text)]'
                            : 'bg-[var(--ui-surface-2)] text-[var(--ui-text-muted)]'
                      }`}
                    >
                      {isCompleted ? <Check className="h-3.5 w-3.5" /> : item.step}
                    </span>
                    <div className="tb-text-left min-w-0 flex-1 text-left">
                      <div className="truncate text-xs font-semibold">{t(item.titleKey)}</div>
                      <div className="truncate text-[11px] text-[var(--ui-text-muted)]">
                        {t(item.subKey)}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>

          {onToggleMedia && (
            <button
              type="button"
              onClick={onToggleMedia}
              aria-expanded={isMediaOpen}
              className={`hidden 2xl:inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isMediaOpen
                  ? 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                  : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] hover:border-[var(--ui-border-strong)]'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
              <span>{t('mediaExplorer.topTabLabel')}</span>
              <span dir="ltr" className="font-studio-mono text-[11px] opacity-75 tabular-nums bidi-isolate">
                ({mediaCount})
              </span>
            </button>
          )}
        </div>
      </div>
    </nav>
  );
});
