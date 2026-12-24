import {
  ACTIVE_PROJECT_ID,
  createDefaultProject,
  createLocalId,
  getGenreTemplate,
} from '../data/genreTemplates';
import {normalizeAboutProfile} from '../data/aboutDefaults';
import {detectSystemUiLanguage, isValidUiLanguage} from '../i18n/languageDetection';
import {
  CustomGameLanguage,
  GenreId,
  MenuTranslation,
  SceneCharacter,
  SceneChoice,
  SceneConditionOperator,
  SceneItem,
  SceneTranslation,
  SceneVariableCondition,
  SceneVariableEffect,
  SceneVariableEffectOp,
  StageLocation,
  StoryVariableValue,
  TaleboundProject,
  TypewriterSoundId,
  UiThemeId,
} from '../types/project';
import {
  BACKUP_SECURITY_LIMITS,
} from './backupSecurityConfig';
import {
  DEFAULT_DIALOGUE_BORDER_STYLE,
  DEFAULT_GAME_FONT_FAMILY,
  isValidDialogueBorderStyle,
} from './dialogueBoxStyle';
import {normalizeVisualEffect, normalizeVisualEffectFromUnknown} from './ditherCatalog';
import {sanitizeGameFontFamily} from './exportSecurity';
import {normalizeLangCode} from './gameLanguages';
import {clampDevIntroDurationSec} from './introSequence';
import {
  clampMenuButtonBorderRadius,
  clampMenuButtonBorderWidth,
  DEFAULT_MENU_BUTTON_ALIGN,
  DEFAULT_MENU_BUTTON_BORDER_STYLE,
  isValidMenuButtonAlign,
  isValidMenuButtonBorderStyle,
  normalizeMenuHexColor,
} from './menuButtonStyle';
import {DEFAULT_RESOLUTION_ID, isValidResolutionId} from './resolution';
import {sanitizeMenuLayout} from './menuLayout';
import {sanitizeAppIdentity} from './appIdentity';
import {sanitizePwaExportConfig} from './export/pwaBuilder';
import {isValidUiThemeId} from './uiThemes';
import {
  BUILTIN_STAGE_LOCATIONS,
  DEFAULT_MEDIA_FOLDERS,
  normalizeLocationPath,
  normalizeVirtualFolderPath,
} from './virtualFs';

export const SUPPORTED_PROJECT_SCHEMA_MIN = 1;
export const SUPPORTED_PROJECT_SCHEMA_MAX = 2;

export function normalizeProjectRevision(rawRevision: unknown, fallback = 1): number {
  if (typeof rawRevision === 'number' && Number.isInteger(rawRevision) && rawRevision >= 1) {
    return rawRevision;
  }
  return fallback;
}

const FORBIDDEN_RECORD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isSafeRecordKey(key: string): boolean {
  return key.length > 0 && !FORBIDDEN_RECORD_KEYS.has(key);
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function assertStringLength(
  val: unknown,
  maxLen: number,
  fieldLabel: string,
  strict: boolean,
): string | undefined {
  if (typeof val !== 'string') return undefined;
  if (strict && val.length > maxLen) {
    throw new Error(
      `${fieldLabel} izin verilen maksimum karakter sınırını aşıyor (en fazla ${maxLen}).`,
    );
  }
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}

function finiteInt(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function finiteFloat(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function isValidGenreId(val: unknown): val is GenreId {
  return val === 'korku' || val === 'komedi' || val === 'dram' || val === 'bilim-kurgu';
}

function normalizeThemeHexColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function isValidTypewriterSound(val: unknown): val is TypewriterSoundId {
  return (
    val === 'none' ||
    val === 'classic-typewriter' ||
    val === 'soft-keyboard' ||
    val === 'retro-8bit'
  );
}

function clampTypewriterSpeed(val: unknown, fallback: number): number {
  return finiteInt(val, fallback, 10, 120);
}

function normalizeSceneTranslations(
  rawTranslations: unknown,
  strictLimits = false,
): Record<string, SceneTranslation> | undefined {
  if (!isPlainObject(rawTranslations)) return undefined;
  const result: Record<string, SceneTranslation> = {};
  for (const [rawCode, val] of Object.entries(rawTranslations)) {
    const code = normalizeLangCode(rawCode);
    if (!code || !isSafeRecordKey(code) || !isPlainObject(val)) continue;
    const speakerName =
      assertStringLength(
        val.speakerName,
        BACKUP_SECURITY_LIMITS.MAX_SPEAKER_NAME_LENGTH,
        'Çeviri konuşmacı adı',
        strictLimits,
      ) ?? '';
    const dialogueText =
      assertStringLength(
        val.dialogueText,
        BACKUP_SECURITY_LIMITS.MAX_DIALOGUE_TEXT_LENGTH,
        'Çeviri diyalog metni',
        strictLimits,
      ) ?? '';
    result[code] = {
      speakerName,
      dialogueText,
    };
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

const MENU_TRANSLATION_FIELDS: (keyof MenuTranslation)[] = [
  'gameTitle',
  'gameSubtitle',
  'startButtonText',
  'continueButtonText',
  'newGameButtonText',
  'loadButtonText',
  'saveButtonText',
  'galleryButtonText',
  'exitButtonText',
  'settingsButtonText',
  'creditsButtonText',
  'creditsTitle',
  'creditsAuthorLabel',
  'creditsAuthorText',
  'creditsMediaLabel',
  'creditsMediaText',
  'creditsThanksLabel',
  'creditsThanksText',
  'creditsExtraText',
];

function normalizeMenuTranslations(
  rawTranslations: unknown,
  strictLimits = false,
): Record<string, MenuTranslation> | undefined {
  if (!isPlainObject(rawTranslations)) return undefined;
  const result: Record<string, MenuTranslation> = {};
  for (const [rawCode, val] of Object.entries(rawTranslations)) {
    const code = normalizeLangCode(rawCode);
    if (!code || !isSafeRecordKey(code) || !isPlainObject(val)) continue;
    const entry: MenuTranslation = {};
    let hasValue = false;
    for (const field of MENU_TRANSLATION_FIELDS) {
      const candidate = val[field];
      if (typeof candidate === 'string') {
        const maxLen =
          field === 'creditsExtraText'
            ? BACKUP_SECURITY_LIMITS.MAX_DIALOGUE_TEXT_LENGTH
            : BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH;
        const bounded = assertStringLength(candidate, maxLen, `Menü çevirisi (${field})`, strictLimits) ?? candidate;
        entry[field] = bounded;
        if (bounded.trim().length > 0) hasValue = true;
      }
    }
    if (hasValue) {
      result[code] = entry;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

const VALID_CONDITION_OPS = new Set<SceneConditionOperator>([
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'truthy',
]);

const VALID_EFFECT_OPS = new Set<SceneVariableEffectOp>(['set', 'add', 'toggle', 'clear']);

function sanitizeVariableValue(val: unknown): StoryVariableValue | undefined {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return Number.isFinite(val) ? val : undefined;
  if (typeof val === 'string') return val.slice(0, 128);
  return undefined;
}

function normalizeSceneCondition(raw: unknown): SceneVariableCondition | undefined {
  if (!isPlainObject(raw)) return undefined;
  const variable = typeof raw.variable === 'string' ? raw.variable.trim().slice(0, 64) : '';
  if (!variable || !isSafeRecordKey(variable)) return undefined;
  const operator =
    typeof raw.operator === 'string' && VALID_CONDITION_OPS.has(raw.operator as SceneConditionOperator)
      ? (raw.operator as SceneConditionOperator)
      : 'eq';
  const value = operator === 'truthy' ? undefined : sanitizeVariableValue(raw.value);
  return value === undefined ? {variable, operator} : {variable, operator, value};
}

function normalizeSceneVariableEffects(rawList: unknown): SceneVariableEffect[] | undefined {
  if (!Array.isArray(rawList) || rawList.length === 0) return undefined;
  const out: SceneVariableEffect[] = [];
  for (let i = 0; i < rawList.length && out.length < 16; i += 1) {
    const raw = rawList[i];
    if (!isPlainObject(raw)) continue;
    const variable = typeof raw.variable === 'string' ? raw.variable.trim().slice(0, 64) : '';
    if (!variable || !isSafeRecordKey(variable)) continue;
    const op =
      typeof raw.op === 'string' && VALID_EFFECT_OPS.has(raw.op as SceneVariableEffectOp)
        ? (raw.op as SceneVariableEffectOp)
        : 'set';
    const value = op === 'toggle' || op === 'clear' ? undefined : sanitizeVariableValue(raw.value);
    out.push(value === undefined ? {variable, op} : {variable, op, value});
  }
  return out.length > 0 ? out : undefined;
}

function normalizeSceneChoices(
  rawChoices: unknown,
  options: {strictLimits: boolean; strictReferences: boolean; sceneId: string},
): SceneChoice[] | undefined {
  if (rawChoices === undefined || rawChoices === null) return undefined;
  if (!Array.isArray(rawChoices)) {
    if (options.strictReferences) {
      throw new Error(`Sahne seçenekleri geçerli bir dizi değil (${options.sceneId}).`);
    }
    return undefined;
  }
  if (rawChoices.length === 0) return undefined;
  if (options.strictLimits && rawChoices.length > BACKUP_SECURITY_LIMITS.MAX_CHOICES_PER_SCENE) {
    throw new Error(
      `Bir sahnede en fazla ${BACKUP_SECURITY_LIMITS.MAX_CHOICES_PER_SCENE} seçenek bulunabilir (${options.sceneId}).`,
    );
  }

  const cappedChoices = options.strictLimits
    ? rawChoices
    : rawChoices.slice(0, BACKUP_SECURITY_LIMITS.MAX_CHOICES_PER_SCENE);
  const result: SceneChoice[] = [];
  const seenChoiceIds = new Set<string>();

  for (let i = 0; i < cappedChoices.length; i += 1) {
    const rawItem = cappedChoices[i];
    if (!isPlainObject(rawItem)) {
      if (options.strictReferences) {
        throw new Error(`Geçersiz sahne seçeneği nesnesi (${options.sceneId}).`);
      }
      continue;
    }

    const rawId = typeof rawItem.id === 'string' ? rawItem.id.trim() : '';
    if (options.strictReferences && !rawId) {
      throw new Error(`Seçenek kimliği (id) eksik (${options.sceneId}).`);
    }
    let id = rawId || `choice_${i + 1}`;
    if (seenChoiceIds.has(id)) {
      if (options.strictReferences) {
        throw new Error(`Yinelenen seçenek kimliği tespit edildi: ${id} (${options.sceneId}).`);
      }
      let suffix = 2;
      while (seenChoiceIds.has(`${id}_${suffix}`)) {
        suffix += 1;
      }
      id = `${id}_${suffix}`;
    }
    seenChoiceIds.add(id);

    const boundedLabel =
      assertStringLength(
        rawItem.label,
        BACKUP_SECURITY_LIMITS.MAX_CHOICE_LABEL_LENGTH,
        `Seçenek metni (${id})`,
        options.strictLimits,
      ) ?? '';

    let normalizedTranslations: Record<string, string> | undefined;
    if (isPlainObject(rawItem.translations)) {
      const nextTr: Record<string, string> = {};
      for (const [k, v] of Object.entries(rawItem.translations)) {
        const code = normalizeLangCode(k);
        if (code && isSafeRecordKey(code) && typeof v === 'string') {
          nextTr[code] =
            assertStringLength(
              v,
              BACKUP_SECURITY_LIMITS.MAX_CHOICE_LABEL_LENGTH,
              `Seçenek çevirisi (${id})`,
              options.strictLimits,
            ) ?? v;
        }
      }
      if (Object.keys(nextTr).length > 0) normalizedTranslations = nextTr;
    }

    result.push({
      id,
      label: boundedLabel,
      targetSceneId:
        typeof rawItem.targetSceneId === 'string' && rawItem.targetSceneId.trim().length > 0
          ? rawItem.targetSceneId.trim()
          : null,
      translations: normalizedTranslations,
      condition: normalizeSceneCondition(rawItem.condition),
      variableEffects: normalizeSceneVariableEffects(rawItem.variableEffects),
    });
  }

  return result.length > 0 ? result : undefined;
}

function normalizeLocations(rawLocations: unknown, strictLimits = false): StageLocation[] {
  if (!Array.isArray(rawLocations)) return [];
  if (strictLimits && rawLocations.length > BACKUP_SECURITY_LIMITS.MAX_LOCATIONS_PER_PROJECT) {
    throw new Error(
      `Bir projede en fazla ${BACKUP_SECURITY_LIMITS.MAX_LOCATIONS_PER_PROJECT} özel konum tanımlanabilir.`,
    );
  }
  const capped = strictLimits
    ? rawLocations
    : rawLocations.slice(0, BACKUP_SECURITY_LIMITS.MAX_LOCATIONS_PER_PROJECT);
  const builtInIds = new Set(BUILTIN_STAGE_LOCATIONS.map((b) => b.id));
  const seenIds = new Set<string>();
  const result: StageLocation[] = [];

  for (let i = 0; i < capped.length; i += 1) {
    const rawItem = capped[i];
    if (!isPlainObject(rawItem)) continue;
    if (rawItem.isBuiltIn) continue;

    const id =
      typeof rawItem.id === 'string' && rawItem.id.trim().length > 0
        ? rawItem.id.trim()
        : `loc_custom_${i + 1}`;
    if (builtInIds.has(id) || seenIds.has(id)) continue;
    seenIds.add(id);

    const rawLabel =
      typeof rawItem.label === 'string' && rawItem.label.trim().length > 0
        ? rawItem.label.trim()
        : `Konum ${i + 1}`;
    const label =
      assertStringLength(
        rawLabel,
        BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
        `Konum adı (${id})`,
        strictLimits,
      ) ?? rawLabel;
    const path =
      typeof rawItem.path === 'string' && rawItem.path.trim().length > 0
        ? normalizeLocationPath(rawItem.path)
        : normalizeLocationPath(label);

    result.push({
      id,
      path,
      label,
      x: finiteInt(rawItem.x, 50, 0, 100),
      y: finiteInt(rawItem.y, 58, 0, 100),
      isBuiltIn: false,
    });
  }

  return result;
}

function sanitizeCharacters(
  rawCharacters: unknown,
  validLocationIds: Set<string>,
  options: {strictLimits: boolean; strictReferences: boolean; sceneId: string},
): SceneCharacter[] {
  if (rawCharacters === undefined || rawCharacters === null) return [];
  if (!Array.isArray(rawCharacters)) {
    if (options.strictReferences) {
      throw new Error(`Sahne karakter listesi geçerli bir dizi değil (${options.sceneId}).`);
    }
    return [];
  }
  if (options.strictLimits && rawCharacters.length > BACKUP_SECURITY_LIMITS.MAX_CHARACTERS_PER_SCENE) {
    throw new Error(
      `Bir sahnede en fazla ${BACKUP_SECURITY_LIMITS.MAX_CHARACTERS_PER_SCENE} karakter bulunabilir (${options.sceneId}).`,
    );
  }

  const capped = options.strictLimits
    ? rawCharacters
    : rawCharacters.slice(0, BACKUP_SECURITY_LIMITS.MAX_CHARACTERS_PER_SCENE);
  const seenCharIds = new Set<string>();
  const result: SceneCharacter[] = [];

  for (let cIdx = 0; cIdx < capped.length; cIdx += 1) {
    const rawChar = capped[cIdx];
    if (!isPlainObject(rawChar)) {
      if (options.strictReferences) {
        throw new Error(`Geçersiz sahne karakteri nesnesi (${options.sceneId}).`);
      }
      continue;
    }

    const rawId = typeof rawChar.id === 'string' ? rawChar.id.trim() : '';
    if (options.strictReferences && !rawId) {
      throw new Error(`Karakter kimliği (id) eksik (${options.sceneId}).`);
    }
    let id = rawId || `char_migrated_${cIdx + 1}`;
    if (seenCharIds.has(id)) {
      if (options.strictReferences) {
        throw new Error(`Yinelenen karakter kimliği tespit edildi: ${id} (${options.sceneId}).`);
      }
      let suffix = 2;
      while (seenCharIds.has(`${id}_${suffix}`)) {
        suffix += 1;
      }
      id = `${id}_${suffix}`;
    }
    seenCharIds.add(id);

    const rawStartLoc =
      typeof rawChar.startLocationId === 'string' && rawChar.startLocationId.trim().length > 0
        ? rawChar.startLocationId.trim()
        : null;
    const rawEndLoc =
      typeof rawChar.endLocationId === 'string' && rawChar.endLocationId.trim().length > 0
        ? rawChar.endLocationId.trim()
        : null;

    if (options.strictReferences) {
      if (rawStartLoc && !validLocationIds.has(rawStartLoc)) {
        throw new Error(
          `Karakter başlangıç konumu bulunamadı: ${rawStartLoc} (${options.sceneId}/${id}).`,
        );
      }
      if (rawEndLoc && !validLocationIds.has(rawEndLoc)) {
        throw new Error(
          `Karakter bitiş konumu bulunamadı: ${rawEndLoc} (${options.sceneId}/${id}).`,
        );
      }
    }

    const rawName = typeof rawChar.name === 'string' ? rawChar.name : '';
    const boundedName =
      assertStringLength(
        rawName,
        BACKUP_SECURITY_LIMITS.MAX_CHARACTER_NAME_LENGTH,
        `Karakter adı (${id})`,
        options.strictLimits,
      ) ?? rawName;

    result.push({
      id,
      name: boundedName,
      assetId:
        typeof rawChar.assetId === 'string' && rawChar.assetId.trim().length > 0
          ? rawChar.assetId.trim()
          : null,
      effect: rawChar.effect ? normalizeVisualEffectFromUnknown(rawChar.effect) : undefined,
      scale: finiteInt(rawChar.scale, 100, 25, 250),
      startX: finiteInt(rawChar.startX, 25, 0, 100),
      startY: finiteInt(rawChar.startY, 56, 0, 100),
      endX: finiteInt(rawChar.endX, 62, 0, 100),
      endY: finiteInt(rawChar.endY, 56, 0, 100),
      startLocationId: rawStartLoc && validLocationIds.has(rawStartLoc) ? rawStartLoc : null,
      endLocationId: rawEndLoc && validLocationIds.has(rawEndLoc) ? rawEndLoc : null,
      durationMs: finiteInt(rawChar.durationMs, 1200, 100, 15000),
      timingMode: rawChar.timingMode === 'before-dialogue' ? 'before-dialogue' : 'with-scene',
      flipMode:
        rawChar.flipMode === 'normal' || rawChar.flipMode === 'flipped' || rawChar.flipMode === 'auto'
          ? rawChar.flipMode
          : 'auto',
    });
  }

  return result;
}

function breakParentCycles(scenes: SceneItem[], strictReferences = false): void {
  const byId = new Map(scenes.map((s) => [s.id, s]));

  for (const scene of scenes) {
    if (!scene.parentId) continue;

    const visited = new Set<string>([scene.id]);
    let cursor: SceneItem | undefined = byId.get(scene.parentId);

    while (cursor) {
      if (visited.has(cursor.id)) {
        if (strictReferences) {
          throw new Error(`Döngüsel üst sahne (parentId) referansı tespit edildi: ${scene.id}.`);
        }
        // Cycle detected: detach this edge safely so scene tree stays acyclic
        scene.parentId = null;
        break;
      }
      visited.add(cursor.id);
      if (!cursor.parentId) break;
      cursor = byId.get(cursor.parentId);
    }
  }
}

const GENERIC_STORY_UIDS = new Set(['active-project', 'default', 'talebound_default']);

function resolveValidatedStoryUid(
  rawStoryUid: unknown,
  rawProjectId: unknown,
  fallbackStoryUid?: string,
): string {
  const candidates = [rawStoryUid, rawProjectId];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim().slice(0, 64);
    if (
      trimmed.length > 0 &&
      /^[a-zA-Z0-9_-]+$/.test(trimmed) &&
      !GENERIC_STORY_UIDS.has(trimmed.toLowerCase())
    ) {
      return trimmed;
    }
  }
  if (
    typeof fallbackStoryUid === 'string' &&
    fallbackStoryUid.trim().length > 0 &&
    !GENERIC_STORY_UIDS.has(fallbackStoryUid.trim().toLowerCase())
  ) {
    return fallbackStoryUid.trim();
  }
  return createLocalId('story');
}

export function validateProjectSchemaVersion(
  schemaVersion: unknown,
  label = 'Proje şema sürümü',
): void {
  if (schemaVersion === undefined) return;
  if (
    typeof schemaVersion !== 'number' ||
    !Number.isInteger(schemaVersion) ||
    schemaVersion < SUPPORTED_PROJECT_SCHEMA_MIN ||
    schemaVersion > SUPPORTED_PROJECT_SCHEMA_MAX
  ) {
    throw new Error(
      `${label} desteklenmiyor (beklenen: v${SUPPORTED_PROJECT_SCHEMA_MIN}–v${SUPPORTED_PROJECT_SCHEMA_MAX}).`,
    );
  }
}

export interface ValidateProjectOptions {
  strictSchemaVersion?: boolean;
  strictImportLimits?: boolean;
  strictReferences?: boolean;
}

export function validateProject(
  rawInput: unknown,
  options?: ValidateProjectOptions,
): TaleboundProject {
  const strictSchemaVersion = Boolean(options?.strictSchemaVersion);
  const strictLimits = Boolean(options?.strictImportLimits);
  const strictReferences = Boolean(options?.strictReferences);

  if (!isPlainObject(rawInput)) {
    if (strictSchemaVersion || strictLimits || strictReferences) {
      throw new Error('Geçersiz proje nesnesi.');
    }
    return createDefaultProject(detectSystemUiLanguage());
  }

  if (strictSchemaVersion) {
    validateProjectSchemaVersion(rawInput.schemaVersion);
  }

  const raw = rawInput as Partial<TaleboundProject>;
  const uiLang = isValidUiLanguage(raw.uiLanguage)
    ? raw.uiLanguage.trim().toLowerCase()
    : 'tr';
  const defaults = createDefaultProject(uiLang);

  const stepCandidate = raw.currentStep;
  const currentStep =
    stepCandidate === 1 ||
    stepCandidate === 2 ||
    stepCandidate === 3 ||
    stepCandidate === 4 ||
    stepCandidate === 5
      ? stepCandidate
      : 1;

  const rawTheme = isPlainObject(raw.theme) ? (raw.theme as Partial<TaleboundProject['theme']>) : {};
  const genreId = isValidGenreId(rawTheme.genreId) ? rawTheme.genreId : defaults.theme.genreId;
  const genreTemplate = getGenreTemplate(genreId);
  const mergedTheme = {
    genreId,
    fontFamily: sanitizeGameFontFamily(rawTheme.fontFamily, DEFAULT_GAME_FONT_FAMILY),
    dialogueBorderStyle: isValidDialogueBorderStyle(rawTheme.dialogueBorderStyle)
      ? rawTheme.dialogueBorderStyle
      : DEFAULT_DIALOGUE_BORDER_STYLE,
    dialogueBgColor: normalizeThemeHexColor(
      rawTheme.dialogueBgColor,
      genreTemplate.theme.dialogueBgColor,
    ),
    dialogueOpacity:
      Math.round(finiteFloat(rawTheme.dialogueOpacity, genreTemplate.theme.dialogueOpacity, 0.1, 1) * 100) /
      100,
    borderColor: normalizeThemeHexColor(rawTheme.borderColor, genreTemplate.theme.borderColor),
    textColor: normalizeThemeHexColor(rawTheme.textColor, genreTemplate.theme.textColor),
    accentColor: normalizeThemeHexColor(rawTheme.accentColor, genreTemplate.theme.accentColor),
    typewriterSound: isValidTypewriterSound(rawTheme.typewriterSound)
      ? rawTheme.typewriterSound
      : genreTemplate.theme.typewriterSound,
    typewriterSpeedMs: clampTypewriterSpeed(
      rawTheme.typewriterSpeedMs,
      genreTemplate.theme.typewriterSpeedMs,
    ),
  };

  const normalizedUiTheme: UiThemeId = isValidUiThemeId(raw.uiTheme)
    ? raw.uiTheme
    : 'dark';
  const normalizedGameLang =
    normalizeLangCode(typeof raw.gameLanguage === 'string' ? raw.gameLanguage : '') || 'tr';

  const seenAdditionalCodes = new Set<string>([normalizedGameLang]);
  const normalizedAdditionalLanguages: CustomGameLanguage[] = [];
  if (Array.isArray(raw.additionalLanguages)) {
    if (
      strictLimits &&
      raw.additionalLanguages.length > BACKUP_SECURITY_LIMITS.MAX_ADDITIONAL_LANGUAGES
    ) {
      throw new Error(
        `Bir projede en fazla ${BACKUP_SECURITY_LIMITS.MAX_ADDITIONAL_LANGUAGES} ek dil tanımlanabilir.`,
      );
    }
    const cappedLangs = strictLimits
      ? raw.additionalLanguages
      : raw.additionalLanguages.slice(0, BACKUP_SECURITY_LIMITS.MAX_ADDITIONAL_LANGUAGES);
    for (const item of cappedLangs) {
      if (!isPlainObject(item)) continue;
      const code = normalizeLangCode(String(item.code ?? ''));
      if (!code || seenAdditionalCodes.has(code)) continue;
      seenAdditionalCodes.add(code);
      normalizedAdditionalLanguages.push({
        code,
        name:
          typeof item.name === 'string' && item.name.trim().length > 0
            ? (assertStringLength(
                item.name.trim(),
                BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
                `Dil adı (${code})`,
                strictLimits,
              ) ?? item.name.trim())
            : code.toUpperCase(),
      });
    }
  }

  const normalizedVolume = finiteInt(raw.audioSettings?.volume, defaults.audioSettings.volume, 0, 100);
  const normalizedLocations = normalizeLocations(raw.locations, strictLimits);
  const validLocationIds = new Set<string>([
    ...BUILTIN_STAGE_LOCATIONS.map((l) => l.id),
    ...normalizedLocations.map((l) => l.id),
  ]);

  const rawMediaSettings = isPlainObject(raw.mediaSettings)
    ? (raw.mediaSettings as Partial<TaleboundProject['mediaSettings']>)
    : {};
  const normalizedMediaSettings = {
    safeOptimizeLargeImages:
      typeof rawMediaSettings.safeOptimizeLargeImages === 'boolean'
        ? rawMediaSettings.safeOptimizeLargeImages
        : defaults.mediaSettings.safeOptimizeLargeImages,
    maxDimensionPx: finiteInt(
      rawMediaSettings.maxDimensionPx,
      defaults.mediaSettings.maxDimensionPx,
      640,
      4096,
    ),
  };

  if (strictReferences && (!Array.isArray(raw.scenes) || raw.scenes.length === 0)) {
    throw new Error('Geçersiz proje: en az bir geçerli sahne gereklidir.');
  }

  // Sanitize scenes: drop null/corrupted entries, deduplicate scene IDs, sanitize numbers
  const rawScenesInput = Array.isArray(raw.scenes) ? raw.scenes : [];
  if (strictLimits && rawScenesInput.length > BACKUP_SECURITY_LIMITS.MAX_SCENES_PER_PROJECT) {
    throw new Error(
      `Bir projede en fazla ${BACKUP_SECURITY_LIMITS.MAX_SCENES_PER_PROJECT} sahne bulunabilir (${rawScenesInput.length} bulundu).`,
    );
  }
  const cappedScenesInput = strictLimits
    ? rawScenesInput
    : rawScenesInput.slice(0, BACKUP_SECURITY_LIMITS.MAX_SCENES_PER_PROJECT);

  const seenSceneIds = new Set<string>();
  const intermediateScenes: SceneItem[] = [];

  for (let i = 0; i < cappedScenesInput.length; i += 1) {
    const rawScene = cappedScenesInput[i];
    if (!isPlainObject(rawScene)) {
      if (strictReferences) {
        throw new Error(`Geçersiz sahne kaydı tespit edildi (sıra #${i + 1}).`);
      }
      continue;
    }

    const rawSceneId = typeof rawScene.id === 'string' ? rawScene.id.trim() : '';
    if (strictReferences && !rawSceneId) {
      throw new Error(`Sahne kimliği (id) eksik (sıra #${i + 1}).`);
    }
    let id = rawSceneId || `scene_migrated_${i + 1}`;
    if (seenSceneIds.has(id)) {
      if (strictReferences) {
        throw new Error(`Yinelenen sahne kimliği tespit edildi: ${id}.`);
      }
      let suffix = 2;
      while (seenSceneIds.has(`${id}_dup_${suffix}`)) {
        suffix += 1;
      }
      id = `${id}_dup_${suffix}`;
    }
    seenSceneIds.add(id);

    const rawPos = isPlainObject(rawScene.nodePosition)
      ? (rawScene.nodePosition as {x?: unknown; y?: unknown})
      : null;
    const nodePosition =
      rawPos &&
      typeof rawPos.x === 'number' &&
      Number.isFinite(rawPos.x) &&
      typeof rawPos.y === 'number' &&
      Number.isFinite(rawPos.y)
        ? {
            x: finiteInt(rawPos.x, 28, 0, 10000),
            y: finiteInt(rawPos.y, 28, 0, 10000),
          }
        : undefined;

    const rawTitle = typeof rawScene.title === 'string' ? rawScene.title : '';
    const boundedTitle =
      assertStringLength(
        rawTitle,
        BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
        `Sahne başlığı (${id})`,
        strictLimits,
      ) ?? rawTitle;
    const boundedSpeaker =
      assertStringLength(
        rawScene.speakerName,
        BACKUP_SECURITY_LIMITS.MAX_SPEAKER_NAME_LENGTH,
        `Konuşmacı adı (${id})`,
        strictLimits,
      ) ?? '';
    const boundedDialogue =
      assertStringLength(
        rawScene.dialogueText,
        BACKUP_SECURITY_LIMITS.MAX_DIALOGUE_TEXT_LENGTH,
        `Sahne diyalog metni (${id})`,
        strictLimits,
      ) ?? '';

    intermediateScenes.push({
      id,
      title: boundedTitle,
      speakerName: boundedSpeaker,
      dialogueText: boundedDialogue,
      translations: normalizeSceneTranslations(rawScene.translations, strictLimits),
      backgroundAssetId:
        typeof rawScene.backgroundAssetId === 'string' && rawScene.backgroundAssetId.trim().length > 0
          ? rawScene.backgroundAssetId.trim()
          : null,
      backgroundEffect: rawScene.backgroundEffect
        ? normalizeVisualEffectFromUnknown(rawScene.backgroundEffect)
        : undefined,
      musicMode:
        rawScene.musicMode === 'continue' ||
        rawScene.musicMode === 'mute' ||
        rawScene.musicMode === 'custom'
          ? rawScene.musicMode
          : 'continue',
      musicAssetId:
        typeof rawScene.musicAssetId === 'string' && rawScene.musicAssetId.trim().length > 0
          ? rawScene.musicAssetId.trim()
          : null,
      typewriterMode: rawScene.typewriterMode === 'custom' ? 'custom' : 'default',
      typewriterSound: isValidTypewriterSound(rawScene.typewriterSound)
        ? rawScene.typewriterSound
        : undefined,
      typewriterSpeedMs:
        typeof rawScene.typewriterSpeedMs === 'number' && Number.isFinite(rawScene.typewriterSpeedMs)
          ? clampTypewriterSpeed(rawScene.typewriterSpeedMs, mergedTheme.typewriterSpeedMs)
          : undefined,
      parentId:
        typeof rawScene.parentId === 'string' && rawScene.parentId.trim().length > 0
          ? rawScene.parentId.trim()
          : null,
      nextSceneId:
        typeof rawScene.nextSceneId === 'string' && rawScene.nextSceneId.trim().length > 0
          ? rawScene.nextSceneId.trim()
          : null,
      choices: normalizeSceneChoices(rawScene.choices, {
        strictLimits,
        strictReferences,
        sceneId: id,
      }),
      variableEffects: normalizeSceneVariableEffects(rawScene.variableEffects),
      nodePosition,
      characters: sanitizeCharacters(rawScene.characters, validLocationIds, {
        strictLimits,
        strictReferences,
        sceneId: id,
      }),
    });
  }

  const sanitizedScenes =
    intermediateScenes.length > 0 ? intermediateScenes : defaults.scenes;
  const validSceneIds = new Set(sanitizedScenes.map((s) => s.id));

  // Verify or clean dead/self references in parentId, nextSceneId, and choices[].targetSceneId
  for (const scene of sanitizedScenes) {
    if (scene.parentId && (!validSceneIds.has(scene.parentId) || scene.parentId === scene.id)) {
      if (strictReferences) {
        throw new Error(
          `Geçersiz üst sahne referansı (parentId: ${scene.parentId}) tespit edildi (${scene.id}).`,
        );
      }
      scene.parentId = null;
    }
    if (
      scene.nextSceneId &&
      scene.nextSceneId !== '__end__' &&
      (!validSceneIds.has(scene.nextSceneId) || scene.nextSceneId === scene.id)
    ) {
      if (strictReferences) {
        throw new Error(
          `Geçersiz sonraki sahne referansı (nextSceneId: ${scene.nextSceneId}) tespit edildi (${scene.id}).`,
        );
      }
      scene.nextSceneId = null;
    }
    if (scene.choices) {
      scene.choices = scene.choices.map((ch) => {
        if (!ch.targetSceneId || ch.targetSceneId === '__end__') return ch;
        if (!validSceneIds.has(ch.targetSceneId)) {
          if (strictReferences) {
            throw new Error(
              `Geçersiz seçenek hedef sahnesi (${ch.targetSceneId}) tespit edildi (${scene.id}/${ch.id}).`,
            );
          }
          return {...ch, targetSceneId: null};
        }
        return ch;
      });
    }
  }

  // Break or reject circular parentId chains
  breakParentCycles(sanitizedScenes, strictReferences);

  if (
    strictReferences &&
    typeof raw.selectedSceneId === 'string' &&
    raw.selectedSceneId.trim().length > 0 &&
    !validSceneIds.has(raw.selectedSceneId)
  ) {
    throw new Error(`Geçersiz seçili sahne referansı (selectedSceneId: ${raw.selectedSceneId}).`);
  }

  const selectedSceneId =
    typeof raw.selectedSceneId === 'string' && validSceneIds.has(raw.selectedSceneId)
      ? raw.selectedSceneId
      : (sanitizedScenes[0]?.id ?? null);

  const rawMenu = isPlainObject(raw.mainMenu) ? (raw.mainMenu as Partial<TaleboundProject['mainMenu']>) : undefined;

  const createdAt =
    typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) && raw.createdAt > 0
      ? raw.createdAt
      : defaults.createdAt;
  const updatedAt =
    typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) && raw.updatedAt > 0
      ? raw.updatedAt
      : defaults.updatedAt;
  const revision = normalizeProjectRevision(raw.revision, 1);
  const storyUid = resolveValidatedStoryUid(raw.storyUid, raw.projectId, defaults.storyUid);

  return {
    ...defaults,
    schemaVersion: 2,
    revision,
    projectId: ACTIVE_PROJECT_ID,
    storyUid,
    uiLanguage: uiLang,
    uiTheme: normalizedUiTheme,
    gameLanguage: normalizedGameLang,
    additionalLanguages: normalizedAdditionalLanguages,
    languageSwitcherLayout:
      raw.languageSwitcherLayout === 'dropdown' ? 'dropdown' : 'buttons',
    audioSettings: {
      muted: Boolean(raw.audioSettings?.muted),
      volume: normalizedVolume,
    },
    resolution: isValidResolutionId(raw.resolution) ? raw.resolution : DEFAULT_RESOLUTION_ID,
    currentStep,
    theme: mergedTheme,
    mainMenu: {
      ...defaults.mainMenu,
      ...(rawMenu ?? {}),
      gameTitle:
        typeof rawMenu?.gameTitle === 'string'
          ? (assertStringLength(
              rawMenu.gameTitle,
              BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
              'Oyun başlığı',
              strictLimits,
            ) ?? rawMenu.gameTitle)
          : defaults.mainMenu.gameTitle,
      gameSubtitle:
        typeof rawMenu?.gameSubtitle === 'string'
          ? (assertStringLength(
              rawMenu.gameSubtitle,
              BACKUP_SECURITY_LIMITS.MAX_DIALOGUE_TEXT_LENGTH,
              'Oyun alt başlığı',
              strictLimits,
            ) ?? rawMenu.gameSubtitle)
          : defaults.mainMenu.gameSubtitle,
      backgroundAssetId:
        typeof rawMenu?.backgroundAssetId === 'string' && rawMenu.backgroundAssetId.trim().length > 0
          ? rawMenu.backgroundAssetId.trim()
          : null,
      musicAssetId:
        typeof rawMenu?.musicAssetId === 'string' && rawMenu.musicAssetId.trim().length > 0
          ? rawMenu.musicAssetId.trim()
          : null,
      startButtonText:
        typeof rawMenu?.startButtonText === 'string'
          ? (assertStringLength(
              rawMenu.startButtonText,
              BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
              'Başla düğmesi metni',
              strictLimits,
            ) ?? rawMenu.startButtonText)
          : defaults.mainMenu.startButtonText,
      introAssetId:
        typeof rawMenu?.introAssetId === 'string' && rawMenu.introAssetId.trim().length > 0
          ? rawMenu.introAssetId.trim()
          : null,
      introDurationSec: clampDevIntroDurationSec(rawMenu?.introDurationSec),
      buttonAlign: isValidMenuButtonAlign(rawMenu?.buttonAlign)
        ? rawMenu.buttonAlign
        : DEFAULT_MENU_BUTTON_ALIGN,
      buttonBorderStyle: isValidMenuButtonBorderStyle(rawMenu?.buttonBorderStyle)
        ? rawMenu.buttonBorderStyle
        : DEFAULT_MENU_BUTTON_BORDER_STYLE,
      buttonBorderWidth: clampMenuButtonBorderWidth(rawMenu?.buttonBorderWidth),
      buttonBorderRadius: clampMenuButtonBorderRadius(rawMenu?.buttonBorderRadius),
      buttonBgColor: normalizeMenuHexColor(rawMenu?.buttonBgColor),
      buttonTextColor: normalizeMenuHexColor(rawMenu?.buttonTextColor),
      buttonBorderColor: normalizeMenuHexColor(rawMenu?.buttonBorderColor),
      buttonHoverBgColor: normalizeMenuHexColor(rawMenu?.buttonHoverBgColor),
      buttonHoverTextColor: normalizeMenuHexColor(rawMenu?.buttonHoverTextColor),
      buttonHoverBorderColor: normalizeMenuHexColor(rawMenu?.buttonHoverBorderColor),
      showSettingsButton:
        typeof rawMenu?.showSettingsButton === 'boolean'
          ? rawMenu.showSettingsButton
          : defaults.mainMenu.showSettingsButton,
      settingsButtonText:
        typeof rawMenu?.settingsButtonText === 'string' && rawMenu.settingsButtonText.trim().length > 0
          ? (assertStringLength(
              rawMenu.settingsButtonText,
              BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
              'Ayarlar düğmesi metni',
              strictLimits,
            ) ?? rawMenu.settingsButtonText)
          : defaults.mainMenu.settingsButtonText,
      showCreditsButton:
        typeof rawMenu?.showCreditsButton === 'boolean'
          ? rawMenu.showCreditsButton
          : defaults.mainMenu.showCreditsButton,
      creditsButtonText:
        typeof rawMenu?.creditsButtonText === 'string' && rawMenu.creditsButtonText.trim().length > 0
          ? (assertStringLength(
              rawMenu.creditsButtonText,
              BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
              'Emeği geçenler düğmesi metni',
              strictLimits,
            ) ?? rawMenu.creditsButtonText)
          : defaults.mainMenu.creditsButtonText,
      creditsTitle:
        typeof rawMenu?.creditsTitle === 'string'
          ? (assertStringLength(
              rawMenu.creditsTitle,
              BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
              'Emeği geçenler başlığı',
              strictLimits,
            ) ?? rawMenu.creditsTitle)
          : defaults.mainMenu.creditsTitle,
      creditsAuthorLabel:
        typeof rawMenu?.creditsAuthorLabel === 'string'
          ? (assertStringLength(
              rawMenu.creditsAuthorLabel,
              BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
              'Emeği geçenler yazar etiketi',
              strictLimits,
            ) ?? rawMenu.creditsAuthorLabel)
          : defaults.mainMenu.creditsAuthorLabel,
      creditsAuthorText:
        typeof rawMenu?.creditsAuthorText === 'string'
          ? (assertStringLength(
              rawMenu.creditsAuthorText,
              BACKUP_SECURITY_LIMITS.MAX_DIALOGUE_TEXT_LENGTH,
              'Emeği geçenler yazar metni',
              strictLimits,
            ) ?? rawMenu.creditsAuthorText)
          : defaults.mainMenu.creditsAuthorText,
      creditsMediaLabel:
        typeof rawMenu?.creditsMediaLabel === 'string'
          ? (assertStringLength(
              rawMenu.creditsMediaLabel,
              BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
              'Emeği geçenler medya etiketi',
              strictLimits,
            ) ?? rawMenu.creditsMediaLabel)
          : defaults.mainMenu.creditsMediaLabel,
      creditsMediaText:
        typeof rawMenu?.creditsMediaText === 'string'
          ? (assertStringLength(
              rawMenu.creditsMediaText,
              BACKUP_SECURITY_LIMITS.MAX_DIALOGUE_TEXT_LENGTH,
              'Emeği geçenler medya metni',
              strictLimits,
            ) ?? rawMenu.creditsMediaText)
          : defaults.mainMenu.creditsMediaText,
      creditsThanksLabel:
        typeof rawMenu?.creditsThanksLabel === 'string'
          ? (assertStringLength(
              rawMenu.creditsThanksLabel,
              BACKUP_SECURITY_LIMITS.MAX_TITLE_LENGTH,
              'Emeği geçenler teşekkür etiketi',
              strictLimits,
            ) ?? rawMenu.creditsThanksLabel)
          : defaults.mainMenu.creditsThanksLabel,
      creditsThanksText:
        typeof rawMenu?.creditsThanksText === 'string'
          ? (assertStringLength(
              rawMenu.creditsThanksText,
              BACKUP_SECURITY_LIMITS.MAX_DIALOGUE_TEXT_LENGTH,
              'Emeği geçenler teşekkür metni',
              strictLimits,
            ) ?? rawMenu.creditsThanksText)
          : defaults.mainMenu.creditsThanksText,
      creditsExtraText:
        typeof rawMenu?.creditsExtraText === 'string'
          ? (assertStringLength(
              rawMenu.creditsExtraText,
              BACKUP_SECURITY_LIMITS.MAX_DIALOGUE_TEXT_LENGTH,
              'Emeği geçenler ek metni',
              strictLimits,
            ) ?? rawMenu.creditsExtraText)
          : defaults.mainMenu.creditsExtraText,
      translations: normalizeMenuTranslations(rawMenu?.translations, strictLimits),
      logoAssetId:
        typeof rawMenu?.logoAssetId === 'string' && rawMenu.logoAssetId.trim().length > 0
          ? rawMenu.logoAssetId.trim()
          : null,
      showContinueButton:
        typeof rawMenu?.showContinueButton === 'boolean' ? rawMenu.showContinueButton : undefined,
      continueButtonText:
        typeof rawMenu?.continueButtonText === 'string' ? rawMenu.continueButtonText.slice(0, 80) : undefined,
      showNewGameButton:
        typeof rawMenu?.showNewGameButton === 'boolean' ? rawMenu.showNewGameButton : undefined,
      newGameButtonText:
        typeof rawMenu?.newGameButtonText === 'string' ? rawMenu.newGameButtonText.slice(0, 80) : undefined,
      showLoadButton:
        typeof rawMenu?.showLoadButton === 'boolean' ? rawMenu.showLoadButton : undefined,
      loadButtonText:
        typeof rawMenu?.loadButtonText === 'string' ? rawMenu.loadButtonText.slice(0, 80) : undefined,
      saveButtonText:
        typeof rawMenu?.saveButtonText === 'string' ? rawMenu.saveButtonText.slice(0, 80) : undefined,
      showGalleryButton:
        typeof rawMenu?.showGalleryButton === 'boolean' ? rawMenu.showGalleryButton : undefined,
      galleryButtonText:
        typeof rawMenu?.galleryButtonText === 'string' ? rawMenu.galleryButtonText.slice(0, 80) : undefined,
      showExitButton:
        typeof rawMenu?.showExitButton === 'boolean' ? rawMenu.showExitButton : undefined,
      exitButtonText:
        typeof rawMenu?.exitButtonText === 'string' ? rawMenu.exitButtonText.slice(0, 80) : undefined,
      autoSaveEnabled:
        typeof rawMenu?.autoSaveEnabled === 'boolean' ? rawMenu.autoSaveEnabled : true,
      menuLayout: rawMenu?.menuLayout ? sanitizeMenuLayout(rawMenu.menuLayout) : undefined,
      backgroundEffect: rawMenu?.backgroundEffect
        ? normalizeVisualEffect(rawMenu.backgroundEffect)
        : undefined,
    },
    scenes: sanitizedScenes,
    selectedSceneId,
    mediaSettings: normalizedMediaSettings,
    mediaFolders: (() => {
      const folderSet = new Set<string>(DEFAULT_MEDIA_FOLDERS);
      if (Array.isArray(raw.mediaFolders)) {
        for (const f of raw.mediaFolders) {
          if (typeof f === 'string' && f.trim()) folderSet.add(normalizeVirtualFolderPath(f));
        }
      }
      return Array.from(folderSet);
    })(),
    assetFolders: (() => {
      const map: Record<string, string> = {};
      if (isPlainObject(raw.assetFolders)) {
        for (const [k, v] of Object.entries(raw.assetFolders)) {
          if (isSafeRecordKey(k) && typeof v === 'string' && v.trim()) {
            map[k] = normalizeVirtualFolderPath(v);
          }
        }
      }
      return map;
    })(),
    locations: normalizedLocations,
    preferredExportMode:
      raw.preferredExportMode === 'zip-package' ||
      raw.preferredExportMode === 'single-html' ||
      raw.preferredExportMode === 'pwa-package'
        ? raw.preferredExportMode
        : defaults.preferredExportMode,
    aboutProfile: normalizeAboutProfile(raw.aboutProfile, uiLang),
    ...(raw.appIdentity !== undefined
      ? {
          appIdentity: sanitizeAppIdentity(raw.appIdentity, {
            mainMenu: {
              ...defaults.mainMenu,
              ...(rawMenu ?? {}),
            },
            theme: mergedTheme,
          }),
        }
      : {}),
    ...(raw.pwaConfig !== undefined
      ? {
          pwaConfig: sanitizePwaExportConfig(raw.pwaConfig, {
            projectId: ACTIVE_PROJECT_ID,
            storyUid,
            appIdentity:
              raw.appIdentity !== undefined
                ? sanitizeAppIdentity(raw.appIdentity, {
                    mainMenu: {
                      ...defaults.mainMenu,
                      ...(rawMenu ?? {}),
                    },
                    theme: mergedTheme,
                  })
                : undefined,
            mainMenu: {
              ...defaults.mainMenu,
              ...(rawMenu ?? {}),
            },
          }),
        }
      : {}),
    stage2Prepared: true,
    stage3Prepared: true,
    createdAt,
    updatedAt,
  };
}

export interface MissingAssetIssue {
  assetId: string;
  locationKind:
    | 'menu-bg'
    | 'menu-intro'
    | 'menu-music'
    | 'scene-bg'
    | 'scene-music'
    | 'character-sprite';
  sceneId?: string;
  sceneIndex?: number;
  sceneTitle?: string;
  characterName?: string;
}

export interface UnlinkedChoiceIssue {
  sceneId: string;
  sceneIndex: number;
  sceneTitle: string;
  choiceId: string;
  choiceIndex: number;
  choiceLabel: string;
  reason: 'unset' | 'dead-target';
  deadTargetId?: string;
}

export interface DeadNextSceneIssue {
  sceneId: string;
  sceneIndex: number;
  sceneTitle: string;
  deadTargetId: string;
}

export interface EmptyDialogueIssue {
  sceneId: string;
  sceneIndex: number;
  sceneTitle: string;
}

export interface EmptyCustomAudioIssue {
  sceneId: string;
  sceneIndex: number;
  sceneTitle: string;
}

export interface ExportValidationReport {
  missingAssets: MissingAssetIssue[];
  unlinkedChoices: UnlinkedChoiceIssue[];
  deadNextScenes: DeadNextSceneIssue[];
  emptyDialogues: EmptyDialogueIssue[];
  emptyCustomAudio: EmptyCustomAudioIssue[];
  totalWarnings: number;
  hasIssues: boolean;
}

export function analyzeProjectForExport(
  project: TaleboundProject,
  availableAssetIds: Iterable<string>,
): ExportValidationReport {
  const assetIdSet = availableAssetIds instanceof Set ? availableAssetIds : new Set(availableAssetIds);
  const validSceneIds = new Set(project.scenes.map((s) => s.id));

  const missingAssets: MissingAssetIssue[] = [];
  const unlinkedChoices: UnlinkedChoiceIssue[] = [];
  const deadNextScenes: DeadNextSceneIssue[] = [];
  const emptyDialogues: EmptyDialogueIssue[] = [];
  const emptyCustomAudio: EmptyCustomAudioIssue[] = [];

  if (project.mainMenu.backgroundAssetId && !assetIdSet.has(project.mainMenu.backgroundAssetId)) {
    missingAssets.push({
      assetId: project.mainMenu.backgroundAssetId,
      locationKind: 'menu-bg',
    });
  }
  if (project.mainMenu.introAssetId && !assetIdSet.has(project.mainMenu.introAssetId)) {
    missingAssets.push({
      assetId: project.mainMenu.introAssetId,
      locationKind: 'menu-intro',
    });
  }
  if (project.mainMenu.musicAssetId && !assetIdSet.has(project.mainMenu.musicAssetId)) {
    missingAssets.push({
      assetId: project.mainMenu.musicAssetId,
      locationKind: 'menu-music',
    });
  }

  project.scenes.forEach((scene, sceneIndex) => {
    const sceneTitle = scene.title.trim();

    if (scene.backgroundAssetId && !assetIdSet.has(scene.backgroundAssetId)) {
      missingAssets.push({
        assetId: scene.backgroundAssetId,
        locationKind: 'scene-bg',
        sceneId: scene.id,
        sceneIndex,
        sceneTitle,
      });
    }

    if (scene.musicMode === 'custom') {
      if (!scene.musicAssetId) {
        emptyCustomAudio.push({
          sceneId: scene.id,
          sceneIndex,
          sceneTitle,
        });
      } else if (!assetIdSet.has(scene.musicAssetId)) {
        missingAssets.push({
          assetId: scene.musicAssetId,
          locationKind: 'scene-music',
          sceneId: scene.id,
          sceneIndex,
          sceneTitle,
        });
      }
    }

    for (const ch of scene.characters) {
      if (ch.assetId && !assetIdSet.has(ch.assetId)) {
        missingAssets.push({
          assetId: ch.assetId,
          locationKind: 'character-sprite',
          sceneId: scene.id,
          sceneIndex,
          sceneTitle,
          characterName: ch.name.trim(),
        });
      }
    }

    if (!scene.dialogueText || scene.dialogueText.trim().length === 0) {
      emptyDialogues.push({
        sceneId: scene.id,
        sceneIndex,
        sceneTitle,
      });
    }

    if (
      scene.nextSceneId &&
      scene.nextSceneId !== '__end__' &&
      (!validSceneIds.has(scene.nextSceneId) || scene.nextSceneId === scene.id)
    ) {
      deadNextScenes.push({
        sceneId: scene.id,
        sceneIndex,
        sceneTitle,
        deadTargetId: scene.nextSceneId,
      });
    }

    (scene.choices ?? []).forEach((choice, choiceIndex) => {
      if (!choice.targetSceneId) {
        unlinkedChoices.push({
          sceneId: scene.id,
          sceneIndex,
          sceneTitle,
          choiceId: choice.id,
          choiceIndex,
          choiceLabel: choice.label.trim(),
          reason: 'unset',
        });
      } else if (choice.targetSceneId !== '__end__' && !validSceneIds.has(choice.targetSceneId)) {
        unlinkedChoices.push({
          sceneId: scene.id,
          sceneIndex,
          sceneTitle,
          choiceId: choice.id,
          choiceIndex,
          choiceLabel: choice.label.trim(),
          reason: 'dead-target',
          deadTargetId: choice.targetSceneId,
        });
      }
    });
  });

  const totalWarnings =
    missingAssets.length +
    unlinkedChoices.length +
    deadNextScenes.length +
    emptyDialogues.length +
    emptyCustomAudio.length;

  return {
    missingAssets,
    unlinkedChoices,
    deadNextScenes,
    emptyDialogues,
    emptyCustomAudio,
    totalWarnings,
    hasIssues: totalWarnings > 0,
  };
}
