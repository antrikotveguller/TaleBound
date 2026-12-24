export type WizardStep = 1 | 2 | 3 | 4 | 5;

export type CoreUiLanguageCode = 'tr' | 'az' | 'en' | 'ru' | 'es' | 'fr' | 'ja';

export type LanguageCode = string;

export type UiLanguageCode = string;

export type UiThemeId =
  | 'dark'
  | 'light'
  | 'warm-earth'
  | 'ghibli-meadow'
  | 'sakura-breeze'
  | 'moonlit-lavender'
  | 'sunlit-apricot'
  | 'seafoam-harbor';

export type GenreId = 'korku' | 'komedi' | 'dram' | 'bilim-kurgu';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type AssetKind = 'image' | 'audio';

export type ExportPackageMode = 'single-html' | 'zip-package' | 'pwa-package';

export type GameResolutionId =
  | '1280x720'
  | '1600x900'
  | '1920x1080'
  | '1080x1920'
  | '1024x768';

export interface GameResolutionSpec {
  id: GameResolutionId;
  width: number;
  height: number;
  aspectRatioLabel: string;
}

export type TypewriterSoundId =
  | 'none'
  | 'classic-typewriter'
  | 'soft-keyboard'
  | 'retro-8bit';

export type SceneTypewriterMode = 'default' | 'custom';

export type DitherAlgorithm =
  | 'none'
  | 'bayer2x2'
  | 'bayer4x4'
  | 'bayer8x8'
  | 'bayer16x16'
  | 'clustered-dot'
  | 'blue-noise'
  | 'floyd-steinberg'
  | 'atkinson'
  | 'jarvis-judice-ninke'
  | 'stucki'
  | 'sierra'
  | 'sierra-lite'
  | 'scanline-dither'
  | 'random-grain';

export type DitherPaletteId =
  | 'original-rgb'
  | 'mono-1bit'
  | 'gameboy-olive'
  | 'gameboy-pocket'
  | 'cga-cyan-magenta'
  | 'cga-warm'
  | 'c64'
  | 'nes'
  | 'pico8'
  | 'zx-spectrum'
  | 'mac-1bit'
  | 'amber-crt'
  | 'green-terminal'
  | 'sepia-noir'
  | 'cyberpunk-neon'
  | 'horror-blood-ash'
  | 'custom';

export type DitherPresetId =
  | 'horror-1bit-nightmare'
  | 'horror-blood-ash'
  | 'comedy-gameboy'
  | 'comedy-dos-cga'
  | 'drama-atkinson-newsprint'
  | 'drama-sepia-memory'
  | 'scifi-green-terminal'
  | 'scifi-cyber-halftone';

export interface VisualEffectConfig {
  algorithm: DitherAlgorithm;
  paletteId: DitherPaletteId;
  rgbLevels: number;
  inkColor: string;
  paperColor: string;
  customPalette: string[];
  pixelSize: number;
  ditherStrength: number;
  serpentine: boolean;
  brightness: number;
  contrast: number;
  gamma: number;
  saturation: number;
  thresholdBias: number;
  alphaCutout: number;
  scanlineIntensity: number;
  scanlineSpacing: number;
  chromaticShift: number;
  vignetteIntensity: number;
  filmGrain: number;
}

export type VisualEffectTarget =
  | {kind: 'menu-bg'}
  | {kind: 'scene-bg'; sceneId: string}
  | {kind: 'character'; sceneId: string; characterId: string};

export type VisualEffectScope =
  | 'single'
  | 'same-asset'
  | 'all-backgrounds'
  | 'all-characters';

export type DialogueBorderStyle =
  | 'pixel-stepped'
  | 'double-frame'
  | 'thin-solid'
  | 'rounded-soft'
  | 'minimal-flat';

export interface ThemeSettings {
  genreId: GenreId;
  fontFamily: string;
  dialogueBorderStyle: DialogueBorderStyle;
  dialogueBgColor: string;
  dialogueOpacity: number;
  borderColor: string;
  textColor: string;
  accentColor: string;
  typewriterSound: TypewriterSoundId;
  typewriterSpeedMs: number;
}

export type LanguageSwitcherLayout = 'buttons' | 'dropdown';

export interface CustomGameLanguage {
  code: string;
  name: string;
}

export interface SceneTranslation {
  speakerName: string;
  dialogueText: string;
}

export interface PlayerAudioSettings {
  muted: boolean;
  volume: number;
}

export type MenuButtonAlign = 'left' | 'center' | 'right';

export type MenuButtonBorderStyle =
  | 'pixel-stepped'
  | 'sharp-line'
  | 'rounded'
  | 'borderless';

export interface MenuTranslation {
  gameTitle?: string;
  gameSubtitle?: string;
  startButtonText?: string;
  continueButtonText?: string;
  newGameButtonText?: string;
  loadButtonText?: string;
  saveButtonText?: string;
  galleryButtonText?: string;
  exitButtonText?: string;
  settingsButtonText?: string;
  creditsButtonText?: string;
  creditsTitle?: string;
  creditsAuthorLabel?: string;
  creditsAuthorText?: string;
  creditsMediaLabel?: string;
  creditsMediaText?: string;
  creditsThanksLabel?: string;
  creditsThanksText?: string;
  creditsExtraText?: string;
}

export type MenuAnchor =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type MenuCoordUnit = 'percent' | 'px' | 'center';

export type MenuElementKind =
  | 'logo'
  | 'title'
  | 'subtitle'
  | 'play'
  | 'continue'
  | 'new-game'
  | 'load'
  | 'save'
  | 'settings'
  | 'gallery'
  | 'about'
  | 'quit'
  | 'custom';

export type MenuElementAction =
  | 'play'
  | 'continue'
  | 'new-game'
  | 'load'
  | 'save'
  | 'settings'
  | 'gallery'
  | 'about'
  | 'quit'
  | 'none';

export interface MenuElementLayout {
  id: string;
  kind: MenuElementKind;
  label: string;
  anchor: MenuAnchor;
  unit: MenuCoordUnit;
  x: number;
  y: number;
  z: number;
  widthPct: number;
  heightPct: number;
  visible: boolean;
  locked: boolean;
  action?: MenuElementAction;
}

export interface MainMenuLayoutConfig {
  enabled: boolean;
  snapToGrid: boolean;
  gridSizePx: number;
  showGrid: boolean;
  showRulers: boolean;
  showGuides: boolean;
  elements: MenuElementLayout[];
}

export interface MainMenuSettings {
  gameTitle: string;
  gameSubtitle: string;
  backgroundAssetId: string | null;
  backgroundEffect?: VisualEffectConfig;
  logoAssetId?: string | null;
  introAssetId: string | null;
  introDurationSec: number;
  musicAssetId: string | null;
  startButtonText: string;
  buttonAlign: MenuButtonAlign;
  buttonBorderStyle: MenuButtonBorderStyle;
  buttonBorderWidth: number;
  buttonBorderRadius: number;
  buttonBgColor: string;
  buttonTextColor: string;
  buttonBorderColor: string;
  buttonHoverBgColor: string;
  buttonHoverTextColor: string;
  buttonHoverBorderColor: string;
  showSettingsButton: boolean;
  settingsButtonText: string;
  showCreditsButton: boolean;
  creditsButtonText: string;
  showContinueButton?: boolean;
  continueButtonText?: string;
  showNewGameButton?: boolean;
  newGameButtonText?: string;
  showLoadButton?: boolean;
  loadButtonText?: string;
  saveButtonText?: string;
  showGalleryButton?: boolean;
  galleryButtonText?: string;
  showExitButton?: boolean;
  exitButtonText?: string;
  autoSaveEnabled?: boolean;
  menuLayout?: MainMenuLayoutConfig;
  creditsTitle: string;
  creditsAuthorLabel: string;
  creditsAuthorText: string;
  creditsMediaLabel: string;
  creditsMediaText: string;
  creditsThanksLabel: string;
  creditsThanksText: string;
  creditsExtraText: string;
  translations?: Record<string, MenuTranslation>;
}

export type SceneMusicMode = 'continue' | 'mute' | 'custom';

export type CharacterTimingMode = 'with-scene' | 'before-dialogue';

export type CharacterFlipMode = 'auto' | 'normal' | 'flipped';

export type SceneConditionOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'truthy';

export type StoryVariableValue = string | number | boolean;

export interface SceneVariableCondition {
  variable: string;
  operator: SceneConditionOperator;
  value?: StoryVariableValue;
}

export type SceneVariableEffectOp = 'set' | 'add' | 'toggle' | 'clear';

export interface SceneVariableEffect {
  variable: string;
  op: SceneVariableEffectOp;
  value?: StoryVariableValue;
}

export interface SceneChoice {
  id: string;
  label: string;
  targetSceneId: string | null;
  translations?: Record<string, string>;
  condition?: SceneVariableCondition;
  variableEffects?: SceneVariableEffect[];
}

export interface StageLocation {
  id: string;
  path: string;
  label: string;
  x: number;
  y: number;
  isBuiltIn?: boolean;
}

export interface SceneCharacter {
  id: string;
  name: string;
  assetId: string | null;
  effect?: VisualEffectConfig;
  scale: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  startLocationId?: string | null;
  endLocationId?: string | null;
  durationMs: number;
  timingMode: CharacterTimingMode;
  flipMode: CharacterFlipMode;
}

export interface SceneItem {
  id: string;
  title: string;
  speakerName: string;
  dialogueText: string;
  translations?: Record<string, SceneTranslation>;
  backgroundAssetId: string | null;
  backgroundEffect?: VisualEffectConfig;
  musicMode: SceneMusicMode;
  musicAssetId: string | null;
  typewriterMode?: SceneTypewriterMode;
  typewriterSound?: TypewriterSoundId;
  typewriterSpeedMs?: number;
  parentId?: string | null;
  nextSceneId?: string | null;
  choices?: SceneChoice[];
  variableEffects?: SceneVariableEffect[];
  nodePosition?: {x: number; y: number};
  characters: SceneCharacter[];
}

export type SocialPlatformId =
  | 'github'
  | 'itch'
  | 'youtube'
  | 'instagram'
  | 'linkedin'
  | 'letterboxd'
  | 'email'
  | 'website';

export interface AboutProductionArea {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface AboutSocialLink {
  id: string;
  platform: SocialPlatformId;
  title: string;
  handle: string;
  url: string;
}

export interface AboutContactProfile {
  name: string;
  role: string;
  badge: string;
  birthInfoLabel: string;
  birthInfoValue: string;
  educationLabel: string;
  educationValue: string;
  bioHeading: string;
  bioText: string;
  productionAreasHeading: string;
  productionAreas: AboutProductionArea[];
  linksHeading: string;
  socialLinks: AboutSocialLink[];
  footerNote: string;
}

export interface MediaProcessingSettings {
  safeOptimizeLargeImages: boolean;
  maxDimensionPx: number;
}

export type AppDisplayMode = 'standalone' | 'fullscreen' | 'minimal-ui' | 'browser';

export type AppOrientationMode = 'any' | 'landscape' | 'portrait';

export type PwaExportProfile = 'standalone' | 'offline-ready' | 'zip-package';

export interface PwaExportConfig {
  profile: PwaExportProfile;
  displayMode: AppDisplayMode;
  orientation: AppOrientationMode;
  cacheVersion: string;
  includeOfflinePage: boolean;
  enableInstallPrompt: boolean;
  maxCacheMb: number;
  offlineStrictFonts: boolean;
}

export type AppIconSlotId =
  | 'favicon'
  | 'favicon16'
  | 'favicon32'
  | 'favicon48'
  | 'appleTouchIcon'
  | 'icon192'
  | 'icon512'
  | 'maskableIcon'
  | 'splashImage';

export type AppIdentityIcons = Record<AppIconSlotId, string | null>;

export interface AppIdentityMetadata {
  appName: string;
  shortName: string;
  description: string;
  author: string;
  themeColor: string;
  backgroundColor: string;
  displayMode: AppDisplayMode;
  orientation: AppOrientationMode;
  startUrlHint: string;
  scopeHint: string;
  /** Preserved master source artwork asset ID (never overwritten by crop/resize). */
  originalSourceAssetId: string | null;
  /** Slot-to-assetId mapping pointing to deduplicated IndexedDB image records. */
  icons: AppIdentityIcons;
  /** Optional lineage map recording which source asset a derived icon was generated from. */
  derivedFrom?: Partial<Record<AppIconSlotId, string>>;
}

export interface TaleboundProject {
  schemaVersion: number;
  revision?: number;
  projectId: string;
  storyUid?: string;
  uiLanguage: UiLanguageCode;
  uiTheme: UiThemeId;
  gameLanguage: LanguageCode;
  additionalLanguages: CustomGameLanguage[];
  languageSwitcherLayout: LanguageSwitcherLayout;
  audioSettings: PlayerAudioSettings;
  resolution: GameResolutionId;
  currentStep: WizardStep;
  theme: ThemeSettings;
  mainMenu: MainMenuSettings;
  scenes: SceneItem[];
  selectedSceneId: string | null;
  mediaSettings: MediaProcessingSettings;
  mediaFolders?: string[];
  assetFolders?: Record<string, string>;
  locations?: StageLocation[];
  preferredExportMode?: ExportPackageMode;
  aboutProfile?: AboutContactProfile;
  appIdentity?: AppIdentityMetadata;
  pwaConfig?: PwaExportConfig;
  stage2Prepared: boolean;
  stage3Prepared: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface AssetRecord {
  assetId: string;
  contentHash: string;
  sourceHash?: string;
  kind: AssetKind;
  fileName: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  hasAlpha?: boolean;
  pixelArt?: boolean;
  blob: Blob;
  createdAt: number;
}

export type AssetMeta = Omit<AssetRecord, 'blob'>;

export interface SerializedAsset extends AssetMeta {
  dataUrl: string;
}

export interface ProjectBackupBundle {
  format: 'talebound-project-backup';
  schemaVersion: number;
  exportedAt: number;
  project: TaleboundProject;
  assets: SerializedAsset[];
}

export interface ZipBackupAssetManifestEntry extends AssetMeta {
  zipPath: string;
}

export interface ProjectZipBackupManifest {
  format: 'talebound-project-backup-zip';
  schemaVersion: number;
  exportedAt: number;
  project: TaleboundProject;
  assets: ZipBackupAssetManifestEntry[];
}

