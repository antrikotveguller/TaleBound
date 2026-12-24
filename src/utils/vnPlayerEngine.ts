import type {
  SceneChoice,
  SceneVariableCondition,
  SceneVariableEffect,
  StoryVariableValue,
} from '../types/project';

export type VnTextSpeedPreset = 'scene' | 'slow' | 'medium' | 'fast' | 'instant';

export const VN_TEXT_SPEED_MS: Record<Exclude<VnTextSpeedPreset, 'scene'>, number> = {
  slow: 52,
  medium: 34,
  fast: 16,
  instant: 0,
};

export const VN_POST_COMPLETE_GUARD_MS = 180;
export const VN_SAVE_SLOTS = 6;
export const VN_MAX_DIALOGUE_LOG = 200;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isSafeVariableKey(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= 64 && !FORBIDDEN_KEYS.has(trimmed);
}

export function sanitizeVariablesRecord(
  raw: unknown,
): Record<string, StoryVariableValue> {
  const out: Record<string, StoryVariableValue> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isSafeVariableKey(k)) continue;
    if (
      typeof v === 'string' ||
      typeof v === 'boolean' ||
      (typeof v === 'number' && Number.isFinite(v))
    ) {
      out[k.trim()] = v;
    }
  }
  return out;
}

export function evaluateVariableCondition(
  variables: Record<string, StoryVariableValue>,
  condition?: SceneVariableCondition | null,
): boolean {
  if (!condition || !isSafeVariableKey(condition.variable)) return true;
  const key = condition.variable.trim();
  const actual = Object.prototype.hasOwnProperty.call(variables, key)
    ? variables[key]
    : undefined;

  if (condition.operator === 'truthy') {
    return Boolean(actual);
  }

  const expected = condition.value;
  if (condition.operator === 'eq') {
    if (actual === undefined) return expected === undefined || expected === false || expected === '';
    return String(actual) === String(expected ?? '') || actual === expected;
  }
  if (condition.operator === 'neq') {
    if (actual === undefined) return !(expected === undefined || expected === false || expected === '');
    return String(actual) !== String(expected ?? '') && actual !== expected;
  }

  const actualNum = typeof actual === 'number' ? actual : Number(actual ?? 0);
  const expectedNum = typeof expected === 'number' ? expected : Number(expected ?? 0);
  if (!Number.isFinite(actualNum) || !Number.isFinite(expectedNum)) return false;

  if (condition.operator === 'gt') return actualNum > expectedNum;
  if (condition.operator === 'gte') return actualNum >= expectedNum;
  if (condition.operator === 'lt') return actualNum < expectedNum;
  if (condition.operator === 'lte') return actualNum <= expectedNum;
  return true;
}

export function applyVariableEffects(
  variables: Record<string, StoryVariableValue>,
  effects?: readonly SceneVariableEffect[] | null,
): Record<string, StoryVariableValue> {
  const next = sanitizeVariablesRecord(variables);
  if (!effects || effects.length === 0) return next;

  for (const eff of effects) {
    if (!eff || !isSafeVariableKey(eff.variable)) continue;
    const key = eff.variable.trim();
    if (eff.op === 'clear') {
      delete next[key];
    } else if (eff.op === 'toggle') {
      next[key] = !next[key];
    } else if (eff.op === 'add') {
      const cur = typeof next[key] === 'number' ? (next[key] as number) : Number(next[key] ?? 0);
      const delta = typeof eff.value === 'number' ? eff.value : Number(eff.value ?? 1);
      const safeCur = Number.isFinite(cur) ? cur : 0;
      const safeDelta = Number.isFinite(delta) ? delta : 0;
      next[key] = safeCur + safeDelta;
    } else if (eff.op === 'set') {
      if (
        typeof eff.value === 'string' ||
        typeof eff.value === 'boolean' ||
        (typeof eff.value === 'number' && Number.isFinite(eff.value))
      ) {
        next[key] = eff.value;
      } else {
        next[key] = true;
      }
    }
  }
  return next;
}

export function resolveChoiceText(
  choice: SceneChoice,
  activeLang: string,
  primaryLang: string,
): string {
  if (activeLang !== primaryLang && choice.translations) {
    const tr = choice.translations[activeLang];
    if (typeof tr === 'string' && tr.trim().length > 0) {
      return tr.trim();
    }
  }
  return typeof choice.label === 'string' ? choice.label.trim() : '';
}

/**
 * Only choices with a non-empty resolved label AND satisfied variable condition
 * can ever be presented to the player. Never produces blank/"1" fallback buttons.
 */
export function filterPlayableChoices(
  choices: readonly SceneChoice[] | undefined | null,
  activeLang: string,
  primaryLang: string,
  variables: Record<string, StoryVariableValue>,
): SceneChoice[] {
  if (!Array.isArray(choices) || choices.length === 0) return [];
  const playable: SceneChoice[] = [];
  for (const ch of choices) {
    if (!ch || typeof ch !== 'object') continue;
    const text = resolveChoiceText(ch, activeLang, primaryLang);
    if (text.length === 0) continue;
    if (!evaluateVariableCondition(variables, ch.condition)) continue;
    playable.push(ch);
  }
  return playable;
}

export function resolveTextSpeedMs(
  preset: VnTextSpeedPreset,
  sceneSpeedMs: number,
): number {
  if (preset === 'scene') return Math.max(0, Math.round(sceneSpeedMs));
  return VN_TEXT_SPEED_MS[preset];
}

export interface AdvanceGuardInput {
  isDialogueVisible: boolean;
  isTyping: boolean;
  hasChoices: boolean;
  nowMs: number;
  lastCompletedAtMs: number;
  eventDetail?: number;
  minPostCompleteMs?: number;
}

export type AdvanceGuardDecision = 'ignore' | 'complete' | 'advance';

/**
 * Strictly separates typewriter completion from line/scene advancement and prevents
 * double-click / rapid double-tap from skipping lines.
 */
export function evaluateAdvanceInput(input: AdvanceGuardInput): AdvanceGuardDecision {
  if (!input.isDialogueVisible) return 'ignore';
  if (typeof input.eventDetail === 'number' && input.eventDetail > 1) {
    return 'ignore';
  }
  if (input.isTyping) {
    return 'complete';
  }
  if (input.hasChoices) {
    return 'ignore';
  }
  const guardMs = input.minPostCompleteMs ?? VN_POST_COMPLETE_GUARD_MS;
  if (input.lastCompletedAtMs > 0 && input.nowMs - input.lastCompletedAtMs < guardMs) {
    return 'ignore';
  }
  return 'advance';
}

export interface VnDialogueLogEntry {
  id: string;
  sceneId: string;
  speaker: string;
  text: string;
  choiceTaken?: string;
}

export function appendDialogueLog(
  log: readonly VnDialogueLogEntry[],
  entry: VnDialogueLogEntry,
  maxEntries = VN_MAX_DIALOGUE_LOG,
): VnDialogueLogEntry[] {
  const cleanText = entry.text.trim();
  if (!cleanText && !entry.choiceTaken) return [...log];
  const last = log[log.length - 1];
  if (
    last &&
    last.sceneId === entry.sceneId &&
    last.speaker === entry.speaker &&
    last.text === entry.text &&
    last.choiceTaken === entry.choiceTaken
  ) {
    return [...log];
  }
  const next = [...log, entry];
  return next.length > maxEntries ? next.slice(next.length - maxEntries) : next;
}

/**
 * Restores dialogue log during scene rewind, trimming any forward scenes
 * and clearing stale choiceTaken tags on the restored tail entry.
 */
export function rewindDialogueLog(
  log: readonly VnDialogueLogEntry[],
  targetLength?: number,
): VnDialogueLogEntry[] {
  let sliced: VnDialogueLogEntry[];
  if (typeof targetLength === 'number' && Number.isFinite(targetLength)) {
    sliced = log.slice(0, Math.max(0, Math.floor(targetLength)));
  } else {
    sliced = log.length > 1 ? log.slice(0, -1) : [...log];
  }
  return sliced.map((entry, idx) => {
    if (idx === sliced.length - 1 && entry.choiceTaken !== undefined) {
      const {choiceTaken: _removed, ...rest} = entry;
      return rest;
    }
    return {...entry};
  });
}

export interface VnHistorySnapshot {
  sceneIndex: number;
  audioAssetId: string | null;
  variables: Record<string, StoryVariableValue>;
  dialogueLogLength: number;
}

export const VN_SAVE_FORMAT_VERSION = 1;
export const VN_AUTO_SAVE_SLOT = 0;
export const VN_MAX_SAVE_FILE_BYTES = 512 * 1024;
export const VN_GAME_VERSION_DEFAULT = '1.0.0';

export interface VnSaveSlotData {
  slot: number;
  sceneId: string;
  sceneIndex: number;
  activeAudioId: string | null;
  history: VnHistorySnapshot[];
  dialogueLog: VnDialogueLogEntry[];
  variables: Record<string, StoryVariableValue>;
  excerpt: string;
  speaker: string;
  savedAt: number;
  gameId?: string;
  gameName?: string;
  gameVersion?: string;
  saveName?: string;
  characterSummary?: string;
  dialogueCompleted?: boolean;
  autoSave?: boolean;
  formatVersion?: number;
}

export interface VnSaveFileEnvelope {
  format: 'talebound-vn-save';
  formatVersion: number;
  gameId: string;
  gameName: string;
  gameVersion: string;
  savedAt: number;
  save: VnSaveSlotData;
}

export type VnSaveValidationErrorCode =
  | 'too-large'
  | 'invalid-json'
  | 'invalid-format'
  | 'unsupported-version'
  | 'wrong-game'
  | 'invalid-scene'
  | 'invalid-data';

export type VnSaveImportResult =
  | {ok: true; slotData: VnSaveSlotData; envelope: VnSaveFileEnvelope}
  | {ok: false; errorCode: VnSaveValidationErrorCode; message: string};

export function buildVnGameKey(title: string, firstSceneId: string | undefined): string {
  const raw = `${title || 'talebound'}_${firstSceneId || 's0'}`.toLowerCase();
  let hash = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) + hash + raw.charCodeAt(i)) >>> 0;
  }
  const slug = raw
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  return `${slug || 'game'}_${hash.toString(36)}`;
}

const GENERIC_PROJECT_IDS = new Set(['active-project', 'default', 'talebound_default']);

export function resolveVnGameId(
  project: {
    storyUid?: string;
    projectId?: string;
    mainMenu?: {gameTitle?: string};
    scenes?: readonly {id?: string}[];
  },
  fallbackGameKey?: string,
): string {
  const storyUid = typeof project.storyUid === 'string' ? project.storyUid.trim() : '';
  if (storyUid && !GENERIC_PROJECT_IDS.has(storyUid.toLowerCase())) {
    return storyUid;
  }
  const explicitId = typeof project.projectId === 'string' ? project.projectId.trim() : '';
  if (explicitId && !GENERIC_PROJECT_IDS.has(explicitId.toLowerCase())) {
    return explicitId;
  }
  return (
    fallbackGameKey ||
    buildVnGameKey(project.mainMenu?.gameTitle ?? '', project.scenes?.[0]?.id)
  );
}

export function findAvailableImportSlot(
  slots: Record<number, VnSaveSlotData>,
  preferredSlot?: number,
): number | null {
  if (
    typeof preferredSlot === 'number' &&
    Number.isInteger(preferredSlot) &&
    preferredSlot >= 1 &&
    preferredSlot <= VN_SAVE_SLOTS &&
    !slots[preferredSlot]
  ) {
    return preferredSlot;
  }
  for (let slot = 1; slot <= VN_SAVE_SLOTS; slot += 1) {
    if (!slots[slot]) return slot;
  }
  return null;
}

export function resolveFallbackOverwriteSlot(preferredSlot?: number): number {
  if (
    typeof preferredSlot === 'number' &&
    Number.isInteger(preferredSlot) &&
    preferredSlot >= 1 &&
    preferredSlot <= VN_SAVE_SLOTS
  ) {
    return preferredSlot;
  }
  return 1;
}

export function buildVnSaveStorageKey(gameKey: string): string {
  return `talebound_vn_saves_${gameKey}`;
}

export function buildVnReadStorageKey(gameKey: string): string {
  return `talebound_vn_read_${gameKey}`;
}

export function buildVnPrefsStorageKey(gameKey: string): string {
  return `talebound_vn_prefs_${gameKey}`;
}

export function buildSaveFileName(gameTitle: string, slot: number): string {
  const transliterated = (gameTitle || 'talebound-game')
    .replace(/ğ/gi, 'g')
    .replace(/ü/gi, 'u')
    .replace(/ş/gi, 's')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ö/gi, 'o')
    .replace(/ç/gi, 'c')
    .replace(/ə/gi, 'e')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const baseSlug = transliterated
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const safeSlug = baseSlug || 'talebound-game';
  if (slot === VN_AUTO_SAVE_SLOT) {
    return `${safeSlug}-save-auto.json`;
  }
  const padded = String(Math.max(1, Math.floor(slot))).padStart(3, '0');
  return `${safeSlug}-save-${padded}.json`;
}

export function buildSaveFileEnvelope(
  slotData: VnSaveSlotData,
  gameId: string,
  gameName: string,
  gameVersion = VN_GAME_VERSION_DEFAULT,
): VnSaveFileEnvelope {
  return {
    format: 'talebound-vn-save',
    formatVersion: VN_SAVE_FORMAT_VERSION,
    gameId: gameId || 'talebound_default',
    gameName: (gameName || 'TaleBound Game').slice(0, 120),
    gameVersion: (gameVersion || VN_GAME_VERSION_DEFAULT).slice(0, 32),
    savedAt: typeof slotData.savedAt === 'number' ? slotData.savedAt : Date.now(),
    save: {
      ...slotData,
      formatVersion: VN_SAVE_FORMAT_VERSION,
      gameId: gameId || 'talebound_default',
      gameName: (gameName || 'TaleBound Game').slice(0, 120),
      gameVersion: (gameVersion || VN_GAME_VERSION_DEFAULT).slice(0, 32),
      variables: sanitizeVariablesRecord(slotData.variables),
    },
  };
}

function sanitizeSaveSlotCandidate(
  slot: number,
  candidate: Partial<VnSaveSlotData>,
): VnSaveSlotData | null {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null;
  if (
    typeof candidate.sceneIndex !== 'number' ||
    !Number.isFinite(candidate.sceneIndex) ||
    candidate.sceneIndex < 0
  ) {
    return null;
  }
  return {
    slot,
    sceneId: typeof candidate.sceneId === 'string' ? candidate.sceneId.slice(0, 128) : '',
    sceneIndex: Math.floor(candidate.sceneIndex),
    activeAudioId:
      typeof candidate.activeAudioId === 'string' && candidate.activeAudioId
        ? candidate.activeAudioId.slice(0, 128)
        : null,
    history: Array.isArray(candidate.history)
      ? candidate.history
          .slice(-100)
          .filter((h) => h && typeof h.sceneIndex === 'number' && Number.isFinite(h.sceneIndex))
          .map((h) => ({
            sceneIndex: Math.max(0, Math.floor(h.sceneIndex)),
            audioAssetId:
              typeof h.audioAssetId === 'string' && h.audioAssetId
                ? h.audioAssetId.slice(0, 128)
                : null,
            variables: sanitizeVariablesRecord(h.variables),
            dialogueLogLength:
              typeof h.dialogueLogLength === 'number' && h.dialogueLogLength >= 0
                ? Math.floor(h.dialogueLogLength)
                : 0,
          }))
      : [],
    dialogueLog: Array.isArray(candidate.dialogueLog)
      ? candidate.dialogueLog
          .filter((d) => d && typeof d.text === 'string')
          .slice(-VN_MAX_DIALOGUE_LOG)
          .map((d, idx) => ({
            id: typeof d.id === 'string' ? d.id.slice(0, 128) : `log_${idx}`,
            sceneId: typeof d.sceneId === 'string' ? d.sceneId.slice(0, 128) : '',
            speaker: typeof d.speaker === 'string' ? d.speaker.slice(0, 64) : '',
            text: d.text.slice(0, 4000),
            choiceTaken:
              typeof d.choiceTaken === 'string' ? d.choiceTaken.slice(0, 240) : undefined,
          }))
      : [],
    variables: sanitizeVariablesRecord(candidate.variables),
    excerpt: typeof candidate.excerpt === 'string' ? candidate.excerpt.slice(0, 120) : '',
    speaker: typeof candidate.speaker === 'string' ? candidate.speaker.slice(0, 64) : '',
    savedAt:
      typeof candidate.savedAt === 'number' && Number.isFinite(candidate.savedAt)
        ? candidate.savedAt
        : Date.now(),
    gameId: typeof candidate.gameId === 'string' ? candidate.gameId.slice(0, 128) : undefined,
    gameName: typeof candidate.gameName === 'string' ? candidate.gameName.slice(0, 120) : undefined,
    gameVersion:
      typeof candidate.gameVersion === 'string' ? candidate.gameVersion.slice(0, 32) : undefined,
    saveName: typeof candidate.saveName === 'string' ? candidate.saveName.slice(0, 80) : undefined,
    characterSummary:
      typeof candidate.characterSummary === 'string'
        ? candidate.characterSummary.slice(0, 160)
        : undefined,
    dialogueCompleted:
      typeof candidate.dialogueCompleted === 'boolean' ? candidate.dialogueCompleted : true,
    autoSave: slot === VN_AUTO_SAVE_SLOT || Boolean(candidate.autoSave),
    formatVersion:
      typeof candidate.formatVersion === 'number' ? candidate.formatVersion : VN_SAVE_FORMAT_VERSION,
  };
}

export function validateAndParseSaveFile(
  rawJson: string,
  expectedGameId: string,
  scenes: readonly {id: string}[],
): VnSaveImportResult {
  if (typeof rawJson !== 'string' || rawJson.length === 0) {
    return {ok: false, errorCode: 'invalid-json', message: 'Save file is empty.'};
  }
  if (rawJson.length > VN_MAX_SAVE_FILE_BYTES) {
    return {
      ok: false,
      errorCode: 'too-large',
      message: 'Save file exceeds the 512 KB safety limit.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {ok: false, errorCode: 'invalid-json', message: 'Save file is not valid JSON.'};
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {ok: false, errorCode: 'invalid-format', message: 'Unexpected save file structure.'};
  }

  const env = parsed as Record<string, unknown>;
  if (
    Object.prototype.hasOwnProperty.call(env, '__proto__') ||
    Object.prototype.hasOwnProperty.call(env, 'constructor') ||
    Object.prototype.hasOwnProperty.call(env, 'prototype')
  ) {
    return {ok: false, errorCode: 'invalid-data', message: 'Save file contains forbidden keys.'};
  }

  if (env.format !== 'talebound-vn-save') {
    return {ok: false, errorCode: 'invalid-format', message: 'Not a valid TaleBound save file.'};
  }

  if (typeof env.formatVersion !== 'number' || env.formatVersion > VN_SAVE_FORMAT_VERSION || env.formatVersion < 1) {
    return {
      ok: false,
      errorCode: 'unsupported-version',
      message: 'Unsupported save format version.',
    };
  }

  if (typeof env.gameId !== 'string' || env.gameId.trim() !== expectedGameId.trim()) {
    return {
      ok: false,
      errorCode: 'wrong-game',
      message: 'This save file belongs to a different game.',
    };
  }

  const rawSave = env.save as Partial<VnSaveSlotData> | undefined;
  if (!rawSave || typeof rawSave !== 'object' || Array.isArray(rawSave)) {
    return {ok: false, errorCode: 'invalid-data', message: 'Missing save state payload.'};
  }

  if (
    rawSave.variables !== undefined &&
    (typeof rawSave.variables !== 'object' || rawSave.variables === null || Array.isArray(rawSave.variables))
  ) {
    return {ok: false, errorCode: 'invalid-data', message: 'Invalid story variables payload.'};
  }

  const clean = sanitizeSaveSlotCandidate(
    typeof rawSave.slot === 'number' && rawSave.slot >= 0 && rawSave.slot <= VN_SAVE_SLOTS
      ? Math.floor(rawSave.slot)
      : 1,
    rawSave,
  );
  if (!clean) {
    return {ok: false, errorCode: 'invalid-data', message: 'Corrupted save state fields.'};
  }

  // Validate scene reference
  const matchesSceneId = clean.sceneId
    ? scenes.some((s) => s.id === clean.sceneId)
    : false;
  const matchesSceneIndex = clean.sceneIndex >= 0 && clean.sceneIndex < scenes.length;
  if (
    scenes.length > 0 &&
    ((clean.sceneId && !matchesSceneId) || (!clean.sceneId && !matchesSceneIndex))
  ) {
    return {
      ok: false,
      errorCode: 'invalid-scene',
      message: 'Referenced scene does not exist in this game.',
    };
  }

  const envelope: VnSaveFileEnvelope = {
    format: 'talebound-vn-save',
    formatVersion: env.formatVersion,
    gameId: env.gameId,
    gameName: typeof env.gameName === 'string' ? env.gameName.slice(0, 120) : '',
    gameVersion:
      typeof env.gameVersion === 'string' ? env.gameVersion.slice(0, 32) : VN_GAME_VERSION_DEFAULT,
    savedAt: typeof env.savedAt === 'number' ? env.savedAt : clean.savedAt,
    save: clean,
  };

  return {ok: true, slotData: clean, envelope};
}

export function getLatestSaveSlot(
  slots: Record<number, VnSaveSlotData>,
): VnSaveSlotData | null {
  let latest: VnSaveSlotData | null = null;
  for (const rawKey of Object.keys(slots)) {
    const slotNum = Number(rawKey);
    if (!Number.isInteger(slotNum) || slotNum < 0 || slotNum > VN_SAVE_SLOTS) continue;
    const item = slots[slotNum];
    if (!item || typeof item.savedAt !== 'number') continue;
    if (!latest || item.savedAt > latest.savedAt) {
      latest = item;
    }
  }
  return latest;
}

export function parseVnSaveSlots(rawJson: string | null): Record<number, VnSaveSlotData> {
  const out: Record<number, VnSaveSlotData> = {};
  if (!rawJson) return out;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return out;
    for (let slot = VN_AUTO_SAVE_SLOT; slot <= VN_SAVE_SLOTS; slot += 1) {
      const candidate = parsed[String(slot)] as Partial<VnSaveSlotData> | undefined;
      if (!candidate) continue;
      const clean = sanitizeSaveSlotCandidate(slot, candidate);
      if (clean) out[slot] = clean;
    }
  } catch {
    return out;
  }
  return out;
}
