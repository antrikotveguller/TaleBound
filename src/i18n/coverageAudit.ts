export type InvariantKeyCategory =
  | 'brand'
  | 'theme_name'
  | 'resolution_spec'
  | 'unit'
  | 'palette_name'
  | 'folder_path'
  | 'platform_name';

export interface InvariantTechnicalKeyEntry {
  readonly key: string;
  readonly value: string;
  readonly category: InvariantKeyCategory;
  readonly rationale: string;
}

/**
 * Individually verified technical/brand/platform/unit/path keys that are
 * intentionally identical across all 6 core locales (tr, en, es, fr, ja, ru).
 * Excluded from `totalTranslatableCoreKeys` so they neither inflate partial
 * coverage nor falsely register as untranslated Turkish matches.
 */
export const INVARIANT_TECHNICAL_KEYS: readonly InvariantTechnicalKeyEntry[] = [
  {
    key: 'appName',
    value: 'TaleBound',
    category: 'brand',
    rationale: 'Product brand name; kept verbatim across all locales.',
  },
  {
    key: 'header.uiThemes.ghibli-meadow',
    value: 'Ghibli Meadow',
    category: 'theme_name',
    rationale: 'Proper theme identifier shared verbatim across all 6 core locales.',
  },
  {
    key: 'header.uiThemes.sakura-breeze',
    value: 'Sakura Breeze',
    category: 'theme_name',
    rationale: 'Proper theme identifier shared verbatim across all 6 core locales.',
  },
  {
    key: 'header.uiThemes.moonlit-lavender',
    value: 'Moonlit Lavender',
    category: 'theme_name',
    rationale: 'Proper theme identifier shared verbatim across all 6 core locales.',
  },
  {
    key: 'header.uiThemes.sunlit-apricot',
    value: 'Sunlit Apricot',
    category: 'theme_name',
    rationale: 'Proper theme identifier shared verbatim across all 6 core locales.',
  },
  {
    key: 'header.uiThemes.seafoam-harbor',
    value: 'Seafoam Harbor',
    category: 'theme_name',
    rationale: 'Proper theme identifier shared verbatim across all 6 core locales.',
  },
  {
    key: 'resolution.presets.1600x900',
    value: '1600 × 900 (16:9 HD+)',
    category: 'resolution_spec',
    rationale: 'Standard numeric display resolution and aspect specification.',
  },
  {
    key: 'resolution.shortTags.1600x900',
    value: '16:9 HD+',
    category: 'resolution_spec',
    rationale: 'Standard aspect ratio and HD+ format tag.',
  },
  {
    key: 'stepMenu.pxUnit',
    value: '{px} px',
    category: 'unit',
    rationale: 'Technical pixel unit format token shared verbatim across all core locales.',
  },
  {
    key: 'dither.palettes.zx-spectrum',
    value: 'ZX Spectrum',
    category: 'palette_name',
    rationale: 'Historical hardware proper noun palette name.',
  },
  {
    key: 'mediaExplorer.folderLabels.backgrounds',
    value: 'backgrounds/',
    category: 'folder_path',
    rationale: 'Virtual filesystem directory path identifier.',
  },
  {
    key: 'mediaExplorer.folderLabels.characters',
    value: 'characters/',
    category: 'folder_path',
    rationale: 'Virtual filesystem directory path identifier.',
  },
  {
    key: 'mediaExplorer.folderLabels.audio',
    value: 'audio/',
    category: 'folder_path',
    rationale: 'Virtual filesystem directory path identifier.',
  },
  {
    key: 'mediaExplorer.folderLabels.misc',
    value: 'misc/',
    category: 'folder_path',
    rationale: 'Virtual filesystem directory path identifier.',
  },
  {
    key: 'aboutModal.platforms.github',
    value: 'GitHub',
    category: 'platform_name',
    rationale: 'External platform proper trademark.',
  },
  {
    key: 'aboutModal.platforms.itch',
    value: 'itch.io',
    category: 'platform_name',
    rationale: 'External platform domain/trademark.',
  },
  {
    key: 'aboutModal.platforms.youtube',
    value: 'YouTube',
    category: 'platform_name',
    rationale: 'External platform proper trademark.',
  },
  {
    key: 'aboutModal.platforms.instagram',
    value: 'Instagram',
    category: 'platform_name',
    rationale: 'External platform proper trademark.',
  },
  {
    key: 'aboutModal.platforms.linkedin',
    value: 'LinkedIn',
    category: 'platform_name',
    rationale: 'External platform proper trademark.',
  },
  {
    key: 'aboutModal.platforms.letterboxd',
    value: 'Letterboxd',
    category: 'platform_name',
    rationale: 'External platform proper trademark.',
  },
];

export const INVARIANT_TECHNICAL_KEY_SET: ReadonlySet<string> = new Set(
  INVARIANT_TECHNICAL_KEYS.map((entry) => entry.key),
);

export type OrphanKeyCategory =
  | 'removed_ui_feature'
  | 'unused_verification_label'
  | 'unused_edit_form'
  | 'unreferenced_key';

export interface DeprecatedOrphanKeyEntry {
  readonly key: string;
  readonly category: OrphanKeyCategory;
  readonly status: 'deprecated';
  readonly rationale: string;
}

/**
 * Keys in `src/i18n/tr.ts` verified to have zero static or dynamic references
 * in non-test, non-i18n source files. They are intentionally KEPT in all locale
 * files (marked `deprecated` in audit metadata only) to prevent regressions or
 * accidental data loss.
 */
export const DEPRECATED_ORPHAN_KEYS: readonly DeprecatedOrphanKeyEntry[] = [
  // Unified language dropdown replaced separate category headings
  {
    key: 'settingsModal.coreLanguagesHeading',
    category: 'removed_ui_feature',
    status: 'deprecated',
    rationale: 'Replaced by the unified collapsible language dropdown.',
  },
  {
    key: 'settingsModal.turkicLanguagesHeading',
    category: 'removed_ui_feature',
    status: 'deprecated',
    rationale: 'Replaced by the unified collapsible language dropdown.',
  },
  {
    key: 'settingsModal.turkicLanguagesHint',
    category: 'removed_ui_feature',
    status: 'deprecated',
    rationale: 'Replaced by the unified collapsible language dropdown.',
  },
  // Verification badge labels currently not rendered in UI
  {
    key: 'settingsModal.verificationLabels.verified',
    category: 'unused_verification_label',
    status: 'deprecated',
    rationale: 'No active UI reference; kept for potential future badge restoration.',
  },
  {
    key: 'settingsModal.verificationLabels.partial',
    category: 'unused_verification_label',
    status: 'deprecated',
    rationale: 'No active UI reference; kept for potential future badge restoration.',
  },
  {
    key: 'settingsModal.verificationLabels.needs_native_review',
    category: 'unused_verification_label',
    status: 'deprecated',
    rationale: 'No active UI reference; kept for potential future badge restoration.',
  },
  {
    key: 'settingsModal.verificationLabels.fallback',
    category: 'unused_verification_label',
    status: 'deprecated',
    rationale: 'No active UI reference; kept for potential future badge restoration.',
  },
  // Unused About modal edit-form keys (modal is read-only)
  ...[
    'aboutModal.editBtn',
    'aboutModal.doneEditingBtn',
    'aboutModal.resetDefaultsBtn',
    'aboutModal.resetDefaultsDone',
    'aboutModal.nameLabel',
    'aboutModal.roleLabel',
    'aboutModal.badgeLabel',
    'aboutModal.birthLabelTitle',
    'aboutModal.birthValueTitle',
    'aboutModal.educationLabelTitle',
    'aboutModal.educationValueTitle',
    'aboutModal.bioHeadingTitle',
    'aboutModal.bioTextTitle',
    'aboutModal.areasHeadingTitle',
    'aboutModal.areaNumberLabel',
    'aboutModal.areaTitleLabel',
    'aboutModal.areaDescLabel',
    'aboutModal.linksHeadingTitle',
    'aboutModal.addLinkBtn',
    'aboutModal.removeLinkAria',
    'aboutModal.platformLabel',
    'aboutModal.linkTitleLabel',
    'aboutModal.linkHandleLabel',
    'aboutModal.linkUrlLabel',
    'aboutModal.footerNoteLabel',
  ].map((key): DeprecatedOrphanKeyEntry => ({
    key,
    category: 'unused_edit_form',
    status: 'deprecated',
    rationale: 'AboutContactModal edit form is not rendered; preserved without deletion.',
  })),
  // Additional unreferenced keys discovered by exhaustive Phase 2 scan
  ...[
    'header.languageSwitcherLabel',
    'stepScene.musicCustomTag',
    'stepScene.musicMuteTag',
    'stepScene.musicContinueTag',
    'preview.defaultMenuTitle',
    'preview.defaultMenuSubtitle',
    'preview.resetChoiceAria',
    'preview.resetChoice',
    'preview.choiceApplied',
    'preview.menuSubScreensHint',
    'dither.processing',
    'dither.categories.none',
    'dragDrop.dropSceneNode',
    'sceneNodes.rootSceneLabel',
    'guideModal.allTabCount',
    'player.sceneLabel',
    'player.prevScene',
    'player.clickToCompleteHint',
    'player.clickToContinueHint',
    'preview.clickToComplete',
  ].map((key): DeprecatedOrphanKeyEntry => ({
    key,
    category: 'unreferenced_key',
    status: 'deprecated',
    rationale: 'Zero static or dynamic references in src/ (excluding tests and i18n dictionaries); preserved without deletion.',
  })),
];

export const DEPRECATED_ORPHAN_KEY_SET: ReadonlySet<string> = new Set(
  DEPRECATED_ORPHAN_KEYS.map((entry) => entry.key),
);

export type IndependentSourceCategory =
  | 'legal_document'
  | 'guide_content'
  | 'about_profile'
  | 'error_boundary'
  | 'builtin_locations'
  | 'export_runtime'
  | 'splash_screen'
  | 'font_metadata'
  | 'editor_literal'
  | 'error_validation_module';

export interface IndependentTextSourceEntry {
  readonly id: string;
  readonly file: string;
  readonly category: IndependentSourceCategory;
  /** Deduplicated unique text units owned by this source (no cross-source double-counting). */
  readonly uniqueStringCount: number;
  /** Languages that have a dedicated localized version inside this independent module. */
  readonly supportedLangs: readonly string[];
  readonly status: 'localized_subset' | 'tr_only' | 'en_only' | 'resolved';
  readonly notes: string;
}

const CORE_7_LANGS: readonly string[] = ['tr', 'az', 'en', 'ru', 'es', 'fr', 'ja'];

/**
 * Deduplicated inventory of text sources outside `src/i18n/tr.ts`.
 * `uniqueStringCount` values are strictly non-overlapping across entries so
 * totals can be summed safely without double-counting.
 */
export const INDEPENDENT_TEXT_SOURCES: readonly IndependentTextSourceEntry[] = [
  {
    id: 'legal_content_module',
    file: 'src/data/legalContent.ts',
    category: 'legal_document',
    uniqueStringCount: 107,
    supportedLangs: ['tr', 'az'],
    status: 'localized_subset',
    notes:
      '5 metadata fields (excl. email/website), 2 preamble paragraphs, 4 tab badges, 5 part titles, 19 subsection headings, 21 text blocks, 39 list items, 3 table headers, 9 table cells. Localized for tr and az; other locales render Turkish legal original.',
  },
  {
    id: 'guide_content_module',
    file: 'src/data/guideContent.ts',
    category: 'guide_content',
    uniqueStringCount: 117,
    supportedLangs: CORE_7_LANGS,
    status: 'localized_subset',
    notes: '4 guide sections, 15 cards; localized for all 7 active UI languages.',
  },
  {
    id: 'about_defaults_module',
    file: 'src/data/aboutDefaults.ts',
    category: 'about_profile',
    uniqueStringCount: 20,
    supportedLangs: CORE_7_LANGS,
    status: 'localized_subset',
    notes: '12 profile prose/metadata fields + 4 production areas (title + description), excluding social links; localized for all 7 active UI languages.',
  },
  {
    id: 'error_boundary_copy',
    file: 'src/components/ErrorBoundary.tsx',
    category: 'error_boundary',
    uniqueStringCount: 7,
    supportedLangs: CORE_7_LANGS,
    status: 'localized_subset',
    notes: 'Inline ERROR_COPY table (rootTitle, panelTitle, description, chunkDescription, unknownError, retryBtn, reloadBtn); localized for all 7 active UI languages.',
  },
  {
    id: 'virtual_fs_builtin_locations',
    file: 'src/utils/virtualFs.ts',
    category: 'builtin_locations',
    uniqueStringCount: 7,
    supportedLangs: CORE_7_LANGS,
    status: 'localized_subset',
    notes: '7 built-in stage location labels (loc_left, loc_center, loc_right, loc_front, loc_back, loc_off_left, loc_off_right); localized for all 7 active UI languages.',
  },
  {
    id: 'export_runtime_labels',
    file: 'src/utils/export/runtimeLabels.ts',
    category: 'export_runtime',
    uniqueStringCount: 81,
    supportedLangs: CORE_7_LANGS,
    status: 'localized_subset',
    notes: '7-language runtime label table for exported games (tr, az, en, ru, es, fr, ja).',
  },
  {
    id: 'intro_splash_component',
    file: 'src/components/IntroSplash.tsx',
    category: 'splash_screen',
    uniqueStringCount: 0,
    supportedLangs: CORE_7_LANGS,
    status: 'resolved',
    notes: 'All 5 splash.* keys connected to the i18n system during Phase 1; 0 unbound strings remain.',
  },
  {
    id: 'player_intro_screens_component',
    file: 'src/components/player/PlayerIntroScreens.tsx',
    category: 'splash_screen',
    uniqueStringCount: 3,
    supportedLangs: ['en'],
    status: 'en_only',
    notes: 'Hardcoded English literals: "TaleBound Engine Intro", "Visual Novel Engine", "TaleBound pixel art logo".',
  },
  {
    id: 'genre_templates_font_categories',
    file: 'src/data/genreTemplates.ts',
    category: 'font_metadata',
    uniqueStringCount: 12,
    supportedLangs: ['tr'],
    status: 'tr_only',
    notes: '12 unique Turkish categoryLabel values in AVAILABLE_FONTS.',
  },
  {
    id: 'scene_character_motion_literals',
    file: 'src/components/steps/scene/SceneCharacterMotionPanel.tsx',
    category: 'editor_literal',
    uniqueStringCount: 2,
    supportedLangs: ['tr'],
    status: 'tr_only',
    notes: 'Fallback labels "Konum A" and "Konum B" at lines 749 and 768.',
  },
  {
    id: 'error_validation_modules',
    file: 'src/db/indexedDb.ts (+10 validation/export/media modules)',
    category: 'error_validation_module',
    uniqueStringCount: 189,
    supportedLangs: ['tr'],
    status: 'tr_only',
    notes:
      'Deduplicated prose literals across 11 files (raw sum 190, 1 cross-file duplicate removed): indexedDb.ts (70), zipSecurity.ts (35), projectValidation.ts (27), imageMetadataStripper.ts (20), exportIntegrity.ts (14), useProjectPersistence.ts (6 context labels), ditherCache.ts (6), backupSecurityConfig.ts (5), mediaProcessor.ts (5), tabSync.ts (1), gameExporter.ts (1).',
  },
];

export interface IndependentSourceSummary {
  readonly sourceCount: number;
  readonly totalUniqueStrings: number;
  readonly trOnlyStrings: number;
  readonly enOnlyStrings: number;
  readonly localizedSubsetStrings: number;
  readonly resolvedSources: number;
}

export function getIndependentTextSourceSummary(): IndependentSourceSummary {
  let totalUniqueStrings = 0;
  let trOnlyStrings = 0;
  let enOnlyStrings = 0;
  let localizedSubsetStrings = 0;
  let resolvedSources = 0;

  for (const src of INDEPENDENT_TEXT_SOURCES) {
    totalUniqueStrings += src.uniqueStringCount;
    if (src.status === 'resolved') {
      resolvedSources += 1;
    } else if (src.status === 'tr_only') {
      trOnlyStrings += src.uniqueStringCount;
    } else if (src.status === 'en_only') {
      enOnlyStrings += src.uniqueStringCount;
    } else if (src.status === 'localized_subset') {
      localizedSubsetStrings += src.uniqueStringCount;
    }
  }

  return {
    sourceCount: INDEPENDENT_TEXT_SOURCES.length,
    totalUniqueStrings,
    trOnlyStrings,
    enOnlyStrings,
    localizedSubsetStrings,
    resolvedSources,
  };
}

/**
 * Counts deduplicated independent/satellite UI text units that do NOT have a
 * dedicated localization for the requested language.
 */
export function getTotalUnboundUiStrings(lang: string): number {
  const clean = typeof lang === 'string' ? lang.trim().toLowerCase() : 'en';
  let count = 0;
  for (const src of INDEPENDENT_TEXT_SOURCES) {
    if (src.uniqueStringCount === 0) continue;
    if (!src.supportedLangs.includes(clean)) {
      count += src.uniqueStringCount;
    }
  }
  return count;
}
