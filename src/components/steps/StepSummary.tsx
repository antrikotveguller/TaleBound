import {useMemo} from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  Layers,
  Sparkles,
} from 'lucide-react';
import {useI18n} from '../../i18n/I18nContext';
import {AssetMeta, TaleboundProject, WizardStep} from '../../types/project';
import {createDefaultAppIdentity, validateAppIdentity} from '../../utils/appIdentity';
import {formatBytesTr, formatTimestampTr} from '../../utils/formatters';
import {getAllGameLanguages} from '../../utils/gameLanguages';
import {DEFAULT_DIALOGUE_BORDER_STYLE} from '../../utils/dialogueBoxStyle';
import {
  DEFAULT_MENU_BUTTON_ALIGN,
  DEFAULT_MENU_BUTTON_BORDER_STYLE,
} from '../../utils/menuButtonStyle';
import {clampDevIntroDurationSec} from '../../utils/introSequence';
import {analyzeProjectForExport} from '../../utils/projectValidation';

interface StepSummaryProps {
  project: TaleboundProject;
  assetMetas: AssetMeta[];
  backgroundUrl?: string;
  onGoToStep: (step: WizardStep) => void;
  onJumpToStep?: (step: WizardStep, sceneId?: string) => void;
  onOpenAppIdentity?: () => void;
  onExportJson: () => void;
}

export function StepSummary({
  project,
  assetMetas,
  backgroundUrl,
  onGoToStep,
  onJumpToStep,
  onOpenAppIdentity,
  onExportJson,
}: StepSummaryProps) {
  const {lang, t} = useI18n();
  const {theme, mainMenu} = project;
  const jumpTo = onJumpToStep ?? ((step: WizardStep) => onGoToStep(step));
  const validationReport = useMemo(
    () =>
      analyzeProjectForExport(
        project,
        assetMetas.map((m) => m.assetId),
      ),
    [project, assetMetas],
  );
  const appIdentity = useMemo(
    () => project.appIdentity ?? createDefaultAppIdentity(project),
    [project],
  );
  const identityReport = useMemo(
    () => validateAppIdentity(appIdentity, assetMetas),
    [appIdentity, assetMetas],
  );

  const bgMeta = assetMetas.find((m) => m.assetId === mainMenu.backgroundAssetId);
  const introMeta = assetMetas.find((m) => m.assetId === mainMenu.introAssetId);
  const introDurationSec = clampDevIntroDurationSec(mainMenu.introDurationSec);
  const musicMeta = assetMetas.find((m) => m.assetId === mainMenu.musicAssetId);
  const totalPoolBytes = assetMetas.reduce((acc, item) => acc + item.size, 0);
  const totalCharacters = project.scenes.reduce((acc, s) => acc + s.characters.length, 0);
  const allGameLangs = getAllGameLanguages(project.gameLanguage, project.additionalLanguages);
  const menuScreensStatusKey =
    mainMenu.showSettingsButton && mainMenu.showCreditsButton
      ? 'summary.menuScreensBoth'
      : mainMenu.showSettingsButton
        ? 'summary.menuScreensSettingsOnly'
        : mainMenu.showCreditsButton
          ? 'summary.menuScreensCreditsOnly'
          : 'summary.menuScreensNone';

  return (
    <section aria-labelledby="step-4-heading" className="space-y-6">
      <div>
        <h1
          id="step-4-heading"
          className="font-display text-xl font-bold text-[var(--ui-text)] sm:text-2xl"
        >
          {t('summary.heading')}
        </h1>
        <p className="mt-1 text-sm text-[var(--ui-text-muted)]">{t('summary.subheading')}</p>
      </div>

      {/* Theme Summary Block */}
      <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-semibold text-[var(--ui-text)]">
            {t('summary.themeCardTitle')}
          </h2>
          <button
            type="button"
            onClick={() => onGoToStep(1)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{t('summary.edit')}</span>
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.selectedGenre')}</dt>
            <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
              {t(`genres.${theme.genreId}.name`)}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.font')}</dt>
            <dd className="mt-0.5 font-medium text-[var(--ui-text)]">{theme.fontFamily}</dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.dialogueBorder')}</dt>
            <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
              {t(
                `dialogueBorders.${theme.dialogueBorderStyle ?? DEFAULT_DIALOGUE_BORDER_STYLE}.name`,
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.boxOpacity')}</dt>
            <dd className="font-studio-mono mt-0.5 font-medium text-[var(--ui-text)] tabular-nums">
              {Math.round(theme.dialogueOpacity * 100)}%
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.typewriterSound')}</dt>
            <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
              {t(`typewriter.sounds.${theme.typewriterSound}.name`)}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.typewriterSpeed')}</dt>
            <dd className="font-studio-mono mt-0.5 font-medium text-[var(--ui-text)] tabular-nums">
              {t('typewriter.msPerChar', {ms: theme.typewriterSpeedMs})}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--ui-border)] pt-3 text-xs">
          {[
            {label: t('summary.swatchBg'), color: theme.dialogueBgColor},
            {label: t('summary.swatchBorder'), color: theme.borderColor},
            {label: t('summary.swatchText'), color: theme.textColor},
            {label: t('summary.swatchAccent'), color: theme.accentColor},
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <span
                className="h-4 w-4 rounded border border-[var(--ui-swatch-border)]"
                style={{backgroundColor: item.color}}
              />
              <span className="text-[var(--ui-text-muted)]">{item.label}</span>
              <span className="font-studio-mono text-[11px] text-[var(--ui-text)]">
                {item.color.toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Menu Summary Block */}
      <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-semibold text-[var(--ui-text)]">
            {t('summary.menuCardTitle')}
          </h2>
          <button
            type="button"
            onClick={() => onGoToStep(2)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{t('summary.edit')}</span>
          </button>
        </div>

        <dl className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-[var(--ui-text-muted)]">{t('summary.gameTitle')}</dt>
              <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
                {mainMenu.gameTitle.trim() || t('summary.notSpecified')}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ui-text-muted)]">{t('summary.startButton')}</dt>
              <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
                {mainMenu.startButtonText.trim() || t('preview.defaultStartBtn')}
              </dd>
            </div>
          </div>

          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.subtitle')}</dt>
            <dd className="mt-0.5 text-[var(--ui-text)]">
              {mainMenu.gameSubtitle.trim() || t('summary.notSpecified')}
            </dd>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-[var(--ui-border)] pt-3 sm:grid-cols-2">
            <div className="flex items-center gap-3">
              {backgroundUrl ? (
                <img
                  src={backgroundUrl}
                  alt={t('summary.bgImage')}
                  referrerPolicy="no-referrer"
                  className="h-10 w-16 shrink-0 rounded border border-[var(--ui-border)] object-cover"
                />
              ) : null}
              <div className="min-w-0">
                <dt className="text-[var(--ui-text-muted)]">{t('summary.bgImage')}</dt>
                <dd className="mt-0.5 truncate text-[var(--ui-text)]">
                  {bgMeta ? bgMeta.fileName : t('summary.bgDefault')}
                </dd>
              </div>
            </div>

            <div className="min-w-0">
              <dt className="text-[var(--ui-text-muted)]">{t('summary.menuMusic')}</dt>
              <dd className="mt-0.5 truncate text-[var(--ui-text)]">
                {musicMeta
                  ? `${musicMeta.fileName} (${formatBytesTr(musicMeta.size, lang)})`
                  : t('summary.notAdded')}
              </dd>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-[var(--ui-border)] pt-3 sm:grid-cols-2">
            <div>
              <dt className="text-[var(--ui-text-muted)]">{t('summary.menuScreensLabel')}</dt>
              <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
                {t(menuScreensStatusKey)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ui-text-muted)]">{t('summary.menuButtonsAlignLabel')}</dt>
              <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
                {t(`stepMenu.buttonAligns.${mainMenu.buttonAlign ?? DEFAULT_MENU_BUTTON_ALIGN}`)}
                {' · '}
                {t(
                  `stepMenu.buttonBorderStyles.${mainMenu.buttonBorderStyle ?? DEFAULT_MENU_BUTTON_BORDER_STYLE}.name`,
                )}
              </dd>
            </div>
          </div>

          <div className="border-t border-[var(--ui-border)] pt-3">
            <dt className="text-[var(--ui-text-muted)]">{t('summary.devIntroLabel')}</dt>
            <dd className="mt-0.5 font-medium text-[var(--ui-text)] tabular-nums">
              {introMeta
                ? t('summary.devIntroValue', {
                    fileName: introMeta.fileName,
                    sec: introDurationSec,
                  })
                : t('summary.notAdded')}
            </dd>
          </div>
        </dl>
      </div>

      {/* Scenes & Character Motion Summary Block */}
      <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-semibold text-[var(--ui-text)]">
            {t('summary.scenesCardTitle')}
          </h2>
          <button
            type="button"
            onClick={() => onGoToStep(3)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{t('summary.edit')}</span>
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.totalScenes')}</dt>
            <dd className="mt-0.5 font-medium text-[var(--ui-text)] tabular-nums">
              {t('summary.sceneUnit', {count: project.scenes.length})}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.totalChars')}</dt>
            <dd className="mt-0.5 font-medium text-[var(--ui-text)] tabular-nums">
              {t('summary.charUnit', {count: totalCharacters})}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.gameResolution')}</dt>
            <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
              {t(`resolution.presets.${project.resolution}`)}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('summary.imageOptimization')}</dt>
            <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
              {project.mediaSettings.safeOptimizeLargeImages
                ? t('summary.optLargeOnly')
                : t('summary.optOriginal')}
            </dd>
          </div>
        </dl>
        <div className="mt-3 border-t border-[var(--ui-border)] pt-3 text-xs">
          <dt className="text-[var(--ui-text-muted)]">{t('summary.gameLanguagesLabel')}</dt>
          <dd className="mt-0.5 font-medium text-[var(--ui-text)]">
            {t('summary.gameLanguagesCount', {
              count: allGameLangs.length,
              names: allGameLangs.map((l) => l.name).join(', '),
            })}
          </dd>
        </div>
      </div>

      {/* App Identity & PWA Readiness Summary Card */}
      <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--ui-accent-fg)]" />
            <h2 className="font-display text-sm font-semibold text-[var(--ui-text)]">
              {t('appIdentity.cardTitle')}
            </h2>
          </div>
          {onOpenAppIdentity && (
            <button
              type="button"
              onClick={onOpenAppIdentity}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>{t('summary.edit')}</span>
            </button>
          )}
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('appIdentity.appNameLabel')}</dt>
            <dd className="mt-0.5 truncate font-medium text-[var(--ui-text)]">
              {appIdentity.appName.trim() || t('summary.notSpecified')}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('appIdentity.shortNameLabel')}</dt>
            <dd className="mt-0.5 truncate font-medium text-[var(--ui-text)]">
              {appIdentity.shortName.trim() || t('summary.notSpecified')}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('appIdentity.readinessLabel')}</dt>
            <dd className="font-studio-mono mt-0.5 font-semibold text-[var(--ui-accent-fg)] tabular-nums">
              {identityReport.readinessScore}%
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ui-text-muted)]">{t('appIdentity.tabIcons')}</dt>
            <dd className="font-studio-mono mt-0.5 font-medium text-[var(--ui-text)] tabular-nums">
              {t('appIdentity.iconsCountLabel', {
                count: identityReport.configuredIconCount,
                total: identityReport.totalIconSlots,
              })}
            </dd>
          </div>
        </dl>
      </div>

      {/* IndexedDB & Asset Pool Status */}
      <div className="rounded-xl border border-[var(--ui-success-border)] bg-[var(--ui-success-soft)] p-4">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ui-success)]" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[var(--ui-success-text)]">
                {t('summary.indexedDbTitle')}
              </h2>
              <span className="text-[11px] text-[var(--ui-success-text)] tabular-nums">
                {t('summary.lastSaved', {time: formatTimestampTr(project.updatedAt, lang)})}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ui-text)]">
              {t('summary.indexedDbDesc', {
                count: assetMetas.length,
                size: formatBytesTr(totalPoolBytes, lang),
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Pre-Export Readiness & Integrity Check */}
      <div
        className={`rounded-xl border p-4 ${
          validationReport.hasIssues
            ? 'border-[var(--ui-warning-border)] bg-[var(--ui-warning-soft)]'
            : 'border-[var(--ui-success-border)] bg-[var(--ui-surface-2)]'
        }`}
      >
        <div className="flex items-start gap-3">
          {validationReport.hasIssues ? (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ui-warning-text)]" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ui-success)]" />
          )}
          <div className="min-w-0 flex-1 space-y-2.5 text-xs">
            <div>
              <h2
                className={`font-semibold ${
                  validationReport.hasIssues
                    ? 'text-[var(--ui-warning-text)]'
                    : 'text-[var(--ui-success-text)]'
                }`}
              >
                {validationReport.hasIssues
                  ? t('summary.validationCardWarnTitle', {count: validationReport.totalWarnings})
                  : t('summary.validationCardCleanTitle')}
              </h2>
              <p className="mt-1 leading-relaxed text-[var(--ui-text)]">
                {validationReport.hasIssues
                  ? t('summary.validationCardWarnDesc')
                  : t('summary.validationCardCleanDesc')}
              </p>
            </div>

            {validationReport.hasIssues && (
              <ul className="space-y-1.5">
                {validationReport.missingAssets.length > 0 && (
                  <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
                    <span className="text-[var(--ui-text)]">
                      {t('summary.validationMissingAssetsItem', {
                        count: validationReport.missingAssets.length,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const first = validationReport.missingAssets[0];
                        if (first?.sceneId) {
                          jumpTo(3, first.sceneId);
                        } else {
                          jumpTo(2);
                        }
                      }}
                      className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
                    >
                      <span>
                        {validationReport.missingAssets[0]?.sceneId
                          ? t('summary.fixInSceneBtn')
                          : t('summary.fixInMenuBtn')}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </li>
                )}

                {validationReport.unlinkedChoices.length > 0 && (
                  <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
                    <span className="text-[var(--ui-text)]">
                      {t('summary.validationUnlinkedChoicesItem', {
                        count: validationReport.unlinkedChoices.length,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => jumpTo(3, validationReport.unlinkedChoices[0]?.sceneId)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
                    >
                      <span>{t('summary.fixInSceneBtn')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </li>
                )}

                {validationReport.deadNextScenes.length > 0 && (
                  <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
                    <span className="text-[var(--ui-text)]">
                      {t('summary.validationDeadNextItem', {
                        count: validationReport.deadNextScenes.length,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => jumpTo(3, validationReport.deadNextScenes[0]?.sceneId)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
                    >
                      <span>{t('summary.fixInSceneBtn')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </li>
                )}

                {validationReport.emptyDialogues.length > 0 && (
                  <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
                    <span className="text-[var(--ui-text)]">
                      {t('summary.validationEmptyDialoguesItem', {
                        count: validationReport.emptyDialogues.length,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => jumpTo(3, validationReport.emptyDialogues[0]?.sceneId)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
                    >
                      <span>{t('summary.fixInSceneBtn')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </li>
                )}

                {validationReport.emptyCustomAudio.length > 0 && (
                  <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2">
                    <span className="text-[var(--ui-text)]">
                      {t('summary.validationEmptyAudioItem', {
                        count: validationReport.emptyCustomAudio.length,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => jumpTo(3, validationReport.emptyCustomAudio[0]?.sceneId)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
                    >
                      <span>{t('summary.fixInSceneBtn')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Next Step Ready Card */}
      <div className="rounded-xl border border-[var(--ui-accent-border)] bg-[var(--ui-surface-2)] p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Layers className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ui-accent-fg)]" />
          <div className="flex-1">
            <h2 className="font-display text-sm font-semibold text-[var(--ui-text)]">
              {t('summary.nextStepTitle')}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ui-text-muted)]">
              {t('summary.nextStepDesc')}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ui-success-text)]">
                <CheckCircle2 className="h-4 w-4" />
                <span>{t('summary.setupComplete')}</span>
              </span>

              <div className="ms-auto flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onExportJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                  <span>{t('summary.downloadBackup')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onGoToStep(5)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-text)] transition-colors hover:bg-[var(--ui-accent-hover)] whitespace-nowrap"
                >
                  <span>{t('summary.goToExport')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
