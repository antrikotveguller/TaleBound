import {useEffect, useRef, useState} from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Award,
  Image as ImageIcon,
  LayoutGrid,
  Music,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  isDraggingKind,
  readDraggedAsset,
  useDragAsset,
} from '../../context/DragAssetContext';
import {useBufferedRange} from '../../hooks/useBufferedRange';
import {useI18n} from '../../i18n/I18nContext';
import {
  AssetMeta,
  CustomGameLanguage,
  GameResolutionId,
  LanguageCode,
  MainMenuSettings,
  MenuTranslation,
  ThemeSettings,
  VisualEffectConfig,
  VisualEffectScope,
  VisualEffectTarget,
} from '../../types/project';
import {formatBytesTr} from '../../utils/formatters';
import {getResolutionSpec} from '../../utils/resolution';
import {getGameFontStack} from '../../utils/dialogueBoxStyle';
import {
  clampMenuButtonBorderRadius,
  clampMenuButtonBorderWidth,
  DEFAULT_MENU_BUTTON_ALIGN,
  DEFAULT_MENU_BUTTON_BORDER_STYLE,
  getMenuButtonStyle,
  MENU_BUTTON_ALIGNS,
  MENU_BUTTON_BORDER_STYLES,
  resolveMenuButtonColors,
} from '../../utils/menuButtonStyle';
import {
  clampDevIntroDurationSec,
  MAX_DEV_INTRO_DURATION_SEC,
  MIN_DEV_INTRO_DURATION_SEC,
} from '../../utils/introSequence';
import {ColorPickerField} from '../ui/ColorPickerField';
import {DitherLabPanel, EffectCompareState} from '../DitherLabPanel';
import {GameLanguageSelector} from '../GameLanguageSelector';
import {MainMenuLayoutEditor} from './MainMenuLayoutEditor';
import {getLanguageDirection} from '../../utils/gameLanguages';

interface StepMainMenuEditorProps {
  theme: ThemeSettings;
  mainMenu: MainMenuSettings;
  gameLanguage: LanguageCode;
  additionalLanguages?: CustomGameLanguage[];
  resolution: GameResolutionId;
  assetMetas: AssetMeta[];
  assetUrls: Record<string, string>;
  backgroundUrl?: string;
  compareState: EffectCompareState;
  onChangeCompareState: (patch: Partial<EffectCompareState>) => void;
  onUpdateMainMenu: (patch: Partial<MainMenuSettings>) => void;
  onUpdateMainMenuTranslation?: (langCode: string, patch: Partial<MenuTranslation>) => void;
  onChangeGameLanguage: (lang: LanguageCode) => void;
  onUploadAsset: (file: File, kind: 'image' | 'audio') => Promise<AssetMeta | null>;
  onUploadAssetToPool: (
    file: File,
    kind: 'image' | 'audio',
    options?: {pixelArt?: boolean; folderPath?: string},
  ) => Promise<AssetMeta | null>;
  onTogglePixelArt: (assetId: string, pixelArt: boolean) => void;
  onApplyEffect: (
    target: VisualEffectTarget,
    effect: VisualEffectConfig,
    scope: VisualEffectScope,
  ) => void;
  onNotify?: (type: 'info' | 'success' | 'error', text: string) => void;
}

interface MenuColorFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function MenuColorField({id, label, value, onChange}: MenuColorFieldProps) {
  return (
    <ColorPickerField
      id={id}
      label={label}
      value={value}
      fallback="#000000"
      variant="compact"
      onChange={onChange}
    />
  );
}

export function StepMainMenuEditor({
  theme,
  mainMenu,
  gameLanguage,
  additionalLanguages = [],
  resolution,
  assetMetas,
  assetUrls,
  backgroundUrl,
  compareState,
  onChangeCompareState,
  onUpdateMainMenu,
  onUpdateMainMenuTranslation,
  onChangeGameLanguage,
  onUploadAsset,
  onUploadAssetToPool,
  onTogglePixelArt,
  onApplyEffect,
  onNotify,
}: StepMainMenuEditorProps) {
  const resSpec = getResolutionSpec(resolution);
  const {lang, t} = useI18n();
  const {draggingAsset, endAssetDrag} = useDragAsset();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const introInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [isBgDropOver, setIsBgDropOver] = useState(false);
  const [isIntroDropOver, setIsIntroDropOver] = useState(false);
  const [isMusicDropOver, setIsMusicDropOver] = useState(false);
  const [layoutEditorOpen, setLayoutEditorOpen] = useState(false);

  const activeBgMeta = assetMetas.find((m) => m.assetId === mainMenu.backgroundAssetId);
  const activeIntroMeta = assetMetas.find((m) => m.assetId === mainMenu.introAssetId);
  const introUrl = mainMenu.introAssetId ? assetUrls[mainMenu.introAssetId] : undefined;
  const activeIntroDurationSec = clampDevIntroDurationSec(mainMenu.introDurationSec);
  const activeMusicMeta = assetMetas.find((m) => m.assetId === mainMenu.musicAssetId);

  const poolImages = assetMetas.filter((m) => m.kind === 'image');
  const poolAudios = assetMetas.filter((m) => m.kind === 'audio');
  const activeButtonAlign = mainMenu.buttonAlign ?? DEFAULT_MENU_BUTTON_ALIGN;
  const activeButtonBorderStyle =
    mainMenu.buttonBorderStyle ?? DEFAULT_MENU_BUTTON_BORDER_STYLE;
  const activeBorderWidth = clampMenuButtonBorderWidth(mainMenu.buttonBorderWidth);
  const activeBorderRadius = clampMenuButtonBorderRadius(mainMenu.buttonBorderRadius);
  const resolvedColors = resolveMenuButtonColors(mainMenu, theme, true);

  const borderWidthRange = useBufferedRange({
    value: activeBorderWidth,
    onCommit: (nextVal) => onUpdateMainMenu({buttonBorderWidth: Math.round(nextVal)}),
  });
  const borderRadiusRange = useBufferedRange({
    value: activeBorderRadius,
    onCommit: (nextVal) => onUpdateMainMenu({buttonBorderRadius: Math.round(nextVal)}),
  });
  const introDurationRange = useBufferedRange({
    value: Math.min(30, activeIntroDurationSec),
    onCommit: (nextVal) =>
      onUpdateMainMenu({introDurationSec: clampDevIntroDurationSec(nextVal)}),
  });

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await onUploadAsset(file, 'image');
    }
    e.target.value = '';
  };

  const handleIntroSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const asset = await onUploadAssetToPool(file, 'image', {folderPath: 'misc'});
      if (asset) {
        onUpdateMainMenu({introAssetId: asset.assetId});
      }
    }
    e.target.value = '';
  };

  const handleAudioSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await onUploadAsset(file, 'audio');
    }
    e.target.value = '';
  };

  type PrimaryMenuTextKey =
    | 'gameTitle'
    | 'gameSubtitle'
    | 'startButtonText'
    | 'settingsButtonText'
    | 'creditsButtonText'
    | 'creditsTitle'
    | 'creditsAuthorLabel'
    | 'creditsAuthorText'
    | 'creditsMediaLabel'
    | 'creditsMediaText'
    | 'creditsThanksLabel'
    | 'creditsThanksText'
    | 'creditsExtraText';

  const activePrimaryFieldRef = useRef<{
    field: PrimaryMenuTextKey;
    el: HTMLInputElement | HTMLTextAreaElement;
  } | null>(null);
  const activeTrFieldRef = useRef<
    Record<string, {field: keyof MenuTranslation; el: HTMLInputElement | HTMLTextAreaElement}>
  >({});

  const primaryDir = getLanguageDirection(gameLanguage);

  return (
    <section aria-labelledby="step-2-heading" className="space-y-6">
      <div>
        <h1
          id="step-2-heading"
          className="font-display text-xl font-bold text-[var(--ui-text)] sm:text-2xl"
        >
          {t('stepMenu.heading')}
        </h1>
        <p className="mt-1 text-sm text-[var(--ui-text-muted)]">{t('stepMenu.subheading')}</p>
      </div>

      {/* Text Fields */}
      <div className="space-y-4">
        <div>
          <label
            htmlFor="menu-game-title"
            className="block text-xs font-medium text-[var(--ui-text)]"
          >
            {t('stepMenu.gameTitleLabel')}
          </label>
          <input
            id="menu-game-title"
            type="text"
            dir={primaryDir}
            value={mainMenu.gameTitle}
            onFocus={(e) => {
              activePrimaryFieldRef.current = {field: 'gameTitle', el: e.currentTarget};
            }}
            onChange={(e) => onUpdateMainMenu({gameTitle: e.target.value})}
            placeholder={t('stepMenu.gameTitlePlaceholder')}
            className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3.5 py-2.5 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="menu-game-subtitle"
            className="block text-xs font-medium text-[var(--ui-text)]"
          >
            {t('stepMenu.gameSubtitleLabel')}
          </label>
          <input
            id="menu-game-subtitle"
            type="text"
            dir={primaryDir}
            value={mainMenu.gameSubtitle}
            onFocus={(e) => {
              activePrimaryFieldRef.current = {field: 'gameSubtitle', el: e.currentTarget};
            }}
            onChange={(e) => onUpdateMainMenu({gameSubtitle: e.target.value})}
            placeholder={t('stepMenu.gameSubtitlePlaceholder')}
            className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3.5 py-2.5 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="menu-start-btn"
            className="block text-xs font-medium text-[var(--ui-text)]"
          >
            {t('stepMenu.startBtnLabel')}
          </label>
          <input
            id="menu-start-btn"
            type="text"
            dir={primaryDir}
            value={mainMenu.startButtonText}
            onFocus={(e) => {
              activePrimaryFieldRef.current = {field: 'startButtonText', el: e.currentTarget};
            }}
            onChange={(e) => onUpdateMainMenu({startButtonText: e.target.value})}
            placeholder={t('stepMenu.startBtnPlaceholder')}
            className="mt-1.5 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3.5 py-2.5 text-sm text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
          />
        </div>


        {/* Main Menu Button Alignment, Border & Colors */}
        <div className="space-y-4 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3.5">
          <div>
            <h2 className="text-xs font-semibold text-[var(--ui-text)]">
              {t('stepMenu.buttonDesignHeading')}
            </h2>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
              {t('stepMenu.buttonDesignHint')}
            </p>
          </div>

          {/* Horizontal Button Group Alignment (Left / Center / Right) */}
          <div>
            <span className="block text-[11px] font-medium text-[var(--ui-text)]">
              {t('stepMenu.buttonAlignLabel')}
            </span>
            <div
              role="group"
              aria-label={t('stepMenu.buttonAlignLabel')}
              className="mt-1.5 grid grid-cols-3 gap-2"
            >
              {MENU_BUTTON_ALIGNS.map((alignId) => {
                const isSelected = activeButtonAlign === alignId;
                const Icon =
                  alignId === 'left'
                    ? AlignLeft
                    : alignId === 'right'
                      ? AlignRight
                      : AlignCenter;
                return (
                  <button
                    key={alignId}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onUpdateMainMenu({buttonAlign: alignId})}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                        : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{t(`stepMenu.buttonAligns.${alignId}`)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Button Border Style Selector */}
          <div>
            <span className="block text-[11px] font-medium text-[var(--ui-text)]">
              {t('stepMenu.buttonBorderStyleLabel')}
            </span>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MENU_BUTTON_BORDER_STYLES.map((styleId) => {
                const isSelected = activeButtonBorderStyle === styleId;
                const previewRadius =
                  styleId === 'rounded'
                    ? Math.max(8, activeBorderRadius || 12)
                    : styleId === 'pixel-stepped' || styleId === 'sharp-line'
                      ? 0
                      : activeBorderRadius;
                const miniStyle = getMenuButtonStyle({
                  mainMenu: {
                    ...mainMenu,
                    buttonBorderStyle: styleId,
                    buttonBorderWidth: activeBorderWidth,
                    buttonBorderRadius: previewRadius,
                  },
                  theme,
                  unit: 0.75,
                  isPrimary: true,
                });
                return (
                  <button
                    key={styleId}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      const nextRadius =
                        styleId === 'rounded'
                          ? activeBorderRadius > 0
                            ? activeBorderRadius
                            : 12
                          : styleId === 'pixel-stepped' || styleId === 'sharp-line'
                            ? 0
                            : activeBorderRadius;
                      onUpdateMainMenu({
                        buttonBorderStyle: styleId,
                        buttonBorderRadius: nextRadius,
                      });
                    }}
                    className={`tb-text-left flex h-full min-w-0 items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                      isSelected
                        ? 'border-[var(--ui-accent)] bg-[var(--ui-surface)]'
                        : 'border-[var(--ui-border)] bg-[var(--ui-surface)]/70 hover:border-[var(--ui-border-strong)] hover:bg-[var(--ui-surface)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="tb-menu-btn flex h-7 w-12 shrink-0 items-center justify-center text-[10px] font-bold"
                      style={{
                        ...miniStyle,
                        fontFamily: getGameFontStack(theme.fontFamily),
                      }}
                    >
                      Play
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[var(--ui-text)]">
                        {t(`stepMenu.buttonBorderStyles.${styleId}.name`)}
                      </span>
                      <span className="block truncate text-[11px] text-[var(--ui-text-muted)]">
                        {t(`stepMenu.buttonBorderStyles.${styleId}.desc`)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Border Thickness & Corner Rounding Sliders */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className={activeButtonBorderStyle === 'borderless' ? 'opacity-45' : ''}>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="menu-btn-border-width"
                  className="text-[11px] font-medium text-[var(--ui-text)]"
                >
                  {t('stepMenu.buttonBorderWidthLabel')}
                </label>
                <span className="font-studio-mono text-[11px] font-medium text-[var(--ui-accent-fg)] tabular-nums">
                  {t('stepMenu.pxUnit', {px: Math.round(borderWidthRange.displayValue)})}
                </span>
              </div>
              <input
                id="menu-btn-border-width"
                type="range"
                min={1}
                max={6}
                step={1}
                disabled={activeButtonBorderStyle === 'borderless'}
                {...borderWidthRange.inputProps}
                className="touch-none mt-1.5 h-2 w-full cursor-pointer accent-[var(--ui-accent)] disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="menu-btn-border-radius"
                  className="text-[11px] font-medium text-[var(--ui-text)]"
                >
                  {t('stepMenu.buttonBorderRadiusLabel')}
                </label>
                <span className="font-studio-mono text-[11px] font-medium text-[var(--ui-accent-fg)] tabular-nums">
                  {t('stepMenu.pxUnit', {px: Math.round(borderRadiusRange.displayValue)})}
                </span>
              </div>
              <input
                id="menu-btn-border-radius"
                type="range"
                min={0}
                max={24}
                step={1}
                {...borderRadiusRange.inputProps}
                className="touch-none mt-1.5 h-2 w-full cursor-pointer accent-[var(--ui-accent)]"
              />
            </div>
          </div>

          {/* Normal & Hover Colors */}
          <div className="space-y-3 border-t border-[var(--ui-border)] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--ui-text)]">
                {t('stepMenu.buttonColorsHeading')}
              </span>
              {resolvedColors.hasCustomColors && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateMainMenu({
                      buttonBgColor: '',
                      buttonTextColor: '',
                      buttonBorderColor: '',
                      buttonHoverBgColor: '',
                      buttonHoverTextColor: '',
                      buttonHoverBorderColor: '',
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-accent-fg)] hover:underline whitespace-nowrap"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{t('stepMenu.buttonResetColors')}</span>
                </button>
              )}
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-medium text-[var(--ui-text-muted)]">
                {t('stepMenu.buttonColorsNormalGroup')}
              </span>
              <div className="grid grid-cols-3 gap-2">
                <MenuColorField
                  id="menu-btn-bg"
                  label={t('stepMenu.buttonColorBg')}
                  value={resolvedColors.bgHex}
                  onChange={(val) => onUpdateMainMenu({buttonBgColor: val})}
                />
                <MenuColorField
                  id="menu-btn-fg"
                  label={t('stepMenu.buttonColorText')}
                  value={resolvedColors.textHex}
                  onChange={(val) => onUpdateMainMenu({buttonTextColor: val})}
                />
                <MenuColorField
                  id="menu-btn-border"
                  label={t('stepMenu.buttonColorBorder')}
                  value={resolvedColors.borderHex}
                  onChange={(val) => onUpdateMainMenu({buttonBorderColor: val})}
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-medium text-[var(--ui-text-muted)]">
                {t('stepMenu.buttonColorsHoverGroup')}
              </span>
              <div className="grid grid-cols-3 gap-2">
                <MenuColorField
                  id="menu-btn-hover-bg"
                  label={t('stepMenu.buttonColorBg')}
                  value={resolvedColors.hoverBgHex}
                  onChange={(val) => onUpdateMainMenu({buttonHoverBgColor: val})}
                />
                <MenuColorField
                  id="menu-btn-hover-fg"
                  label={t('stepMenu.buttonColorText')}
                  value={resolvedColors.hoverTextHex}
                  onChange={(val) => onUpdateMainMenu({buttonHoverTextColor: val})}
                />
                <MenuColorField
                  id="menu-btn-hover-border"
                  label={t('stepMenu.buttonColorBorder')}
                  value={resolvedColors.hoverBorderHex}
                  onChange={(val) => onUpdateMainMenu({buttonHoverBorderColor: val})}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Target Game Language */}
        <GameLanguageSelector
          idPrefix="step2"
          label={t('stepMenu.gameLangLabel')}
          hint={t('stepMenu.gameLangHint')}
          gameLanguage={gameLanguage}
          onChangeGameLanguage={onChangeGameLanguage}
          t={t}
        />

      </div>

      {/* Main Menu Sub-Screens (Settings & Credits) */}
      <div className="space-y-4 border-t border-[var(--ui-border)] pt-5">
        <div>
          <h2 className="text-xs font-semibold text-[var(--ui-text)]">
            {t('stepMenu.subScreensHeading')}
          </h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ui-text-muted)]">
            {t('stepMenu.subScreensHint')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Settings Button Card */}
          <div className="space-y-2.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={mainMenu.showSettingsButton}
                onChange={(e) => onUpdateMainMenu({showSettingsButton: e.target.checked})}
                className="h-3.5 w-3.5 rounded accent-[var(--ui-accent)]"
              />
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
              <span>{t('stepMenu.showSettingsToggle')}</span>
            </label>
            {mainMenu.showSettingsButton && (
              <div>
                <label
                  htmlFor="menu-settings-btn"
                  className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                >
                  {t('stepMenu.settingsBtnLabel')}
                </label>
                <input
                  id="menu-settings-btn"
                  type="text"
                  dir={primaryDir}
                  value={mainMenu.settingsButtonText}
                  onFocus={(e) => {
                    activePrimaryFieldRef.current = {field: 'settingsButtonText', el: e.currentTarget};
                  }}
                  onChange={(e) => onUpdateMainMenu({settingsButtonText: e.target.value})}
                  placeholder={t('stepMenu.settingsBtnPlaceholder')}
                  className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Credits Button Card */}
          <div className="space-y-2.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={mainMenu.showCreditsButton}
                onChange={(e) => onUpdateMainMenu({showCreditsButton: e.target.checked})}
                className="h-3.5 w-3.5 rounded accent-[var(--ui-accent)]"
              />
              <Award className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
              <span>{t('stepMenu.showCreditsToggle')}</span>
            </label>
            {mainMenu.showCreditsButton && (
              <div>
                <label
                  htmlFor="menu-credits-btn"
                  className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                >
                  {t('stepMenu.creditsBtnLabel')}
                </label>
                <input
                  id="menu-credits-btn"
                  type="text"
                  dir={primaryDir}
                  value={mainMenu.creditsButtonText}
                  onFocus={(e) => {
                    activePrimaryFieldRef.current = {field: 'creditsButtonText', el: e.currentTarget};
                  }}
                  onChange={(e) => onUpdateMainMenu({creditsButtonText: e.target.value})}
                  placeholder={t('stepMenu.creditsBtnPlaceholder')}
                  className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Coordinate Layout Editor & Extra VN Menu Options */}
        <div className="space-y-3 rounded-xl border border-[var(--ui-accent-border)]/70 bg-[var(--ui-surface-2)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ui-text)]">
                <LayoutGrid className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
                <span>{t('player.menuLayoutHeading')}</span>
              </h3>
              <p className="mt-0.5 text-[11px] text-[var(--ui-text-muted)]">
                {t('player.menuLayoutDesc')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLayoutEditorOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ui-accent)] px-3 py-1.5 text-xs font-bold text-[#070A14] hover:opacity-95"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>{t('player.menuLayoutOpenBtn')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-2 text-[11px] font-medium">
              <input
                type="checkbox"
                checked={mainMenu.menuLayout?.enabled ?? false}
                onChange={(e) => {
                  const current = mainMenu.menuLayout;
                  if (current) {
                    onUpdateMainMenu({menuLayout: {...current, enabled: e.target.checked}});
                  } else {
                    setLayoutEditorOpen(true);
                  }
                }}
                className="accent-[var(--ui-accent)]"
              />
              <span>{t('player.menuLayoutEnable')}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-2 text-[11px] font-medium">
              <input
                type="checkbox"
                checked={mainMenu.autoSaveEnabled !== false}
                onChange={(e) => onUpdateMainMenu({autoSaveEnabled: e.target.checked})}
                className="accent-[var(--ui-accent)]"
              />
              <span>{t('player.autoSaveHint')}</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={mainMenu.showContinueButton !== false}
                onChange={(e) => onUpdateMainMenu({showContinueButton: e.target.checked})}
                className="accent-[var(--ui-accent)]"
              />
              <span>{t('player.continueBtn')}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={Boolean(mainMenu.showNewGameButton)}
                onChange={(e) => onUpdateMainMenu({showNewGameButton: e.target.checked})}
                className="accent-[var(--ui-accent)]"
              />
              <span>{t('player.newGameBtn')}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={mainMenu.showLoadButton !== false}
                onChange={(e) => onUpdateMainMenu({showLoadButton: e.target.checked})}
                className="accent-[var(--ui-accent)]"
              />
              <span>{t('player.loadBtn')}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={Boolean(mainMenu.showGalleryButton)}
                onChange={(e) => onUpdateMainMenu({showGalleryButton: e.target.checked})}
                className="accent-[var(--ui-accent)]"
              />
              <span>{t('player.galleryBtn')}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={Boolean(mainMenu.showExitButton)}
                onChange={(e) => onUpdateMainMenu({showExitButton: e.target.checked})}
                className="accent-[var(--ui-accent)]"
              />
              <span>{t('player.exitBtn')}</span>
            </label>
          </div>

          {poolImages.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <label
                htmlFor="menu-logo-asset-select"
                className="text-[11px] font-medium text-[var(--ui-text-muted)]"
              >
                Logo:
              </label>
              <select
                id="menu-logo-asset-select"
                value={mainMenu.logoAssetId ?? ''}
                onChange={(e) => onUpdateMainMenu({logoAssetId: e.target.value || null})}
                className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2 py-1 text-[11px] text-[var(--ui-text)]"
              >
                <option value="">—</option>
                {poolImages.map((img) => (
                  <option key={img.assetId} value={img.assetId}>
                    {img.fileName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Credits Content Fields */}
        {mainMenu.showCreditsButton && (
          <div className="space-y-3 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3.5">
            <div>
              <label
                htmlFor="credits-screen-title"
                className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
              >
                {t('stepMenu.creditsTitleLabel')}
              </label>
              <input
                id="credits-screen-title"
                type="text"
                value={mainMenu.creditsTitle}
                onChange={(e) => onUpdateMainMenu({creditsTitle: e.target.value})}
                placeholder={t('stepMenu.creditsTitlePlaceholder')}
                className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label
                  htmlFor="credits-author-label"
                  className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                >
                  {t('stepMenu.creditsAuthorLabelField')}
                </label>
                <input
                  id="credits-author-label"
                  type="text"
                  value={mainMenu.creditsAuthorLabel}
                  onChange={(e) => onUpdateMainMenu({creditsAuthorLabel: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="credits-author-text"
                  className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                >
                  {t('stepMenu.creditsAuthorTextField')}
                </label>
                <input
                  id="credits-author-text"
                  type="text"
                  value={mainMenu.creditsAuthorText}
                  onChange={(e) => onUpdateMainMenu({creditsAuthorText: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-1">
                <label
                  htmlFor="credits-media-label"
                  className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                >
                  {t('stepMenu.creditsMediaLabelField')}
                </label>
                <input
                  id="credits-media-label"
                  type="text"
                  value={mainMenu.creditsMediaLabel}
                  onChange={(e) => onUpdateMainMenu({creditsMediaLabel: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="credits-media-text"
                  className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                >
                  {t('stepMenu.creditsMediaTextField')}
                </label>
                <input
                  id="credits-media-text"
                  type="text"
                  value={mainMenu.creditsMediaText}
                  onChange={(e) => onUpdateMainMenu({creditsMediaText: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-1">
                <label
                  htmlFor="credits-thanks-label"
                  className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                >
                  {t('stepMenu.creditsThanksLabelField')}
                </label>
                <input
                  id="credits-thanks-label"
                  type="text"
                  value={mainMenu.creditsThanksLabel}
                  onChange={(e) => onUpdateMainMenu({creditsThanksLabel: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="credits-thanks-text"
                  className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                >
                  {t('stepMenu.creditsThanksTextField')}
                </label>
                <input
                  id="credits-thanks-text"
                  type="text"
                  value={mainMenu.creditsThanksText}
                  onChange={(e) => onUpdateMainMenu({creditsThanksText: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="credits-extra-text"
                className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
              >
                {t('stepMenu.creditsExtraLabel')}
              </label>
              <textarea
                id="credits-extra-text"
                rows={2}
                value={mainMenu.creditsExtraText}
                onChange={(e) => onUpdateMainMenu({creditsExtraText: e.target.value})}
                placeholder={t('stepMenu.creditsExtraPlaceholder')}
                className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Per-Language Main Menu & Credits Translations (when additional languages exist) */}
      {additionalLanguages.length > 0 && onUpdateMainMenuTranslation && (
        <div className="space-y-3 border-t border-[var(--ui-border)] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[var(--ui-text)]">
              {t('stepMenu.menuTranslationsHeading', {count: additionalLanguages.length})}
            </h2>
            <span className="text-[11px] text-[var(--ui-text-muted)]">
              {t('stepMenu.menuTranslationFallbackHint')}
            </span>
          </div>

          <div className="space-y-3">
            {additionalLanguages.map((extraLang) => {
              const trEntry = mainMenu.translations?.[extraLang.code] ?? {};
              const trDir = getLanguageDirection(extraLang.code);
              const hasAnyTranslation = Boolean(
                trEntry.gameTitle?.trim() ||
                  trEntry.gameSubtitle?.trim() ||
                  trEntry.startButtonText?.trim() ||
                  trEntry.settingsButtonText?.trim() ||
                  trEntry.creditsButtonText?.trim() ||
                  trEntry.creditsTitle?.trim() ||
                  trEntry.creditsAuthorText?.trim() ||
                  trEntry.creditsMediaText?.trim() ||
                  trEntry.creditsThanksText?.trim() ||
                  trEntry.creditsExtraText?.trim(),
              );
              return (
                <div
                  key={extraLang.code}
                  className="space-y-3 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ui-text)]">
                      <span className="font-studio-mono text-[11px] uppercase text-[var(--ui-accent-fg)]">
                        {extraLang.code}
                      </span>
                      <span>{extraLang.name}</span>
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        hasAnyTranslation
                          ? 'text-[var(--ui-success-text)]'
                          : 'text-[var(--ui-text-muted)]'
                      }`}
                    >
                      {hasAnyTranslation
                        ? t('stepMenu.menuTranslationReadyStatus')
                        : t('stepMenu.menuTranslationFallbackStatus')}
                    </span>
                  </div>


                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`menu-tr-title-${extraLang.code}`}
                        className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                      >
                        {t('stepMenu.menuTranslationTitle', {name: extraLang.name})}
                      </label>
                      <input
                        id={`menu-tr-title-${extraLang.code}`}
                        type="text"
                        dir={trDir}
                        value={trEntry.gameTitle ?? ''}
                        onFocus={(e) => {
                          activeTrFieldRef.current[extraLang.code] = {
                            field: 'gameTitle',
                            el: e.currentTarget,
                          };
                        }}
                        onChange={(e) =>
                          onUpdateMainMenuTranslation(extraLang.code, {
                            gameTitle: e.target.value,
                          })
                        }
                        placeholder={mainMenu.gameTitle}
                        className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`menu-tr-subtitle-${extraLang.code}`}
                        className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                      >
                        {t('stepMenu.menuTranslationSubtitle', {name: extraLang.name})}
                      </label>
                      <input
                        id={`menu-tr-subtitle-${extraLang.code}`}
                        type="text"
                        dir={trDir}
                        value={trEntry.gameSubtitle ?? ''}
                        onFocus={(e) => {
                          activeTrFieldRef.current[extraLang.code] = {
                            field: 'gameSubtitle',
                            el: e.currentTarget,
                          };
                        }}
                        onChange={(e) =>
                          onUpdateMainMenuTranslation(extraLang.code, {
                            gameSubtitle: e.target.value,
                          })
                        }
                        placeholder={mainMenu.gameSubtitle}
                        className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`menu-tr-start-${extraLang.code}`}
                        className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                      >
                        {t('stepMenu.menuTranslationStartBtn', {name: extraLang.name})}
                      </label>
                      <input
                        id={`menu-tr-start-${extraLang.code}`}
                        type="text"
                        dir={trDir}
                        value={trEntry.startButtonText ?? ''}
                        onFocus={(e) => {
                          activeTrFieldRef.current[extraLang.code] = {
                            field: 'startButtonText',
                            el: e.currentTarget,
                          };
                        }}
                        onChange={(e) =>
                          onUpdateMainMenuTranslation(extraLang.code, {
                            startButtonText: e.target.value,
                          })
                        }
                        placeholder={mainMenu.startButtonText}
                        className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`menu-tr-continue-${extraLang.code}`}
                        className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                      >
                        {t('player.continueBtn')} ({extraLang.name})
                      </label>
                      <input
                        id={`menu-tr-continue-${extraLang.code}`}
                        type="text"
                        dir={trDir}
                        value={trEntry.continueButtonText ?? ''}
                        onFocus={(e) => {
                          activeTrFieldRef.current[extraLang.code] = {
                            field: 'continueButtonText',
                            el: e.currentTarget,
                          };
                        }}
                        onChange={(e) =>
                          onUpdateMainMenuTranslation(extraLang.code, {
                            continueButtonText: e.target.value,
                          })
                        }
                        placeholder={mainMenu.continueButtonText || t('player.continueBtn')}
                        className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`menu-tr-newgame-${extraLang.code}`}
                        className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                      >
                        {t('player.newGameBtn')} ({extraLang.name})
                      </label>
                      <input
                        id={`menu-tr-newgame-${extraLang.code}`}
                        type="text"
                        dir={trDir}
                        value={trEntry.newGameButtonText ?? ''}
                        onFocus={(e) => {
                          activeTrFieldRef.current[extraLang.code] = {
                            field: 'newGameButtonText',
                            el: e.currentTarget,
                          };
                        }}
                        onChange={(e) =>
                          onUpdateMainMenuTranslation(extraLang.code, {
                            newGameButtonText: e.target.value,
                          })
                        }
                        placeholder={mainMenu.newGameButtonText || t('player.newGameBtn')}
                        className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`menu-tr-load-${extraLang.code}`}
                        className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                      >
                        {t('player.loadBtn')} ({extraLang.name})
                      </label>
                      <input
                        id={`menu-tr-load-${extraLang.code}`}
                        type="text"
                        dir={trDir}
                        value={trEntry.loadButtonText ?? ''}
                        onFocus={(e) => {
                          activeTrFieldRef.current[extraLang.code] = {
                            field: 'loadButtonText',
                            el: e.currentTarget,
                          };
                        }}
                        onChange={(e) =>
                          onUpdateMainMenuTranslation(extraLang.code, {
                            loadButtonText: e.target.value,
                          })
                        }
                        placeholder={mainMenu.loadButtonText || t('player.loadBtn')}
                        className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`menu-tr-gallery-${extraLang.code}`}
                        className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                      >
                        {t('player.galleryBtn')} ({extraLang.name})
                      </label>
                      <input
                        id={`menu-tr-gallery-${extraLang.code}`}
                        type="text"
                        dir={trDir}
                        value={trEntry.galleryButtonText ?? ''}
                        onFocus={(e) => {
                          activeTrFieldRef.current[extraLang.code] = {
                            field: 'galleryButtonText',
                            el: e.currentTarget,
                          };
                        }}
                        onChange={(e) =>
                          onUpdateMainMenuTranslation(extraLang.code, {
                            galleryButtonText: e.target.value,
                          })
                        }
                        placeholder={mainMenu.galleryButtonText || t('player.galleryBtn')}
                        className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`menu-tr-exit-${extraLang.code}`}
                        className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                      >
                        {t('player.exitBtn')} ({extraLang.name})
                      </label>
                      <input
                        id={`menu-tr-exit-${extraLang.code}`}
                        type="text"
                        dir={trDir}
                        value={trEntry.exitButtonText ?? ''}
                        onFocus={(e) => {
                          activeTrFieldRef.current[extraLang.code] = {
                            field: 'exitButtonText',
                            el: e.currentTarget,
                          };
                        }}
                        onChange={(e) =>
                          onUpdateMainMenuTranslation(extraLang.code, {
                            exitButtonText: e.target.value,
                          })
                        }
                        placeholder={mainMenu.exitButtonText || t('player.exitBtn')}
                        className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                      />
                    </div>

                    {mainMenu.showSettingsButton && (
                      <div>
                        <label
                          htmlFor={`menu-tr-settings-${extraLang.code}`}
                          className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                        >
                          {t('stepMenu.menuTranslationSettingsBtn', {name: extraLang.name})}
                        </label>
                        <input
                          id={`menu-tr-settings-${extraLang.code}`}
                          type="text"
                          dir={trDir}
                          value={trEntry.settingsButtonText ?? ''}
                          onFocus={(e) => {
                            activeTrFieldRef.current[extraLang.code] = {
                              field: 'settingsButtonText',
                              el: e.currentTarget,
                            };
                          }}
                          onChange={(e) =>
                            onUpdateMainMenuTranslation(extraLang.code, {
                              settingsButtonText: e.target.value,
                            })
                          }
                          placeholder={mainMenu.settingsButtonText}
                          className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                        />
                      </div>
                    )}

                    {mainMenu.showCreditsButton && (
                      <>
                        <div>
                          <label
                            htmlFor={`menu-tr-credits-btn-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepMenu.menuTranslationCreditsBtn', {name: extraLang.name})}
                          </label>
                          <input
                            id={`menu-tr-credits-btn-${extraLang.code}`}
                            type="text"
                            dir={trDir}
                            value={trEntry.creditsButtonText ?? ''}
                            onFocus={(e) => {
                              activeTrFieldRef.current[extraLang.code] = {
                                field: 'creditsButtonText',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateMainMenuTranslation(extraLang.code, {
                                creditsButtonText: e.target.value,
                              })
                            }
                            placeholder={mainMenu.creditsButtonText}
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`menu-tr-credits-title-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepMenu.menuTranslationCreditsTitle', {name: extraLang.name})}
                          </label>
                          <input
                            id={`menu-tr-credits-title-${extraLang.code}`}
                            type="text"
                            dir={trDir}
                            value={trEntry.creditsTitle ?? ''}
                            onFocus={(e) => {
                              activeTrFieldRef.current[extraLang.code] = {
                                field: 'creditsTitle',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateMainMenuTranslation(extraLang.code, {
                                creditsTitle: e.target.value,
                              })
                            }
                            placeholder={mainMenu.creditsTitle}
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`menu-tr-author-lbl-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepMenu.menuTranslationAuthorLabel')}
                          </label>
                          <input
                            id={`menu-tr-author-lbl-${extraLang.code}`}
                            type="text"
                            dir={trDir}
                            value={trEntry.creditsAuthorLabel ?? ''}
                            onFocus={(e) => {
                              activeTrFieldRef.current[extraLang.code] = {
                                field: 'creditsAuthorLabel',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateMainMenuTranslation(extraLang.code, {
                                creditsAuthorLabel: e.target.value,
                              })
                            }
                            placeholder={mainMenu.creditsAuthorLabel}
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`menu-tr-author-txt-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepMenu.menuTranslationAuthorText')}
                          </label>
                          <input
                            id={`menu-tr-author-txt-${extraLang.code}`}
                            type="text"
                            dir={trDir}
                            value={trEntry.creditsAuthorText ?? ''}
                            onFocus={(e) => {
                              activeTrFieldRef.current[extraLang.code] = {
                                field: 'creditsAuthorText',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateMainMenuTranslation(extraLang.code, {
                                creditsAuthorText: e.target.value,
                              })
                            }
                            placeholder={mainMenu.creditsAuthorText}
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`menu-tr-media-lbl-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepMenu.menuTranslationMediaLabel')}
                          </label>
                          <input
                            id={`menu-tr-media-lbl-${extraLang.code}`}
                            type="text"
                            dir={trDir}
                            value={trEntry.creditsMediaLabel ?? ''}
                            onFocus={(e) => {
                              activeTrFieldRef.current[extraLang.code] = {
                                field: 'creditsMediaLabel',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateMainMenuTranslation(extraLang.code, {
                                creditsMediaLabel: e.target.value,
                              })
                            }
                            placeholder={mainMenu.creditsMediaLabel}
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`menu-tr-media-txt-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepMenu.menuTranslationMediaText')}
                          </label>
                          <input
                            id={`menu-tr-media-txt-${extraLang.code}`}
                            type="text"
                            dir={trDir}
                            value={trEntry.creditsMediaText ?? ''}
                            onFocus={(e) => {
                              activeTrFieldRef.current[extraLang.code] = {
                                field: 'creditsMediaText',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateMainMenuTranslation(extraLang.code, {
                                creditsMediaText: e.target.value,
                              })
                            }
                            placeholder={mainMenu.creditsMediaText}
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`menu-tr-thanks-lbl-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepMenu.menuTranslationThanksLabel')}
                          </label>
                          <input
                            id={`menu-tr-thanks-lbl-${extraLang.code}`}
                            type="text"
                            dir={trDir}
                            value={trEntry.creditsThanksLabel ?? ''}
                            onFocus={(e) => {
                              activeTrFieldRef.current[extraLang.code] = {
                                field: 'creditsThanksLabel',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateMainMenuTranslation(extraLang.code, {
                                creditsThanksLabel: e.target.value,
                              })
                            }
                            placeholder={mainMenu.creditsThanksLabel}
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`menu-tr-thanks-txt-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepMenu.menuTranslationThanksText')}
                          </label>
                          <input
                            id={`menu-tr-thanks-txt-${extraLang.code}`}
                            type="text"
                            dir={trDir}
                            value={trEntry.creditsThanksText ?? ''}
                            onFocus={(e) => {
                              activeTrFieldRef.current[extraLang.code] = {
                                field: 'creditsThanksText',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateMainMenuTranslation(extraLang.code, {
                                creditsThanksText: e.target.value,
                              })
                            }
                            placeholder={mainMenu.creditsThanksText}
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`menu-tr-extra-${extraLang.code}`}
                            className="block text-[11px] font-medium text-[var(--ui-text-muted)]"
                          >
                            {t('stepMenu.menuTranslationExtraText')}
                          </label>
                          <textarea
                            id={`menu-tr-extra-${extraLang.code}`}
                            rows={2}
                            dir={trDir}
                            value={trEntry.creditsExtraText ?? ''}
                            onFocus={(e) => {
                              activeTrFieldRef.current[extraLang.code] = {
                                field: 'creditsExtraText',
                                el: e.currentTarget,
                              };
                            }}
                            onChange={(e) =>
                              onUpdateMainMenuTranslation(extraLang.code, {
                                creditsExtraText: e.target.value,
                              })
                            }
                            placeholder={mainMenu.creditsExtraText}
                            className="mt-1 w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-text-subtle)] focus:border-[var(--ui-accent)] focus:outline-none"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Developer Photo / GIF Intro */}
      <div className="border-t border-[var(--ui-border)] pt-5">
        <div
          onDragOver={(e) => {
            if (isDraggingKind(e.dataTransfer, draggingAsset, 'image')) {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
              setIsIntroDropOver(true);
            }
          }}
          onDragLeave={() => setIsIntroDropOver(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setIsIntroDropOver(false);
            const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
            if (payload && payload.kind === 'image') {
              onUpdateMainMenu({introAssetId: payload.assetId});
              onNotify?.('success', t('dragDrop.assignedIntroNotice', {fileName: payload.fileName}));
              endAssetDrag();
              return;
            }
            const file = e.dataTransfer.files?.[0];
            if (file && (file.type.startsWith('image/') || /\.gif$/i.test(file.name))) {
              const asset = await onUploadAssetToPool(file, 'image', {folderPath: 'misc'});
              if (asset) {
                onUpdateMainMenu({introAssetId: asset.assetId});
              }
            }
          }}
          className={`space-y-3 rounded-lg border p-3.5 transition-colors ${
            isIntroDropOver || draggingAsset?.kind === 'image'
              ? 'border-dashed border-[var(--ui-accent)] bg-[var(--ui-accent-soft)]'
              : 'border-[var(--ui-border)] bg-[var(--ui-surface-2)]'
          }`}
        >
          {(isIntroDropOver || draggingAsset?.kind === 'image') && (
            <div className="text-[11px] font-semibold text-[var(--ui-accent-fg)]">
              {t('dragDrop.dropMenuIntro')}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--ui-text)]">
                {t('stepMenu.devIntroTitle')}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--ui-text-muted)]">
                {t('stepMenu.devIntroHint')}
              </p>
            </div>

            <input
              ref={introInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,.gif"
              onChange={handleIntroSelect}
              className="sr-only"
              aria-label={t('stepMenu.devIntroSelectAria')}
            />
            <button
              type="button"
              onClick={() => introInputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
              <span>{activeIntroMeta ? t('stepMenu.devIntroChange') : t('stepMenu.devIntroUpload')}</span>
            </button>
          </div>

          {activeIntroMeta && introUrl ? (
            <div className="space-y-3 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={introUrl}
                    alt={activeIntroMeta.fileName}
                    referrerPolicy="no-referrer"
                    style={{imageRendering: activeIntroMeta.pixelArt ? 'pixelated' : 'auto'}}
                    className="h-14 w-24 shrink-0 rounded border border-[var(--ui-border)] bg-[#080809] object-contain"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-[var(--ui-text)]">
                      {activeIntroMeta.fileName}
                    </div>
                    <div className="text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                      {formatBytesTr(activeIntroMeta.size, lang)}
                      {activeIntroMeta.width && activeIntroMeta.height
                        ? ` · ${activeIntroMeta.width}×${activeIntroMeta.height}px`
                        : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateMainMenu({introAssetId: null})}
                  aria-label={t('stepMenu.devIntroRemoveAria')}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t('stepMenu.devIntroRemoveBtn')}</span>
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-2 border-t border-[var(--ui-border)] pt-2 text-[11px] text-[var(--ui-text)]">
                <input
                  type="checkbox"
                  checked={Boolean(activeIntroMeta.pixelArt)}
                  onChange={(e) => onTogglePixelArt(activeIntroMeta.assetId, e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[var(--ui-accent)]"
                />
                <span>{t('stepMenu.pixelArtCheck')}</span>
              </label>

              {/* Developer Intro Duration Control (Slider + Free Numeric Input in Seconds) */}
              <div className="space-y-2 border-t border-[var(--ui-border)] pt-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="dev-intro-duration-num"
                    className="text-[11px] font-medium text-[var(--ui-text)]"
                  >
                    {t('stepMenu.devIntroDurationLabel')}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="dev-intro-duration-num"
                      type="number"
                      min={MIN_DEV_INTRO_DURATION_SEC}
                      max={MAX_DEV_INTRO_DURATION_SEC}
                      step={0.5}
                      value={activeIntroDurationSec}
                      onChange={(e) => {
                        const raw = parseFloat(e.target.value);
                        if (!Number.isNaN(raw)) {
                          onUpdateMainMenu({
                            introDurationSec: clampDevIntroDurationSec(raw),
                          });
                        }
                      }}
                      dir="ltr"
                      className="font-studio-mono w-18 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1 text-end text-xs font-semibold text-[var(--ui-text)] tabular-nums focus:border-[var(--ui-accent)] focus:outline-none bidi-isolate"
                    />
                    <span className="text-[11px] text-[var(--ui-text-muted)]">
                      {t('stepMenu.devIntroDurationSecUnit', {sec: ''}).trim()}
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label={t('stepMenu.devIntroDurationLabel')}
                  min={MIN_DEV_INTRO_DURATION_SEC}
                  max={30}
                  step={0.5}
                  {...introDurationRange.inputProps}
                  className="touch-none h-2 w-full cursor-pointer accent-[var(--ui-accent)]"
                />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => introInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-4 py-4 text-xs text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-text)]"
            >
              <ImageIcon className="h-4 w-4 text-[var(--ui-text-muted)]" />
              <span>{t('stepMenu.devIntroPlaceholder')}</span>
            </button>
          )}

          {poolImages.length > 0 && (
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="dev-intro-pool-select"
                className="text-[11px] text-[var(--ui-text-muted)] whitespace-nowrap"
              >
                {t('stepMenu.devIntroPoolLabel')}
              </label>
              <select
                id="dev-intro-pool-select"
                value={mainMenu.introAssetId ?? ''}
                onChange={(e) => onUpdateMainMenu({introAssetId: e.target.value || null})}
                className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs text-[var(--ui-text)] focus:border-[var(--ui-accent)] focus:outline-none sm:max-w-[260px]"
              >
                <option value="">{t('stepMenu.devIntroPoolDefaultOption')}</option>
                {poolImages.map((img) => (
                  <option key={img.assetId} value={img.assetId}>
                    {img.fileName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Background Image Upload (supports Drag & Drop) */}
      <div
        onDragOver={(e) => {
          if (isDraggingKind(e.dataTransfer, draggingAsset, 'image')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            setIsBgDropOver(true);
          }
        }}
        onDragLeave={() => setIsBgDropOver(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setIsBgDropOver(false);
          const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
          if (payload && payload.kind === 'image') {
            onUpdateMainMenu({backgroundAssetId: payload.assetId});
            onNotify?.('success', t('dragDrop.assignedBgNotice', {fileName: payload.fileName}));
            endAssetDrag();
            return;
          }
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('image/')) {
            await onUploadAsset(file, 'image');
          }
        }}
        className={`space-y-3 border-t border-[var(--ui-border)] pt-5 transition-colors ${
          isBgDropOver || draggingAsset?.kind === 'image'
            ? 'rounded-xl border border-dashed border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] p-3'
            : ''
        }`}
      >
        {(isBgDropOver || draggingAsset?.kind === 'image') && (
          <div className="text-[11px] font-semibold text-[var(--ui-accent-fg)]">
            {t('dragDrop.dropMenuBg')}
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-semibold text-[var(--ui-text)]">
              {t('stepMenu.bgHeading')}
            </h2>
            <p className="text-[11px] text-[var(--ui-text-muted)]">{t('stepMenu.bgHint')}</p>
          </div>

          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageSelect}
            className="sr-only"
            aria-label={t('stepMenu.bgSelectAria')}
          />
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{activeBgMeta ? t('stepMenu.bgChange') : t('stepMenu.bgUpload')}</span>
          </button>
        </div>

        {activeBgMeta && backgroundUrl ? (
          <div className="space-y-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={backgroundUrl}
                  alt={activeBgMeta.fileName}
                  referrerPolicy="no-referrer"
                  style={{imageRendering: activeBgMeta.pixelArt ? 'pixelated' : 'auto'}}
                  className="h-12 w-20 shrink-0 rounded border border-[var(--ui-border)] object-cover"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-[var(--ui-text)]">
                    {activeBgMeta.fileName}
                  </div>
                  <div className="text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                    {formatBytesTr(activeBgMeta.size, lang)}
                    {activeBgMeta.width && activeBgMeta.height
                      ? ` · ${activeBgMeta.width}×${activeBgMeta.height}px`
                      : ''}
                    {activeBgMeta.hasAlpha ? ` · ${t('stepMenu.transparentTag')}` : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateMainMenu({backgroundAssetId: null})}
                aria-label={t('stepMenu.bgRemoveAria')}
                className="rounded-md p-2 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <label className="flex cursor-pointer items-center gap-2 border-t border-[var(--ui-border)] pt-2 text-[11px] text-[var(--ui-text)]">
              <input
                type="checkbox"
                checked={Boolean(activeBgMeta.pixelArt)}
                onChange={(e) => onTogglePixelArt(activeBgMeta.assetId, e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--ui-accent)]"
              />
              <span>{t('stepMenu.pixelArtCheck')}</span>
            </label>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] px-4 py-5 text-xs text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-text)]"
          >
            <ImageIcon className="h-4 w-4 text-[var(--ui-text-muted)]" />
            <span>{t('stepMenu.bgPlaceholder')}</span>
          </button>
        )}

        {poolImages.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] text-[var(--ui-text-muted)]">
              {t('stepMenu.poolImagesLabel')}
            </span>
            {poolImages.map((img) => (
              <button
                key={img.assetId}
                type="button"
                onClick={() => onUpdateMainMenu({backgroundAssetId: img.assetId})}
                className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                  mainMenu.backgroundAssetId === img.assetId
                    ? 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                    : 'border-[var(--ui-border)] text-[var(--ui-text-muted)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]'
                }`}
              >
                {img.fileName}
              </button>
            ))}
          </div>
        )}

        <DitherLabPanel
          target={{kind: 'menu-bg'}}
          effect={mainMenu.backgroundEffect}
          sourceUrl={backgroundUrl}
          hasAsset={Boolean(mainMenu.backgroundAssetId)}
          fallbackBackdrop={{
            genreId: theme.genreId,
            accentColor: theme.accentColor,
            width: Math.min(resSpec.width, 960),
            height: Math.min(resSpec.height, 960),
          }}
          compareState={compareState}
          onChangeCompareState={onChangeCompareState}
          onApplyEffect={onApplyEffect}
          onNotify={onNotify}
        />
      </div>

      {/* Menu Music Upload (supports Drag & Drop) */}
      <div
        onDragOver={(e) => {
          if (isDraggingKind(e.dataTransfer, draggingAsset, 'audio')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            setIsMusicDropOver(true);
          }
        }}
        onDragLeave={() => setIsMusicDropOver(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setIsMusicDropOver(false);
          const payload = readDraggedAsset(e.dataTransfer, draggingAsset);
          if (payload && payload.kind === 'audio') {
            onUpdateMainMenu({musicAssetId: payload.assetId});
            onNotify?.('success', t('dragDrop.assignedAudioNotice', {fileName: payload.fileName}));
            endAssetDrag();
            return;
          }
          const file = e.dataTransfer.files?.[0];
          if (file && file.type.startsWith('audio/')) {
            await onUploadAsset(file, 'audio');
          }
        }}
        className={`space-y-3 border-t border-[var(--ui-border)] pt-5 transition-colors ${
          isMusicDropOver || draggingAsset?.kind === 'audio'
            ? 'rounded-xl border border-dashed border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] p-3'
            : ''
        }`}
      >
        {(isMusicDropOver || draggingAsset?.kind === 'audio') && (
          <div className="text-[11px] font-semibold text-[var(--ui-accent-fg)]">
            {t('dragDrop.dropMenuAudio')}
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-semibold text-[var(--ui-text)]">
              {t('stepMenu.musicHeading')}
            </h2>
            <p className="text-[11px] text-[var(--ui-text-muted)]">{t('stepMenu.musicHint')}</p>
          </div>

          <input
            ref={audioInputRef}
            type="file"
            accept=".mp3,.ogg,.wav,.m4a,audio/mpeg,audio/ogg,audio/wav,audio/mp4,audio/x-m4a"
            onChange={handleAudioSelect}
            className="sr-only"
            aria-label={t('stepMenu.musicSelectAria')}
          />
          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-3 py-2 text-xs font-medium text-[var(--ui-text)] transition-colors hover:border-[var(--ui-accent-border)] hover:bg-[var(--ui-surface-hover)] whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--ui-accent-fg)]" />
            <span>{activeMusicMeta ? t('stepMenu.musicChange') : t('stepMenu.musicUpload')}</span>
          </button>
        </div>

        {activeMusicMeta ? (
          <div className="space-y-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-2)] p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]">
                  <Music className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-[var(--ui-text)]">
                    {activeMusicMeta.fileName}
                  </div>
                  <div className="text-[11px] text-[var(--ui-text-muted)] tabular-nums">
                    {formatBytesTr(activeMusicMeta.size, lang)} · {t('stepMenu.poolIdLabel')}:{' '}
                    {activeMusicMeta.assetId.slice(0, 18)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateMainMenu({musicAssetId: null})}
                aria-label={t('stepMenu.musicRemoveAria')}
                className="rounded-md p-2 text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-danger-soft)] hover:text-[var(--ui-danger-text)]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {(activeMusicMeta.mimeType.includes('wav') || /\.wav$/i.test(activeMusicMeta.fileName)) &&
              activeMusicMeta.size >= 3 * 1024 * 1024 && (
                <p className="text-[11px] leading-relaxed text-[var(--ui-warning-text)]">
                  {t('stepMenu.wavWarning')}
                </p>
              )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--ui-border-strong)] bg-[var(--ui-surface-2)] px-4 py-5 text-xs text-[var(--ui-text-muted)] transition-colors hover:border-[var(--ui-accent)] hover:text-[var(--ui-text)]"
          >
            <Music className="h-4 w-4 text-[var(--ui-text-muted)]" />
            <span>{t('stepMenu.musicPlaceholder')}</span>
          </button>
        )}

        {poolAudios.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] text-[var(--ui-text-muted)]">
              {t('stepMenu.poolAudiosLabel')}
            </span>
            {poolAudios.map((aud) => (
              <button
                key={aud.assetId}
                type="button"
                onClick={() => onUpdateMainMenu({musicAssetId: aud.assetId})}
                className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                  mainMenu.musicAssetId === aud.assetId
                    ? 'border-[var(--ui-accent-border)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-fg)]'
                    : 'border-[var(--ui-border)] text-[var(--ui-text-muted)] hover:border-[var(--ui-border-strong)] hover:text-[var(--ui-text)]'
                }`}
              >
                {aud.fileName}
              </button>
            ))}
          </div>
        )}
      </div>

      <MainMenuLayoutEditor
        isOpen={layoutEditorOpen}
        onClose={() => setLayoutEditorOpen(false)}
        mainMenu={mainMenu}
        theme={theme}
        resolutionId={resolution}
        backgroundUrl={backgroundUrl}
        logoUrl={mainMenu.logoAssetId ? assetUrls[mainMenu.logoAssetId] : undefined}
        onUpdateMainMenu={onUpdateMainMenu}
      />
    </section>
  );
}
