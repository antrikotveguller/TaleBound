import type JSZip from 'jszip';
import {loadJsZip} from '../utils/loadJsZip';
import {
  AssetKind,
  AssetMeta,
  AssetRecord,
  ProjectBackupBundle,
  ProjectZipBackupManifest,
  SerializedAsset,
  TaleboundProject,
  ZipBackupAssetManifestEntry,
} from '../types/project';
import {ACTIVE_PROJECT_ID, createDefaultProject} from '../data/genreTemplates';
import {
  BACKUP_SECURITY_LIMITS,
  isMimeAllowedForKind,
  verifyBlobMediaSignature,
  verifyMediaMagicBytes,
} from '../utils/backupSecurityConfig';
import {
  blobToDataUrl,
  formatBytesAsMb,
  getMaxAssetBytesForKind,
  inferAudioMimeFromFile,
  inferImageMimeFromFile,
  inspectAudioBeforeStore,
  isSvgOrMarkupFile,
  MEDIA_LIMITS,
  MediaAdvisory,
  mimeTypeToExtension,
  normalizeMimeType,
  processImageBeforeStore,
  replaceExtensionForMime,
} from '../utils/mediaProcessor';
import {
  normalizeProjectRevision,
  validateProject,
  validateProjectSchemaVersion,
} from '../utils/projectValidation';
import {
  computePureJsSha256FromBlob,
  computePureJsSha256FromBytes,
} from '../utils/sha256';
import {runWithIdbWriteLock} from '../utils/tabSync';
import {collectActiveProjectAssetIds, toTurkishSafeSlug} from '../utils/virtualFs';
import {
  createCrc32Hasher,
  isSafeArchiveEntryPath,
  type ValidatedZipEntry,
  validateZipArchiveStructure,
} from '../utils/zipSecurity';

export {blobToDataUrl, computePureJsSha256FromBlob, computePureJsSha256FromBytes};

const DB_NAME = 'talebound_engine_db';
export const IDB_SCHEMA_VERSION = 3;
const DB_VERSION = IDB_SCHEMA_VERSION;
const STORE_PROJECTS = 'projects';
const STORE_ASSETS = 'assets';

export type IndexedDbErrorCode =
  | 'QUOTA_EXCEEDED'
  | 'ABORTED'
  | 'CONSTRAINT'
  | 'VERSION'
  | 'INVALID_STATE'
  | 'BLOCKED'
  | 'CONNECTION_CLOSED'
  | 'UPGRADE_FAILED'
  | 'REVISION_CONFLICT'
  | 'UNKNOWN';

export class RevisionConflictError extends Error {
  readonly expectedRevision?: number;
  readonly actualRevision: number;

  constructor(expectedRevision: number | undefined, actualRevision: number, message?: string) {
    super(
      message ??
        `Veritabanındaki proje başka bir sekmede veya işlemde güncellendi (beklenen revizyon: ${expectedRevision ?? 'yok'}, güncel revizyon: ${actualRevision}). Mevcut veri üzerine yazılmadı.`,
    );
    this.name = 'RevisionConflictError';
    this.expectedRevision = expectedRevision;
    this.actualRevision = actualRevision;
  }
}

export class IndexedDbStorageError extends Error {
  readonly code: IndexedDbErrorCode;
  readonly cause?: unknown;

  constructor(code: IndexedDbErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'IndexedDbStorageError';
    this.code = code;
    this.cause = cause;
  }
}

export function isRevisionConflictError(err: unknown): err is RevisionConflictError {
  if (!err || typeof err !== 'object') return false;
  if (err instanceof RevisionConflictError) return true;
  const candidate = err as {name?: unknown; cause?: unknown};
  if (candidate.name === 'RevisionConflictError') return true;
  if (candidate.cause && candidate.cause !== err) {
    return isRevisionConflictError(candidate.cause);
  }
  return false;
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof IndexedDbStorageError && err.code === 'QUOTA_EXCEEDED') {
    return true;
  }
  if (typeof err === 'object') {
    const record = err as {name?: unknown; code?: unknown; message?: unknown; cause?: unknown};
    if (
      record.name === 'QuotaExceededError' ||
      record.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      record.code === 22 ||
      record.code === 1014
    ) {
      return true;
    }
    if (typeof record.message === 'string' && /quota|storage.*full/i.test(record.message)) {
      return true;
    }
    if (record.cause && record.cause !== err) {
      return isQuotaExceededError(record.cause);
    }
  }
  return false;
}

function getRawErrorName(err: unknown): string {
  if (!err || typeof err !== 'object') return '';
  const name = (err as {name?: unknown}).name;
  return typeof name === 'string' ? name : '';
}

function getRawErrorMessage(err: unknown): string {
  if (!err) return '';
  if (typeof err === 'string') return err;
  if (typeof err === 'object') {
    const msg = (err as {message?: unknown}).message;
    if (typeof msg === 'string') return msg;
  }
  return '';
}

function logIndexedDbErrorInDev(
  context: string,
  code: IndexedDbErrorCode,
  rawError: unknown,
): void {
  const isDev =
    typeof import.meta !== 'undefined' &&
    Boolean((import.meta as {env?: {DEV?: boolean}}).env?.DEV);
  if (!isDev || typeof console === 'undefined' || typeof console.error !== 'function') {
    return;
  }
  const errorName = getRawErrorName(rawError) || 'Error';
  // Log only structural metadata — never project content, dialogue, filenames, or blobs.
  console.error('[TaleBound IDB]', {context, code, errorName});
}

const KNOWN_BROWSER_IDB_ERROR_NAMES: ReadonlySet<string> = new Set([
  'UnknownError',
  'DataError',
  'ReadOnlyError',
  'TransactionInactiveError',
  'DataCloneError',
  'NotFoundError',
  'SecurityError',
]);

export function classifyIndexedDbError(
  err: unknown,
  fallbackContext = 'IndexedDB işlemi',
): {
  code: IndexedDbErrorCode;
  message: string;
  isQuotaExceeded: boolean;
  isRevisionConflict: boolean;
} {
  if (isRevisionConflictError(err)) {
    return {
      code: 'REVISION_CONFLICT',
      message: err.message,
      isQuotaExceeded: false,
      isRevisionConflict: true,
    };
  }

  if (err instanceof IndexedDbStorageError) {
    return {
      code: err.code,
      message: err.message,
      isQuotaExceeded: err.code === 'QUOTA_EXCEEDED',
      isRevisionConflict: err.code === 'REVISION_CONFLICT',
    };
  }

  if (isQuotaExceededError(err)) {
    return {
      code: 'QUOTA_EXCEEDED',
      message:
        'Tarayıcı depolama kotası doldu. Önceki verileriniz korundu; büyük medya dosyalarını silin veya yedek alıp alan açın.',
      isQuotaExceeded: true,
      isRevisionConflict: false,
    };
  }

  const name = getRawErrorName(err);
  const rawMsg = getRawErrorMessage(err);

  if (name === 'AbortError' || /abort/i.test(rawMsg)) {
    return {
      code: 'ABORTED',
      message: `${fallbackContext} iptal edildi. Önceki proje ve medya verileriniz değişmeden korundu.`,
      isQuotaExceeded: false,
      isRevisionConflict: false,
    };
  }

  if (name === 'ConstraintError') {
    return {
      code: 'CONSTRAINT',
      message: `${fallbackContext} sırasında benzersizlik/anahtar çakışması oluştu. Mevcut verileriniz korundu.`,
      isQuotaExceeded: false,
      isRevisionConflict: false,
    };
  }

  if (name === 'VersionError') {
    return {
      code: 'VERSION',
      message:
        'Tarayıcıda kayıtlı veritabanı sürümü mevcut uygulama sürümüyle uyumsuz (VersionError). Lütfen sayfayı yenileyin.',
      isQuotaExceeded: false,
      isRevisionConflict: false,
    };
  }

  if (name === 'InvalidStateError' || /closing|closed/i.test(rawMsg)) {
    return {
      code: 'INVALID_STATE',
      message:
        'Veritabanı bağlantısı beklenmedik şekilde kapandı veya geçersiz durumda. Lütfen işlemi yeniden deneyin.',
      isQuotaExceeded: false,
      isRevisionConflict: false,
    };
  }

  if (name === 'UnknownError') {
    return {
      code: 'UNKNOWN',
      message: `${fallbackContext} tarayıcı depolama katmanındaki bilinmeyen bir hata nedeniyle tamamlanamadı. Mevcut verileriniz korundu.`,
      isQuotaExceeded: false,
      isRevisionConflict: false,
    };
  }

  if (KNOWN_BROWSER_IDB_ERROR_NAMES.has(name) || (typeof DOMException !== 'undefined' && err instanceof DOMException)) {
    return {
      code: 'UNKNOWN',
      message: `${fallbackContext} sırasında beklenmeyen bir depolama hatası oluştu. Mevcut verileriniz korundu.`,
      isQuotaExceeded: false,
      isRevisionConflict: false,
    };
  }

  return {
    code: 'UNKNOWN',
    message: rawMsg || `${fallbackContext} sırasında beklenmeyen bir depolama hatası oluştu.`,
    isQuotaExceeded: false,
    isRevisionConflict: false,
  };
}

function wrapIndexedDbError(err: unknown, fallbackContext: string): Error {
  if (isRevisionConflictError(err)) return err;
  if (err instanceof IndexedDbStorageError) return err;
  const classified = classifyIndexedDbError(err, fallbackContext);
  logIndexedDbErrorInDev(fallbackContext, classified.code, err);
  return new IndexedDbStorageError(classified.code, classified.message, err);
}

let dbPromise: Promise<IDBDatabase> | null = null;
let connectionGeneration = 0;

function safeCloseDatabase(db: IDBDatabase | null | undefined): void {
  if (!db) return;
  try {
    db.close();
  } catch {
    // Ignore close failures during cleanup/teardown
  }
}

export function closeDatabaseConnectionForTests(): void {
  connectionGeneration += 1;
  const pending = dbPromise;
  dbPromise = null;
  if (pending) {
    void pending
      .then((db) => safeCloseDatabase(db))
      .catch(() => {
        // Ignore rejected dbPromise during teardown
      });
  }
}

function applySchemaUpgrade(
  request: IDBOpenDBRequest,
  event: IDBVersionChangeEvent,
  onMigrationFailure: (err: unknown) => void,
): void {
  const db = request.result;
  const upgradeTx = request.transaction;

  if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
    db.createObjectStore(STORE_PROJECTS, {keyPath: 'projectId'});
  }

  if (!db.objectStoreNames.contains(STORE_ASSETS)) {
    const assetStore = db.createObjectStore(STORE_ASSETS, {keyPath: 'assetId'});
    assetStore.createIndex('by_content_hash', 'contentHash', {unique: false});
    assetStore.createIndex('by_source_hash', 'sourceHash', {unique: false});
  } else if (upgradeTx) {
    const assetStore = upgradeTx.objectStore(STORE_ASSETS);
    if (!assetStore.indexNames.contains('by_content_hash')) {
      assetStore.createIndex('by_content_hash', 'contentHash', {unique: false});
    }
    if (!assetStore.indexNames.contains('by_source_hash')) {
      assetStore.createIndex('by_source_hash', 'sourceHash', {unique: false});
    }
  }

  // Non-destructive v1/v2 -> v3 migration: preserve all existing projects and assets,
  // backfilling monotonic revision counter and normalizing schemaVersion without clearing stores.
  if (event.oldVersion > 0 && event.oldVersion < 3 && upgradeTx) {
    const projectStore = upgradeTx.objectStore(STORE_PROJECTS);
    const cursorReq = projectStore.openCursor();
    cursorReq.onerror = () => {
      onMigrationFailure(cursorReq.error);
      try {
        upgradeTx.abort();
      } catch {
        // Ignore secondary abort failure
      }
    };
    cursorReq.onsuccess = () => {
      try {
        const cursor = cursorReq.result;
        if (!cursor) return;
        const existingValue = cursor.value as Partial<TaleboundProject> | undefined;
        if (existingValue && typeof existingValue === 'object') {
          const safeProjectId =
            typeof existingValue.projectId === 'string' && existingValue.projectId.trim()
              ? existingValue.projectId
              : ACTIVE_PROJECT_ID;
          let migrated: TaleboundProject;
          try {
            migrated = {
              ...validateProject(existingValue),
              projectId: safeProjectId,
              revision: normalizeProjectRevision(existingValue.revision, 1),
            };
          } catch (validationErr) {
            console.warn(
              '[TaleBound IDB] Legacy project validation failed during migration; preserving raw snapshot for recovery.',
              validationErr,
            );
            migrated = {
              ...validateProject(null),
              projectId: safeProjectId,
              revision: normalizeProjectRevision(existingValue.revision, 1),
            };
          }
          cursor.update(migrated);
        }
        cursor.continue();
      } catch (err) {
        onMigrationFailure(err);
        try {
          upgradeTx.abort();
        } catch {
          // Ignore secondary abort failure
        }
      }
    };
  }
}

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) {
    return dbPromise;
  }

  const openGeneration = ++connectionGeneration;
  let openPromise: Promise<IDBDatabase> | null = null;

  const clearIfCurrent = () => {
    if (openPromise && dbPromise === openPromise) {
      dbPromise = null;
    }
  };

  openPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let settled = false;
    let upgradeError: IndexedDbStorageError | null = null;
    let request: IDBOpenDBRequest;

    const failOnce = (err: Error) => {
      if (settled) return;
      settled = true;
      clearIfCurrent();
      reject(err);
    };

    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      failOnce(wrapIndexedDbError(err, 'IndexedDB başlatma'));
      return;
    }

    request.onupgradeneeded = (event) => {
      const upgradeTx = request.transaction;
      const recordMigrationFailure = (err: unknown) => {
        clearIfCurrent();
        if (upgradeError) return;
        const quota = isQuotaExceededError(err);
        upgradeError = new IndexedDbStorageError(
          quota ? 'QUOTA_EXCEEDED' : 'UPGRADE_FAILED',
          quota
            ? 'Veritabanı şema yükseltmesi depolama kotası nedeniyle tamamlanamadı. Mevcut verileriniz korundu.'
            : 'Veritabanı şema yükseltmesi başarısız oldu. Mevcut verileriniz korundu.',
          err,
        );
        logIndexedDbErrorInDev('Veritabanı şema yükseltme', upgradeError.code, err);
      };

      if (upgradeTx) {
        upgradeTx.onabort = () => {
          clearIfCurrent();
          if (!upgradeError) {
            const quota = isQuotaExceededError(upgradeTx.error);
            upgradeError = new IndexedDbStorageError(
              quota ? 'QUOTA_EXCEEDED' : 'UPGRADE_FAILED',
              quota
                ? 'Veritabanı şema yükseltmesi depolama kotası nedeniyle tamamlanamadı. Mevcut verileriniz korundu.'
                : 'Veritabanı şema yükseltmesi iptal edildi. Mevcut verileriniz korundu.',
              upgradeTx.error,
            );
            logIndexedDbErrorInDev('Veritabanı şema yükseltme', upgradeError.code, upgradeTx.error);
          }
        };
        upgradeTx.onerror = () => {
          clearIfCurrent();
          if (!upgradeError) {
            const quota = isQuotaExceededError(upgradeTx.error);
            upgradeError = new IndexedDbStorageError(
              quota ? 'QUOTA_EXCEEDED' : 'UPGRADE_FAILED',
              quota
                ? 'Veritabanı şema yükseltmesi depolama kotası nedeniyle tamamlanamadı. Mevcut verileriniz korundu.'
                : 'Veritabanı şeması güncellenirken hata oluştu. Mevcut verileriniz korundu.',
              upgradeTx.error,
            );
            logIndexedDbErrorInDev('Veritabanı şema yükseltme', upgradeError.code, upgradeTx.error);
          }
        };
      }

      try {
        applySchemaUpgrade(request, event, recordMigrationFailure);
      } catch (err) {
        recordMigrationFailure(err);
        try {
          upgradeTx?.abort();
        } catch {
          // Ignore secondary abort failure
        }
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      // Close immediately if this open attempt was already invalidated/rejected (e.g. late onsuccess after onblocked)
      if (settled || openGeneration !== connectionGeneration) {
        safeCloseDatabase(db);
        clearIfCurrent();
        return;
      }

      settled = true;
      db.onversionchange = () => {
        safeCloseDatabase(db);
        clearIfCurrent();
      };
      db.onclose = () => {
        clearIfCurrent();
      };
      resolve(db);
    };

    request.onblocked = () => {
      failOnce(
        new IndexedDbStorageError(
          'BLOCKED',
          'Başka bir TaleBound sekmesi açık. Lütfen diğer sekmeleri kapatıp sayfayı yenileyin.',
        ),
      );
    };

    request.onerror = () => {
      try {
        if (request.readyState === 'done' && request.result) {
          safeCloseDatabase(request.result);
        }
      } catch {
        // Accessing request.result throws on failed open in spec-compliant browsers; safe to ignore
      }
      if (upgradeError) {
        failOnce(upgradeError);
        return;
      }
      failOnce(wrapIndexedDbError(request.error, 'IndexedDB bağlantısı'));
    };
  });

  dbPromise = openPromise;
  return openPromise;
}

async function withDatabase<T>(
  operationName: string,
  fn: (db: IDBDatabase) => Promise<T>,
): Promise<T> {
  const firstPromise = openDatabase();
  let db = await firstPromise;
  try {
    return await fn(db);
  } catch (err) {
    const classified = classifyIndexedDbError(err, operationName);
    if (classified.code === 'INVALID_STATE' || classified.code === 'CONNECTION_CLOSED') {
      if (dbPromise === firstPromise) {
        dbPromise = null;
      }
      safeCloseDatabase(db);
      try {
        db = await openDatabase();
        return await fn(db);
      } catch (retryErr) {
        throw wrapIndexedDbError(retryErr, operationName);
      }
    }
    throw wrapIndexedDbError(err, operationName);
  }
}

function requestToPromise<T>(request: IDBRequest<T>, context = 'IndexedDB isteği'): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(wrapIndexedDbError(request.error, context));
  });
}

function transactionDone(tx: IDBTransaction, context = 'IndexedDB işlemi'): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    tx.oncomplete = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    tx.onerror = () => {
      if (settled) return;
      settled = true;
      reject(wrapIndexedDbError(tx.error, context));
    };
    tx.onabort = () => {
      if (settled) return;
      settled = true;
      if (tx.error) {
        reject(wrapIndexedDbError(tx.error, context));
      } else {
        reject(
          new IndexedDbStorageError(
            'ABORTED',
            `${context} beklenmedik şekilde iptal edildi. Önceki verileriniz korundu.`,
          ),
        );
      }
    };
  });
}

const SUBTLE_HASH_MAX_BYTES = 32 * 1024 * 1024;

export async function computeBlobHash(blob: Blob, _fallbackHint?: string): Promise<string> {
  try {
    if (
      typeof crypto !== 'undefined' &&
      crypto.subtle &&
      blob.size <= SUBTLE_HASH_MAX_BYTES
    ) {
      const buffer = await blob.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      const bytes = new Uint8Array(digest);
      return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fall through to pure-JS incremental full-blob SHA-256
  }

  return computePureJsSha256FromBlob(blob);
}

export {validateProject};

export function normalizeProjectData(raw: Partial<TaleboundProject> | null | undefined): TaleboundProject {
  return validateProject(raw);
}

export interface SaveProjectOptions {
  expectedRevision?: number;
  forceOverwrite?: boolean;
}

export async function saveProject(
  project: TaleboundProject,
  options?: SaveProjectOptions,
): Promise<TaleboundProject> {
  // Validate outside the IndexedDB lock and readwrite transaction so invalid payloads
  // never open a transaction and the transaction lifetime stays minimal.
  const validated = validateProject(project);
  return runWithIdbWriteLock(async () => {
    return withDatabase('Proje kaydı', async (db) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      const store = tx.objectStore(STORE_PROJECTS);
      const existing = await requestToPromise<TaleboundProject | undefined>(
        store.get(ACTIVE_PROJECT_ID),
        'Mevcut proje sürümü kontrolü',
      );
      const currentDbRevision = existing ? normalizeProjectRevision(existing.revision, 1) : 0;

      if (!options?.forceOverwrite) {
        if (!existing && options?.expectedRevision !== undefined && options.expectedRevision > 0) {
          try {
            tx.abort();
          } catch {
            // Ignore abort if tx already closing
          }
          throw new RevisionConflictError(
            options.expectedRevision,
            0,
            'Veritabanındaki proje başka bir sekmede silindi veya sıfırlandı. Eski veri sessizce geri yazılmadı.',
          );
        }

        if (existing) {
          const expected =
            options?.expectedRevision !== undefined
              ? options.expectedRevision
              : typeof project.revision === 'number' &&
                  Number.isInteger(project.revision) &&
                  project.revision >= 1
                ? project.revision
                : undefined;
          if (expected === undefined || expected !== currentDbRevision) {
            try {
              tx.abort();
            } catch {
              // Ignore abort if tx already closing
            }
            throw new RevisionConflictError(expected ?? -1, currentDbRevision);
          }
        }
      }

      const nextRevision = currentDbRevision + 1;
      const record: TaleboundProject = {
        ...validated,
        projectId: ACTIVE_PROJECT_ID,
        revision: nextRevision,
        updatedAt: Date.now(),
      };
      try {
        store.put(record);
      } catch (writeErr) {
        try {
          tx.abort();
        } catch {
          // Ignore if tx already closing/aborted
        }
        throw writeErr;
      }
      await transactionDone(tx, 'Proje kaydı');
      return record;
    });
  });
}

export async function loadProject(): Promise<TaleboundProject | null> {
  return withDatabase('Proje yükleme', async (db) => {
    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const store = tx.objectStore(STORE_PROJECTS);
    const done = transactionDone(tx, 'Proje okuma');
    const result = await requestToPromise<TaleboundProject | undefined>(
      store.get(ACTIVE_PROJECT_ID),
      'Proje okuma',
    );
    await done;
    return result ? validateProject(result) : null;
  });
}

/**
 * Reads the active project and all asset metadata inside a single readonly
 * transaction so a concurrent import/reset cannot split project and media state
 * across two inconsistent snapshots.
 */
export async function loadProjectWithAssetMetas(): Promise<{
  project: TaleboundProject | null;
  assetMetas: AssetMeta[];
}> {
  return withDatabase('Proje ve medya yükleme', async (db) => {
    const tx = db.transaction([STORE_PROJECTS, STORE_ASSETS], 'readonly');
    const projectStore = tx.objectStore(STORE_PROJECTS);
    const assetStore = tx.objectStore(STORE_ASSETS);
    const done = transactionDone(tx, 'Proje ve medya okuma');

    const [rawProject, metas] = await Promise.all([
      requestToPromise<TaleboundProject | undefined>(
        projectStore.get(ACTIVE_PROJECT_ID),
        'Proje okuma',
      ),
      new Promise<AssetMeta[]>((resolve, reject) => {
        const collected: AssetMeta[] = [];
        const req = assetStore.openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) {
            resolve(collected);
            return;
          }
          const {blob: _blob, ...meta} = cursor.value as AssetRecord;
          collected.push(meta);
          cursor.continue();
        };
        req.onerror = () => reject(wrapIndexedDbError(req.error, 'Medya meta listesi okuma'));
      }),
    ]);

    await done;
    return {
      project: rawProject ? validateProject(rawProject) : null,
      assetMetas: metas,
    };
  });
}

export async function findExistingAsset(
  sourceHash: string,
  kind: AssetKind,
): Promise<AssetRecord | null> {
  return withDatabase('Medya arama', async (db) => {
    const tx = db.transaction(STORE_ASSETS, 'readonly');
    const store = tx.objectStore(STORE_ASSETS);
    const done = transactionDone(tx, 'Medya arama');

    const byContentIndex = store.index('by_content_hash');
    const contentMatches = await requestToPromise<AssetRecord[]>(byContentIndex.getAll(sourceHash));
    const contentExact = contentMatches.find((item) => item.kind === kind);
    if (contentExact) {
      await done;
      return contentExact;
    }

    if (store.indexNames.contains('by_source_hash')) {
      const bySourceIndex = store.index('by_source_hash');
      const sourceMatches = await requestToPromise<AssetRecord[]>(bySourceIndex.getAll(sourceHash));
      const sourceExact = sourceMatches.find((item) => item.kind === kind);
      if (sourceExact) {
        await done;
        return sourceExact;
      }
    }

    await done;
    return null;
  });
}

export interface UpsertAssetOptions {
  pixelArt?: boolean;
  safeOptimizeLargeImages?: boolean;
  maxDimensionPx?: number;
  minResolutionWidth?: number;
  minResolutionHeight?: number;
  signal?: AbortSignal;
}

function ensureBlobMimeMatches(blob: Blob, mimeType: string): Blob {
  const normalizedTarget = normalizeMimeType(mimeType);
  const normalizedCurrent = normalizeMimeType(blob.type);
  if (!normalizedTarget || normalizedCurrent === normalizedTarget) {
    return blob;
  }
  return blob.slice(0, blob.size, normalizedTarget);
}

function canReuseExistingSourceAsset(
  existing: AssetRecord,
  kind: AssetKind,
  options?: UpsertAssetOptions,
): boolean {
  if (kind !== 'image') return true;
  const wasOptimizedDerivative = existing.sourceHash !== existing.contentHash;
  if (options?.pixelArt && !existing.pixelArt) {
    return !wasOptimizedDerivative;
  }
  if (!wasOptimizedDerivative) {
    return true;
  }
  if (!options?.safeOptimizeLargeImages) {
    return false;
  }
  if (
    options.minResolutionWidth &&
    existing.width &&
    existing.width < options.minResolutionWidth
  ) {
    return false;
  }
  if (
    options.minResolutionHeight &&
    existing.height &&
    existing.height < options.minResolutionHeight
  ) {
    return false;
  }
  return true;
}

export async function upsertAssetFromFile(
  file: File,
  kind: AssetKind,
  options?: UpsertAssetOptions,
): Promise<{
  asset: AssetMeta;
  deduplicated: boolean;
  advisory?: MediaAdvisory;
}> {
  const maxBytes = getMaxAssetBytesForKind(kind);
  if (file.size === 0) {
    throw new Error('Boş medya dosyası yüklenemez.');
  }
  if (file.size > maxBytes) {
    throw new Error(
      `Tek ${kind === 'audio' ? 'ses' : 'görsel'} dosyası en fazla ${formatBytesAsMb(maxBytes)} MB olabilir.`,
    );
  }
  if (isSvgOrMarkupFile(file)) {
    throw new Error(
      'Güvenlik nedeniyle SVG veya aktif XML/HTML dosyaları medya havuzuna yüklenemez.',
    );
  }

  const initialDeclaredMime =
    kind === 'image' ? inferImageMimeFromFile(file) : inferAudioMimeFromFile(file);
  await verifyBlobMediaSignature(file, initialDeclaredMime, kind, file.name);

  const sourceHash = await computeBlobHash(file);
  const existing = await findExistingAsset(sourceHash, kind);

  if (existing && canReuseExistingSourceAsset(existing, kind, options)) {
    if (kind === 'image' && options?.pixelArt && !existing.pixelArt) {
      const upgraded = await updateAssetRecordMeta(existing.assetId, {pixelArt: true});
      if (upgraded) {
        return {asset: upgraded, deduplicated: true};
      }
    }
    const {blob: _blob, ...meta} = existing;
    return {asset: meta, deduplicated: true};
  }

  let storedBlob: Blob = file;
  let storedMime = initialDeclaredMime;
  let storedFileName = file.name || (kind === 'image' ? 'image.png' : 'audio.mp3');
  let width: number | undefined;
  let height: number | undefined;
  let hasAlpha: boolean | undefined;
  let advisory: MediaAdvisory | undefined;
  const pixelArt = kind === 'image' ? Boolean(options?.pixelArt) : undefined;

  if (options?.signal?.aborted) {
    throw new IndexedDbStorageError('ABORTED', 'Medya yükleme işlemi iptal edildi.');
  }
  if (kind === 'image') {
    const processed = await processImageBeforeStore(file, {
      safeOptimize: Boolean(options?.safeOptimizeLargeImages),
      maxDimensionPx: options?.maxDimensionPx ?? 1920,
      minResolutionWidth: options?.minResolutionWidth,
      minResolutionHeight: options?.minResolutionHeight,
      isPixelArt: Boolean(options?.pixelArt),
      signal: options?.signal,
    });
    storedMime = normalizeMimeType(processed.mimeType) || storedMime;
    storedBlob = ensureBlobMimeMatches(processed.blob, storedMime);
    width = processed.width;
    height = processed.height;
    hasAlpha = processed.hasAlpha;
    advisory = processed.advisory;
    if (processed.wasOptimized || !storedFileName.includes('.')) {
      storedFileName = replaceExtensionForMime(storedFileName, storedMime, 'image');
    }
  } else {
    const inspected = inspectAudioBeforeStore(file);
    storedMime = normalizeMimeType(inspected.mimeType) || storedMime;
    storedBlob = ensureBlobMimeMatches(inspected.blob, storedMime);
    advisory = inspected.advisory;
    if (!storedFileName.includes('.')) {
      storedFileName = replaceExtensionForMime(storedFileName, storedMime, 'audio');
    }
  }

  if (storedBlob !== file) {
    await verifyBlobMediaSignature(storedBlob, storedMime, kind, storedFileName);
  }

  const contentHash =
    storedBlob === file ? sourceHash : await computeBlobHash(storedBlob);

  const existingByContent = await findExistingAsset(contentHash, kind);
  if (existingByContent) {
    if (kind === 'image' && options?.pixelArt && !existingByContent.pixelArt) {
      const upgraded = await updateAssetRecordMeta(existingByContent.assetId, {pixelArt: true});
      if (upgraded) {
        return {asset: upgraded, deduplicated: true, advisory};
      }
    }
    const {blob: _blob, ...meta} = existingByContent;
    return {asset: meta, deduplicated: true, advisory};
  }

  const assetId = `asset_${kind}_${contentHash.slice(0, 16)}`;
  const record: AssetRecord = {
    assetId,
    contentHash,
    sourceHash,
    kind,
    fileName: storedFileName,
    mimeType: storedMime,
    size: storedBlob.size,
    width,
    height,
    hasAlpha,
    pixelArt,
    blob: storedBlob,
    createdAt: Date.now(),
  };

  await runWithIdbWriteLock(async () => {
    await withDatabase('Medya kaydı', async (db) => {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      const store = tx.objectStore(STORE_ASSETS);
      const currentCount = await requestToPromise<number>(store.count());
      const alreadyExists = await requestToPromise<AssetRecord | undefined>(store.get(assetId));
      if (!alreadyExists && currentCount >= MEDIA_LIMITS.MAX_ASSETS_PER_PROJECT) {
        try {
          tx.abort();
        } catch {
          // Ignore if already aborted
        }
        throw new Error(
          `Bir projede en fazla ${MEDIA_LIMITS.MAX_ASSETS_PER_PROJECT} medya varlığı saklanabilir.`,
        );
      }
      try {
        store.put(record);
      } catch (writeErr) {
        try {
          tx.abort();
        } catch {
          // Ignore if already aborted
        }
        throw writeErr;
      }
      await transactionDone(tx, 'Medya kaydı');
    });
  });

  const {blob: _blob, ...meta} = record;
  return {asset: meta, deduplicated: false, advisory};
}

export async function updateAssetRecordMeta(
  assetId: string,
  patch: Partial<Pick<AssetRecord, 'pixelArt'>>,
): Promise<AssetMeta | null> {
  return runWithIdbWriteLock(async () => {
    return withDatabase('Medya metaverisi güncelleme', async (db) => {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      const store = tx.objectStore(STORE_ASSETS);
      const existing = await requestToPromise<AssetRecord | undefined>(store.get(assetId));
      if (!existing) {
        await transactionDone(tx, 'Medya metaverisi güncelleme');
        return null;
      }

      const updated: AssetRecord = {
        ...existing,
        ...patch,
      };
      try {
        store.put(updated);
      } catch (writeErr) {
        try {
          tx.abort();
        } catch {
          // Ignore if already aborted
        }
        throw writeErr;
      }
      await transactionDone(tx, 'Medya metaverisi güncelleme');

      const {blob: _blob, ...meta} = updated;
      return meta;
    });
  });
}

export async function getAsset(assetId: string): Promise<AssetRecord | null> {
  return withDatabase('Medya okuma', async (db) => {
    const tx = db.transaction(STORE_ASSETS, 'readonly');
    const done = transactionDone(tx, 'Medya okuma');
    const record = await requestToPromise<AssetRecord | undefined>(
      tx.objectStore(STORE_ASSETS).get(assetId),
    );
    await done;
    return record ?? null;
  });
}

async function readAssetsSnapshotByIds(assetIds: Iterable<string>): Promise<AssetRecord[]> {
  const uniqueIds = Array.from(new Set(assetIds));
  if (uniqueIds.length === 0) return [];
  return withDatabase('Medya anlık görüntüsü okuma', async (db) => {
    const tx = db.transaction(STORE_ASSETS, 'readonly');
    const store = tx.objectStore(STORE_ASSETS);
    const done = transactionDone(tx, 'Medya anlık görüntüsü okuma');
    const results = await Promise.all(
      uniqueIds.map((assetId) =>
        requestToPromise<AssetRecord | undefined>(
          store.get(assetId),
          'Medya anlık görüntüsü okuma',
        ),
      ),
    );
    await done;
    return results.filter((record): record is AssetRecord => Boolean(record));
  });
}

export async function getAllAssets(): Promise<AssetRecord[]> {
  return withDatabase('Medya listesi okuma', async (db) => {
    const tx = db.transaction(STORE_ASSETS, 'readonly');
    const done = transactionDone(tx, 'Medya listesi okuma');
    const items = await requestToPromise<AssetRecord[]>(tx.objectStore(STORE_ASSETS).getAll());
    await done;
    return items ?? [];
  });
}

export async function getAllAssetMetas(): Promise<AssetMeta[]> {
  return withDatabase('Medya meta listesi okuma', async (db) => {
    const tx = db.transaction(STORE_ASSETS, 'readonly');
    const store = tx.objectStore(STORE_ASSETS);
    const done = transactionDone(tx, 'Medya meta listesi okuma');
    const metas = await new Promise<AssetMeta[]>((resolve, reject) => {
      const collected: AssetMeta[] = [];
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          resolve(collected);
          return;
        }
        const {blob: _blob, ...meta} = cursor.value as AssetRecord;
        collected.push(meta);
        cursor.continue();
      };
      req.onerror = () => reject(wrapIndexedDbError(req.error, 'Medya meta listesi okuma'));
    });
    await done;
    return metas;
  });
}

export async function deleteAssetFromDb(assetId: string): Promise<void> {
  return runWithIdbWriteLock(async () => {
    await withDatabase('Medya silme', async (db) => {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      try {
        tx.objectStore(STORE_ASSETS).delete(assetId);
      } catch (writeErr) {
        try {
          tx.abort();
        } catch {
          // Ignore if already aborted
        }
        throw writeErr;
      }
      await transactionDone(tx, 'Medya silme');
    });
  });
}

export async function resetWorkspaceStorage(freshProject?: TaleboundProject): Promise<TaleboundProject> {
  const baseProject = validateProject(freshProject ?? createDefaultProject());
  return runWithIdbWriteLock(async () => {
    return withDatabase('Çalışma alanı sıfırlama', async (db) => {
      const tx = db.transaction([STORE_PROJECTS, STORE_ASSETS], 'readwrite');
      const projectStore = tx.objectStore(STORE_PROJECTS);
      const existing = await requestToPromise<TaleboundProject | undefined>(
        projectStore.get(ACTIVE_PROJECT_ID),
      );
      const nextRevision = existing ? normalizeProjectRevision(existing.revision, 1) + 1 : 1;
      const nextProject: TaleboundProject = {
        ...baseProject,
        projectId: ACTIVE_PROJECT_ID,
        revision: nextRevision,
        updatedAt: Date.now(),
      };
      try {
        tx.objectStore(STORE_ASSETS).clear();
        projectStore.put(nextProject);
      } catch (writeErr) {
        try {
          tx.abort();
        } catch {
          // Ignore if already aborted/finished
        }
        throw writeErr;
      }
      await transactionDone(tx, 'Çalışma alanı sıfırlama');
      return nextProject;
    });
  });
}

export const MAX_IMPORT_ASSET_BYTES = BACKUP_SECURITY_LIMITS.MAX_IMAGE_BYTES;
export const MAX_IMPORT_AUDIO_BYTES = BACKUP_SECURITY_LIMITS.MAX_AUDIO_BYTES;
export const MAX_IMPORT_ASSETS_COUNT = BACKUP_SECURITY_LIMITS.MAX_ASSETS_PER_PROJECT;

const STRICT_DATA_URL_HEADER_RE =
  /^data:([a-zA-Z0-9.+/-]+)(;[a-zA-Z0-9=._-]+)*;base64$/;

class ImportSizeLimitError extends Error {}

function decodeValidatedBase64DataUrl(
  dataUrl: string,
  expectedKind?: AssetKind,
  fallbackMime = '',
  label = '',
): {mimeType: string; bytes: Uint8Array<ArrayBuffer>} {
  if (typeof dataUrl !== 'string') {
    throw new Error('Geçersiz medya veri URL biçimi: metin bekleniyordu.');
  }
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex <= 0 || commaIndex > 512) {
    throw new Error('Geçersiz medya veri URL biçimi: yalnızca base64 data: URL desteklenir.');
  }

  const header = dataUrl.slice(0, commaIndex);
  const match = STRICT_DATA_URL_HEADER_RE.exec(header);
  if (!match) {
    throw new Error(
      'Geçersiz medya veri URL biçimi: data:[mime];base64,... şemasıyla eşleşmiyor.',
    );
  }

  const rawDataMime = match[1].toLowerCase();
  const normalizedDataMime = normalizeMimeType(rawDataMime);
  const base64Body = dataUrl.slice(commaIndex + 1).trim();
  if (!base64Body) {
    throw new Error(
      'Geçersiz medya veri URL biçimi: data:[mime];base64,... şemasıyla eşleşmiyor.',
    );
  }

  if (!isMimeAllowedForKind(rawDataMime, normalizedDataMime, expectedKind)) {
    if (expectedKind && isMimeAllowedForKind(rawDataMime, normalizedDataMime)) {
      throw new Error(
        `Medya türü (${expectedKind}) ile veri URL MIME türü (${rawDataMime}) uyuşmuyor.`,
      );
    }
    throw new Error(`İzin verilmeyen veya desteklenmeyen medya MIME türü: ${rawDataMime}`);
  }

  const rawFallback = fallbackMime ? fallbackMime.split(';')[0].trim().toLowerCase() : '';
  const normFallback = normalizeMimeType(fallbackMime);
  if (rawFallback) {
    if (!isMimeAllowedForKind(rawFallback, normFallback, expectedKind)) {
      throw new Error(
        `İzin verilmeyen veya medya türüyle uyumsuz MIME bilgisi: ${rawFallback}`,
      );
    }
    if (normFallback && normalizedDataMime && normFallback !== normalizedDataMime) {
      throw new Error(
        `Beyan edilen MIME türü (${normFallback}) veri URL MIME türü (${normalizedDataMime}) ile uyuşmuyor.`,
      );
    }
  }

  const resolvedKind: AssetKind =
    expectedKind ??
    (isMimeAllowedForKind(rawDataMime, normalizedDataMime, 'audio') ? 'audio' : 'image');
  const maxAllowedBytes = getMaxAssetBytesForKind(resolvedKind);

  const padding = base64Body.endsWith('==') ? 2 : base64Body.endsWith('=') ? 1 : 0;
  const estimatedBytes = Math.floor((base64Body.length * 3) / 4) - padding;
  if (estimatedBytes > maxAllowedBytes) {
    throw new ImportSizeLimitError(
      `Tek medya dosyası en fazla ${formatBytesAsMb(maxAllowedBytes)} MB olabilir.`,
    );
  }

  let binaryString: string;
  try {
    binaryString = atob(base64Body);
  } catch {
    throw new Error('Medya Base64 verisi çözümlenemedi.');
  }

  const len = binaryString.length;
  if (len > maxAllowedBytes) {
    throw new ImportSizeLimitError(
      `Tek medya dosyası en fazla ${formatBytesAsMb(maxAllowedBytes)} MB olabilir.`,
    );
  }

  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const effectiveMime = normalizedDataMime || rawDataMime;
  verifyMediaMagicBytes(bytes, effectiveMime, resolvedKind, label);

  return {
    mimeType: effectiveMime,
    bytes,
  };
}

export async function dataUrlToBlob(
  dataUrl: string,
  fallbackMime = '',
  expectedKind?: AssetKind,
): Promise<Blob> {
  const {mimeType, bytes} = decodeValidatedBase64DataUrl(dataUrl, expectedKind, fallbackMime);
  return new Blob([bytes], {type: mimeType});
}

function sanitizeZipBackupEntryName(
  record: Pick<AssetRecord, 'assetId' | 'fileName' | 'mimeType' | 'kind'>,
  usedNames: Set<string>,
): string {
  const safeId = record.assetId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const dot = record.fileName.lastIndexOf('.');
  const rawBase = dot > 0 ? record.fileName.slice(0, dot) : record.fileName;
  const safeBase = toTurkishSafeSlug(rawBase).slice(0, 40) || record.kind;
  const ext = mimeTypeToExtension(record.mimeType, record.kind);
  let candidate = `${safeId}_${safeBase}${ext}`;
  let counter = 2;
  while (usedNames.has(candidate)) {
    candidate = `${safeId}_${safeBase}_${counter}${ext}`;
    counter += 1;
  }
  usedNames.add(candidate);
  return candidate;
}

export function isSafeZipAssetPath(zipPath: string): boolean {
  if (typeof zipPath !== 'string') return false;
  const trimmed = zipPath.trim();
  if (trimmed !== zipPath || !trimmed.startsWith('assets/')) {
    return false;
  }
  const rest = trimmed.slice('assets/'.length);
  if (!rest || rest.endsWith('/')) return false;
  return isSafeArchiveEntryPath(trimmed, false);
}

interface StreamableZipObject extends JSZip.JSZipObject {
  internalStream?: (type: 'uint8array') => JSZip.JSZipStreamHelper<Uint8Array>;
}

const MEDIA_HEADER_INSPECT_BYTES = 128;

function toArrayBufferBackedUint8(chunk: Uint8Array): Uint8Array<ArrayBuffer> {
  if (chunk.buffer instanceof ArrayBuffer) {
    return chunk as Uint8Array<ArrayBuffer>;
  }
  return new Uint8Array(chunk);
}

function concatUint8Chunks(
  chunks: Uint8Array<ArrayBuffer>[],
  totalBytes: number,
): Uint8Array<ArrayBuffer> {
  if (chunks.length === 0 || totalBytes === 0) {
    return new Uint8Array(0);
  }
  if (chunks.length === 1) {
    const only = chunks[0];
    if (only.byteOffset === 0 && only.byteLength === only.buffer.byteLength) {
      return only;
    }
    return only.slice();
  }
  const result = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

function getZipSourceByteLength(zipSource: Blob | ArrayBuffer | Uint8Array): number {
  if (zipSource instanceof ArrayBuffer) {
    return zipSource.byteLength;
  }
  if (ArrayBuffer.isView(zipSource)) {
    return zipSource.byteLength;
  }
  return zipSource.size;
}

async function readZipSourceHead(zipSource: Blob | ArrayBuffer | Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  if (zipSource instanceof ArrayBuffer) {
    return new Uint8Array(zipSource.slice(0, 4));
  }
  if (ArrayBuffer.isView(zipSource)) {
    return new Uint8Array(zipSource.subarray(0, 4));
  }
  return new Uint8Array(await zipSource.slice(0, 4).arrayBuffer());
}

function isZipHeaderBytes(header: Uint8Array): boolean {
  if (header.length < 4) return false;
  return (
    header[0] === 0x50 &&
    header[1] === 0x4b &&
    ((header[2] === 0x03 && header[3] === 0x04) ||
      (header[2] === 0x05 && header[3] === 0x06) ||
      (header[2] === 0x07 && header[3] === 0x08))
  );
}

interface ZipStreamBudget {
  compressedArchiveBytes: number;
  totalDecompressedBytes: number;
}

interface ZipEntryStreamResult {
  chunks: Uint8Array<ArrayBuffer>[];
  headerBytes: Uint8Array<ArrayBuffer>;
  byteLength: number;
}

/**
 * Streams a JSZip entry using JSZip's public `internalStream('uint8array')` API
 * (without reading private `_data`), enforcing per-entry byte limits, cumulative
 * decompressed archive limits, zip-bomb compression ratio limits, declared-vs-actual
 * uncompressed size equality, IEEE 802.3 CRC32 integrity checks, and AbortSignal
 * cancellation chunk-by-chunk.
 *
 * Returns the streamed chunks directly so callers building a `Blob` can avoid
 * allocating a second contiguous `Uint8Array` copy of large media entries.
 */
async function readZipEntryBoundedChunks(
  entry: JSZip.JSZipObject,
  options: {
    maxEntryBytes: number;
    budget: ZipStreamBudget;
    label: string;
    retainBytes?: boolean;
    headerInspectBytes?: number;
    expectedMeta?: ValidatedZipEntry;
    signal?: AbortSignal;
  },
): Promise<ZipEntryStreamResult> {
  const streamable = entry as StreamableZipObject;
  const retain = options.retainBytes ?? true;
  const headerInspectLimit = Math.max(0, options.headerInspectBytes ?? 0);
  const {expectedMeta, signal} = options;
  throwIfImportAborted(signal);

  const assertBudget = (entryBytes: number) => {
    if (entryBytes > options.maxEntryBytes) {
      throw new ImportSizeLimitError(
        `${options.label} izin verilen boyut üst sınırını aşıyor (en fazla ${formatBytesAsMb(options.maxEntryBytes)} MB).`,
      );
    }
    if (expectedMeta && entryBytes > expectedMeta.declaredUncompressedSize) {
      throw new ImportSizeLimitError(
        `ZIP bütünlük hatası: ${options.label} dosyasının gerçek boyutu beyan edilen boyutu aşıyor.`,
      );
    }
    const nextTotal = options.budget.totalDecompressedBytes + entryBytes;
    if (nextTotal > BACKUP_SECURITY_LIMITS.MAX_ZIP_TOTAL_DECOMPRESSED_BYTES) {
      throw new ImportSizeLimitError(
        `ZIP yedeğinin açılmış toplam boyutu izin verilen sınırı (${formatBytesAsMb(BACKUP_SECURITY_LIMITS.MAX_ZIP_TOTAL_DECOMPRESSED_BYTES)} MB) aşıyor.`,
      );
    }
    if (
      nextTotal >= BACKUP_SECURITY_LIMITS.ZIP_BOMB_RATIO_CHECK_MIN_BYTES &&
      options.budget.compressedArchiveBytes > 0 &&
      nextTotal / options.budget.compressedArchiveBytes >
        BACKUP_SECURITY_LIMITS.MAX_ZIP_COMPRESSION_RATIO
    ) {
      throw new ImportSizeLimitError(
        'Güvenlik ihlali: ZIP arşivinde aşırı sıkıştırma oranı (olası zip bomb) tespit edildi.',
      );
    }
  };

  const assertIntegrity = (entryBytes: number, actualCrc32: number) => {
    if (!expectedMeta) return;
    if (entryBytes !== expectedMeta.declaredUncompressedSize) {
      throw new Error(
        `ZIP bütünlük hatası: ${options.label} dosyasının gerçek boyutu (${entryBytes}) beyan edilen boyutla (${expectedMeta.declaredUncompressedSize}) uyuşmuyor.`,
      );
    }
    if (actualCrc32 !== expectedMeta.expectedCrc32) {
      throw new Error(
        `ZIP CRC32 bütünlük doğrulaması başarısız (${options.label}): dosya bozulmuş veya değiştirilmiş olabilir.`,
      );
    }
  };

  const crcHasher = expectedMeta ? createCrc32Hasher() : null;

  if (typeof streamable.internalStream === 'function') {
    return new Promise<ZipEntryStreamResult>((resolve, reject) => {
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let headerBuf =
        headerInspectLimit > 0 ? new Uint8Array(headerInspectLimit) : new Uint8Array(0);
      let headerLen = 0;
      let entryBytes = 0;
      let aborted = false;

      const helper = streamable.internalStream!('uint8array');
      const cleanup = () => {
        if (signal) {
          signal.removeEventListener('abort', onAbortSignal);
        }
      };
      const abortWith = (err: Error) => {
        if (aborted) return;
        aborted = true;
        cleanup();
        chunks.length = 0;
        headerLen = 0;
        try {
          helper.pause();
        } catch {
          // ignore
        }
        reject(err);
      };
      const onAbortSignal = () => {
        abortWith(
          new IndexedDbStorageError(
            'ABORTED',
            'İçe aktarma işlemi iptal edildi. Önceki proje ve medya verileriniz değişmeden korundu.',
          ),
        );
      };

      if (signal) {
        signal.addEventListener('abort', onAbortSignal, {once: true});
      }

      helper
        .on('data', (chunk) => {
          if (aborted) return;
          if (signal?.aborted) {
            onAbortSignal();
            return;
          }
          const rawChunk =
            chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk as ArrayBuffer);
          entryBytes += rawChunk.byteLength;
          try {
            assertBudget(entryBytes);
          } catch (err) {
            abortWith(err instanceof Error ? err : new Error('ZIP boyut sınırı aşıldı.'));
            return;
          }
          if (crcHasher) {
            crcHasher.update(rawChunk);
          }
          if (headerLen < headerInspectLimit && rawChunk.byteLength > 0) {
            const copyLen = Math.min(headerInspectLimit - headerLen, rawChunk.byteLength);
            headerBuf.set(rawChunk.subarray(0, copyLen), headerLen);
            headerLen += copyLen;
          }
          if (retain && rawChunk.byteLength > 0) {
            chunks.push(toArrayBufferBackedUint8(rawChunk));
          }
        })
        .on('error', (err) => {
          abortWith(
            new Error(
              `Bozuk ZIP içeriği okunamadı (${options.label}): ${err instanceof Error ? err.message : ''}`,
            ),
          );
        })
        .on('end', () => {
          if (aborted) return;
          if (signal?.aborted) {
            onAbortSignal();
            return;
          }
          cleanup();
          try {
            assertIntegrity(entryBytes, crcHasher ? crcHasher.digest() : 0);
          } catch (err) {
            chunks.length = 0;
            headerLen = 0;
            reject(err instanceof Error ? err : new Error('ZIP bütünlük doğrulaması başarısız.'));
            return;
          }
          options.budget.totalDecompressedBytes += entryBytes;
          const headerBytes =
            headerLen === 0
              ? new Uint8Array(0)
              : headerLen === headerBuf.byteLength
                ? headerBuf
                : headerBuf.subarray(0, headerLen);
          if (!retain) {
            chunks.length = 0;
            resolve({chunks: [], headerBytes, byteLength: entryBytes});
            return;
          }
          resolve({chunks, headerBytes, byteLength: entryBytes});
        })
        .resume();
    });
  }

  // Fallback for mocked JSZip objects without internalStream
  const raw = await entry.async('uint8array');
  throwIfImportAborted(signal);
  assertBudget(raw.byteLength);
  if (crcHasher) {
    crcHasher.update(raw);
    assertIntegrity(raw.byteLength, crcHasher.digest());
  }
  options.budget.totalDecompressedBytes += raw.byteLength;
  const headerBytes =
    headerInspectLimit > 0 && raw.byteLength > 0
      ? raw.slice(0, Math.min(headerInspectLimit, raw.byteLength))
      : new Uint8Array(0);
  if (!retain || raw.byteLength === 0) {
    return {chunks: [], headerBytes, byteLength: raw.byteLength};
  }
  return {
    chunks: [toArrayBufferBackedUint8(raw)],
    headerBytes,
    byteLength: raw.byteLength,
  };
}

async function readZipEntryBoundedBytes(
  entry: JSZip.JSZipObject,
  options: {
    maxEntryBytes: number;
    budget: ZipStreamBudget;
    label: string;
    retainBytes?: boolean;
    expectedMeta?: ValidatedZipEntry;
    signal?: AbortSignal;
  },
): Promise<Uint8Array<ArrayBuffer>> {
  const result = await readZipEntryBoundedChunks(entry, options);
  if (!options.retainBytes && options.retainBytes !== undefined) {
    result.chunks.length = 0;
    return new Uint8Array(0);
  }
  const combined = concatUint8Chunks(result.chunks, result.byteLength);
  result.chunks.length = 0;
  return combined;
}

export async function exportProjectBackup(project: TaleboundProject): Promise<ProjectBackupBundle> {
  const activeIds = collectActiveProjectAssetIds(project);
  const snapshotRecords = await readAssetsSnapshotByIds(activeIds);
  const serializedAssets: SerializedAsset[] = [];
  const exportedAssetIds = new Set<string>();

  for (const record of snapshotRecords) {
    const {blob, ...meta} = record;
    const dataUrl = await blobToDataUrl(blob);
    serializedAssets.push({
      ...meta,
      dataUrl,
    });
    exportedAssetIds.add(record.assetId);
  }

  const prunedAssetFolders: Record<string, string> = {};
  for (const [assetId, folder] of Object.entries(project.assetFolders ?? {})) {
    if (exportedAssetIds.has(assetId) && folder) {
      prunedAssetFolders[assetId] = folder;
    }
  }

  return {
    format: 'talebound-project-backup',
    schemaVersion: 2,
    exportedAt: Date.now(),
    project: {
      ...project,
      assetFolders: prunedAssetFolders,
      projectId: ACTIVE_PROJECT_ID,
    },
    assets: serializedAssets,
  };
}

export async function exportProjectZipBackup(
  project: TaleboundProject,
  options?: {includeAssetsFromDb?: boolean; fallbackBaseName?: string},
): Promise<{blob: Blob; fileName: string; assetCount: number}> {
  const includeAssets = options?.includeAssetsFromDb ?? true;
  const activeIds = collectActiveProjectAssetIds(project);
  const JSZipCtor = await loadJsZip();
  const zip = new JSZipCtor();
  const assetsFolder = zip.folder('assets');
  const usedEntryNames = new Set<string>();
  const manifestAssets: ZipBackupAssetManifestEntry[] = [];
  const exportedAssetIds = new Set<string>();

  if (includeAssets && assetsFolder) {
    const snapshotRecords = await readAssetsSnapshotByIds(activeIds);
    for (const record of snapshotRecords) {
      const entryName = sanitizeZipBackupEntryName(record, usedEntryNames);
      assetsFolder.file(entryName, record.blob, {compression: 'STORE'});
      const {blob: _blob, ...meta} = record;
      manifestAssets.push({
        ...meta,
        zipPath: `assets/${entryName}`,
      });
      exportedAssetIds.add(record.assetId);
    }
  }

  const prunedAssetFolders: Record<string, string> = {};
  for (const [assetId, folder] of Object.entries(project.assetFolders ?? {})) {
    if ((includeAssets ? exportedAssetIds.has(assetId) : activeIds.has(assetId)) && folder) {
      prunedAssetFolders[assetId] = folder;
    }
  }

  const manifest: ProjectZipBackupManifest = {
    format: 'talebound-project-backup-zip',
    schemaVersion: 2,
    exportedAt: Date.now(),
    project: {
      ...project,
      assetFolders: prunedAssetFolders,
      projectId: ACTIVE_PROJECT_ID,
    },
    assets: manifestAssets,
  };

  zip.file('project.json', JSON.stringify(manifest), {compression: 'DEFLATE'});
  const zipBlob = await zip.generateAsync({type: 'blob', streamFiles: true});
  const slug =
    toTurkishSafeSlug(project.mainMenu.gameTitle || '') ||
    options?.fallbackBaseName ||
    'talebound-proje';

  return {
    blob: zipBlob,
    fileName: `${slug}.talebound.zip`,
    assetCount: manifestAssets.length,
  };
}

export interface PersistentStorageStatus {
  supported: boolean;
  persisted: boolean;
  usage?: number;
  quota?: number;
}

export async function requestPersistentStorage(): Promise<PersistentStorageStatus> {
  if (typeof navigator === 'undefined' || !navigator.storage) {
    return {supported: false, persisted: false};
  }

  let persisted = false;
  try {
    if (typeof navigator.storage.persisted === 'function') {
      persisted = await navigator.storage.persisted();
    }
    if (!persisted && typeof navigator.storage.persist === 'function') {
      persisted = await navigator.storage.persist();
    }
  } catch {
    // Non-fatal: browser or iframe policy may reject persist()
  }

  let usage: number | undefined;
  let quota: number | undefined;
  try {
    if (typeof navigator.storage.estimate === 'function') {
      const estimate = await navigator.storage.estimate();
      usage = estimate.usage;
      quota = estimate.quota;
    }
  } catch {
    // Ignore estimate failures
  }

  return {supported: true, persisted, usage, quota};
}

export interface VerifiedZipAssetPayload {
  meta: ZipBackupAssetManifestEntry;
  blob: Blob;
}

export interface ProjectBackupInspection {
  sourceType: 'json' | 'zip';
  bundle: ProjectBackupBundle;
  zipSource?: Blob | ArrayBuffer | Uint8Array;
  zipManifestAssets?: ZipBackupAssetManifestEntry[];
  verifiedZipAssets?: VerifiedZipAssetPayload[];
  normalizedProject: TaleboundProject;
  gameTitle: string;
  sceneCount: number;
  assetCount: number;
  referencedAssetCount: number;
  missingAssetIds: string[];
  invalidAssetEntriesCount: number;
}

function isProjectBackupInspection(value: unknown): value is ProjectBackupInspection {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ProjectBackupInspection>;
  return (
    (candidate.sourceType === 'json' || candidate.sourceType === 'zip') &&
    Boolean(candidate.normalizedProject) &&
    Boolean(candidate.bundle)
  );
}

export function inspectProjectBackupForImport(raw: unknown): ProjectBackupInspection {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Geçersiz yedek dosyası biçimi.');
  }

  const candidate = raw as Partial<ProjectBackupBundle>;
  if (
    candidate.format !== 'talebound-project-backup' ||
    !candidate.project ||
    typeof candidate.project !== 'object' ||
    Array.isArray(candidate.project)
  ) {
    throw new Error('Bu dosya geçerli bir TaleBound proje yedeği değil.');
  }

  validateProjectSchemaVersion(candidate.schemaVersion, 'Yedek şema sürümü');
  const normalizedProject = validateProject(candidate.project, {
    strictSchemaVersion: true,
    strictImportLimits: true,
    strictReferences: true,
  });

  if (candidate.assets !== undefined && !Array.isArray(candidate.assets)) {
    throw new Error('Yedek dosyasındaki medya listesi geçerli bir dizi değil.');
  }
  const rawAssets = candidate.assets ?? [];

  if (rawAssets.length > BACKUP_SECURITY_LIMITS.MAX_ASSETS_PER_PROJECT) {
    throw new Error(
      `Yedek dosyası en fazla ${BACKUP_SECURITY_LIMITS.MAX_ASSETS_PER_PROJECT} medya varlığı içerebilir (${rawAssets.length} bulundu).`,
    );
  }

  const validAssets: SerializedAsset[] = [];
  const providedAssetIds = new Set<string>();

  for (let i = 0; i < rawAssets.length; i += 1) {
    const item = rawAssets[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Yedek dosyasında bozuk medya kaydı tespit edildi (sıra #${i + 1}).`);
    }

    const assetId = typeof item.assetId === 'string' ? item.assetId.trim() : '';
    if (!assetId || assetId.length > BACKUP_SECURITY_LIMITS.MAX_ASSET_ID_LENGTH) {
      throw new Error(`Geçersiz veya eksik medya kimliği tespit edildi (sıra #${i + 1}).`);
    }
    if (providedAssetIds.has(assetId)) {
      throw new Error(`Yedek dosyasında yinelenen medya kimliği (assetId) tespit edildi: ${assetId}.`);
    }
    if (item.kind !== 'image' && item.kind !== 'audio') {
      throw new Error(`Geçersiz medya türü (${String(item.kind)}) tespit edildi: ${assetId}.`);
    }
    if (typeof item.dataUrl !== 'string' || !item.dataUrl.trim()) {
      throw new Error(`Eksik veya boş medya verisi tespit edildi: ${assetId}.`);
    }
    if (
      typeof item.fileName === 'string' &&
      item.fileName.length > BACKUP_SECURITY_LIMITS.MAX_FILE_NAME_LENGTH
    ) {
      throw new Error(`Medya dosya adı izin verilen uzunluğu aşıyor (${assetId}).`);
    }

    const maxBytes = getMaxAssetBytesForKind(item.kind);
    if (typeof item.size === 'number' && (!Number.isFinite(item.size) || item.size < 0 || item.size > maxBytes)) {
      throw new ImportSizeLimitError(
        `Tek medya dosyası en fazla ${formatBytesAsMb(maxBytes)} MB olabilir (${item.fileName || assetId}).`,
      );
    }

    decodeValidatedBase64DataUrl(
      item.dataUrl,
      item.kind,
      typeof item.mimeType === 'string' ? item.mimeType : '',
      item.fileName || assetId,
    );

    validAssets.push({
      ...item,
      assetId,
    });
    providedAssetIds.add(assetId);
  }

  const referencedIds = collectActiveProjectAssetIds(normalizedProject);
  const missingAssetIds: string[] = [];
  for (const assetId of referencedIds) {
    if (!providedAssetIds.has(assetId)) {
      missingAssetIds.push(assetId);
    }
  }
  if (missingAssetIds.length > 0) {
    throw new Error(
      `Yedek dosyasında proje tarafından kullanılan medya kayıtları eksik: ${missingAssetIds.join(', ')}.`,
    );
  }

  const bundle: ProjectBackupBundle = {
    format: 'talebound-project-backup',
    schemaVersion: 2,
    exportedAt: typeof candidate.exportedAt === 'number' ? candidate.exportedAt : Date.now(),
    project: normalizedProject,
    assets: validAssets,
  };

  return {
    sourceType: 'json',
    bundle,
    normalizedProject,
    gameTitle: normalizedProject.mainMenu.gameTitle || 'TaleBound',
    sceneCount: normalizedProject.scenes.length,
    assetCount: validAssets.length,
    referencedAssetCount: referencedIds.size,
    missingAssetIds: [],
    invalidAssetEntriesCount: 0,
  };
}

export async function inspectZipBackupForImport(
  zipSource: Blob | ArrayBuffer | Uint8Array,
  options?: {signal?: AbortSignal},
): Promise<ProjectBackupInspection> {
  const signal = options?.signal;
  throwIfImportAborted(signal);

  const compressedArchiveBytes = getZipSourceByteLength(zipSource);
  if (compressedArchiveBytes < 4) {
    throw new Error('Bozuk veya boş TaleBound ZIP arşivi.');
  }
  if (compressedArchiveBytes > BACKUP_SECURITY_LIMITS.MAX_ZIP_COMPRESSED_BYTES) {
    throw new ImportSizeLimitError(
      `ZIP yedek dosyası en fazla ${formatBytesAsMb(BACKUP_SECURITY_LIMITS.MAX_ZIP_COMPRESSED_BYTES)} MB olabilir.`,
    );
  }

  const headerBytes = await readZipSourceHead(zipSource);
  if (!isZipHeaderBytes(headerBytes)) {
    throw new Error('Geçersiz ZIP dosya imzası: bu dosya geçerli bir .talebound.zip arşivi değil.');
  }

  // Validate binary ZIP structure (EOCD, ZIP64/ZIP32 bounds, CD, LFH, compression allowlist,
  // encryption flags, path safety, duplicate keys, declared sizes & ratio) before JSZip parses it.
  let archiveInfo;
  try {
    archiveInfo = await validateZipArchiveStructure(zipSource, {signal});
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throwIfImportAborted(signal);
    }
    throw err;
  }

  throwIfImportAborted(signal);

  let zip: JSZip;
  try {
    const JSZipCtor = await loadJsZip();
    zip = await JSZipCtor.loadAsync(zipSource);
  } catch {
    throw new Error('Bozuk veya okunamayan TaleBound ZIP arşivi.');
  }

  throwIfImportAborted(signal);

  const allEntries = Object.values(zip.files);
  if (allEntries.length > BACKUP_SECURITY_LIMITS.MAX_ZIP_ENTRY_COUNT) {
    throw new ImportSizeLimitError(
      `ZIP arşivi en fazla ${BACKUP_SECURITY_LIMITS.MAX_ZIP_ENTRY_COUNT} dosya/girdi içerebilir (${allEntries.length} bulundu).`,
    );
  }

  const normalizedEntryKeys = new Set<string>();
  for (const entry of allEntries) {
    if (!isSafeArchiveEntryPath(entry.name, entry.dir)) {
      throw new Error(`Güvensiz ZIP arşiv yolu tespit edildi: ${entry.name}`);
    }
    const normalizedKey = (entry.dir ? entry.name.slice(0, -1) : entry.name)
      .normalize('NFC')
      .toLowerCase();
    if (normalizedEntryKeys.has(normalizedKey)) {
      throw new Error(`ZIP arşivinde yinelenen dosya yolu tespit edildi: ${entry.name}`);
    }
    normalizedEntryKeys.add(normalizedKey);
    // Reject parser differentials: every file reported by JSZip must match a validated CD entry
    if (!entry.dir && !archiveInfo.entriesByName.has(entry.name)) {
      throw new Error(
        `ZIP bütünlük hatası: merkezi dizinde doğrulanamayan dosya tespit edildi (${entry.name}).`,
      );
    }
  }
  for (const meta of archiveInfo.entriesByName.values()) {
    if (!meta.isDir && !zip.file(meta.name)) {
      throw new Error(
        `ZIP bütünlük hatası: merkezi dizindeki dosya arşivde okunamadı (${meta.name}).`,
      );
    }
  }

  const manifestEntry = zip.file('project.json');
  if (!manifestEntry || manifestEntry.dir) {
    throw new Error('Geçersiz TaleBound ZIP yedeği: kök dizinde project.json bulunamadı.');
  }

  const streamBudget: ZipStreamBudget = {
    compressedArchiveBytes,
    totalDecompressedBytes: 0,
  };

  const manifestBytes = await readZipEntryBoundedBytes(manifestEntry, {
    maxEntryBytes: BACKUP_SECURITY_LIMITS.MAX_MANIFEST_JSON_BYTES,
    budget: streamBudget,
    label: 'project.json',
    retainBytes: true,
    expectedMeta: archiveInfo.entriesByName.get('project.json'),
    signal,
  });

  let manifestText: string;
  try {
    manifestText = new TextDecoder('utf-8', {fatal: true}).decode(manifestBytes);
  } catch {
    throw new Error('ZIP yedeğindeki project.json geçerli UTF-8 metni değil.');
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(manifestText);
  } catch {
    throw new Error('ZIP yedeğindeki project.json ayrıştırılamadı.');
  }

  if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
    throw new Error('Geçersiz ZIP yedek biçimi.');
  }

  const candidate = parsedRaw as Partial<ProjectZipBackupManifest>;
  if (
    candidate.format !== 'talebound-project-backup-zip' ||
    !candidate.project ||
    typeof candidate.project !== 'object' ||
    Array.isArray(candidate.project)
  ) {
    throw new Error('Bu ZIP dosyası geçerli bir TaleBound proje yedeği değil.');
  }

  validateProjectSchemaVersion(candidate.schemaVersion, 'Yedek şema sürümü');
  const normalizedProject = validateProject(candidate.project, {
    strictSchemaVersion: true,
    strictImportLimits: true,
    strictReferences: true,
  });

  if (candidate.assets !== undefined && !Array.isArray(candidate.assets)) {
    throw new Error('ZIP manifestindeki medya listesi geçerli bir dizi değil.');
  }
  const rawAssets = candidate.assets ?? [];

  if (rawAssets.length > BACKUP_SECURITY_LIMITS.MAX_ASSETS_PER_PROJECT) {
    throw new Error(
      `Yedek dosyası en fazla ${BACKUP_SECURITY_LIMITS.MAX_ASSETS_PER_PROJECT} medya varlığı içerebilir (${rawAssets.length} bulundu).`,
    );
  }

  const validZipAssets: ZipBackupAssetManifestEntry[] = [];
  const verifiedZipAssets: VerifiedZipAssetPayload[] = [];
  const providedAssetIds = new Set<string>();
  const usedZipPaths = new Set<string>();

  try {
    for (let i = 0; i < rawAssets.length; i += 1) {
      const item = rawAssets[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error(`ZIP manifestinde bozuk medya kaydı tespit edildi (sıra #${i + 1}).`);
      }

      const assetId = typeof item.assetId === 'string' ? item.assetId.trim() : '';
      if (!assetId || assetId.length > BACKUP_SECURITY_LIMITS.MAX_ASSET_ID_LENGTH) {
        throw new Error(`ZIP manifestinde eksik veya geçersiz assetId tespit edildi (sıra #${i + 1}).`);
      }
      if (providedAssetIds.has(assetId)) {
        throw new Error(`ZIP manifestinde yinelenen assetId tespit edildi: ${assetId}.`);
      }
      if (item.kind !== 'image' && item.kind !== 'audio') {
        throw new Error(`ZIP manifestinde geçersiz medya türü tespit edildi (${assetId}).`);
      }
      if (typeof item.zipPath !== 'string' || !isSafeZipAssetPath(item.zipPath)) {
        throw new Error(`Güvensiz veya geçersiz ZIP medya yolu tespit edildi: ${String(item.zipPath)}`);
      }
      const normalizedZipPath = item.zipPath.normalize('NFC').toLowerCase();
      if (usedZipPaths.has(normalizedZipPath)) {
        throw new Error(`ZIP manifestinde yinelenen ZIP medya yolu (zipPath) tespit edildi: ${item.zipPath}.`);
      }
      usedZipPaths.add(normalizedZipPath);

      const zipEntry = zip.file(item.zipPath);
      if (!zipEntry || zipEntry.dir) {
        throw new Error(`ZIP manifestinde belirtilen medya dosyası arşivde bulunamadı: ${item.zipPath}.`);
      }

      const maxBytes = getMaxAssetBytesForKind(item.kind);
      if (typeof item.size === 'number' && (!Number.isFinite(item.size) || item.size < 0 || item.size > maxBytes)) {
        throw new ImportSizeLimitError(
          `Tek medya dosyası en fazla ${formatBytesAsMb(maxBytes)} MB olabilir (${item.fileName || assetId}).`,
        );
      }

      const rawMime = typeof item.mimeType === 'string' ? item.mimeType.split(';')[0].trim().toLowerCase() : '';
      const normMime = normalizeMimeType(rawMime);
      if (!rawMime || !isMimeAllowedForKind(rawMime, normMime, item.kind)) {
        throw new Error(
          `ZIP yedeğinde izin verilmeyen veya türle uyumsuz MIME türü tespit edildi (${rawMime || 'boş'} - ${assetId}).`,
        );
      }

      const streamResult = await readZipEntryBoundedChunks(zipEntry, {
        maxEntryBytes: maxBytes,
        budget: streamBudget,
        label: item.fileName || item.zipPath,
        retainBytes: true,
        headerInspectBytes: MEDIA_HEADER_INSPECT_BYTES,
        expectedMeta: archiveInfo.entriesByName.get(item.zipPath),
        signal,
      });

      let verifiedMime: string;
      try {
        verifiedMime = verifyMediaMagicBytes(
          streamResult.headerBytes,
          normMime || rawMime,
          item.kind,
          item.fileName || assetId,
        );
      } catch (err) {
        streamResult.chunks.length = 0;
        throw err;
      }

      const verifiedBlob = new Blob(streamResult.chunks, {type: verifiedMime});
      streamResult.chunks.length = 0;

      const cleanMeta: ZipBackupAssetManifestEntry = {
        ...item,
        assetId,
        mimeType: verifiedMime,
        size: verifiedBlob.size,
      };

      validZipAssets.push(cleanMeta);
      verifiedZipAssets.push({meta: cleanMeta, blob: verifiedBlob});
      providedAssetIds.add(assetId);
    }

    // Also scan any unreferenced non-directory archive entries to verify CRC32 & prevent hidden zip bombs
    for (const entry of allEntries) {
      if (
        entry.dir ||
        entry.name === 'project.json' ||
        usedZipPaths.has(entry.name.normalize('NFC').toLowerCase())
      ) {
        continue;
      }
      await readZipEntryBoundedBytes(entry, {
        maxEntryBytes: BACKUP_SECURITY_LIMITS.MAX_AUDIO_BYTES,
        budget: streamBudget,
        label: entry.name,
        retainBytes: false,
        expectedMeta: archiveInfo.entriesByName.get(entry.name),
        signal,
      });
    }

    const referencedIds = collectActiveProjectAssetIds(normalizedProject);
    const missingAssetIds: string[] = [];
    for (const assetId of referencedIds) {
      if (!providedAssetIds.has(assetId)) {
        missingAssetIds.push(assetId);
      }
    }
    if (missingAssetIds.length > 0) {
      throw new Error(
        `ZIP yedeğinde proje tarafından kullanılan medya dosyaları eksik: ${missingAssetIds.join(', ')}.`,
      );
    }

    const lightweightBundle: ProjectBackupBundle = {
      format: 'talebound-project-backup',
      schemaVersion: 2,
      exportedAt: typeof candidate.exportedAt === 'number' ? candidate.exportedAt : Date.now(),
      project: normalizedProject,
      assets: [],
    };

    return {
      sourceType: 'zip',
      bundle: lightweightBundle,
      // Omit zipSource once verifiedZipAssets are extracted to avoid retaining both
      // the raw archive and every extracted Blob in RAM simultaneously.
      zipManifestAssets: validZipAssets,
      verifiedZipAssets,
      normalizedProject,
      gameTitle: normalizedProject.mainMenu.gameTitle || 'TaleBound',
      sceneCount: normalizedProject.scenes.length,
      assetCount: validZipAssets.length,
      referencedAssetCount: referencedIds.size,
      missingAssetIds: [],
      invalidAssetEntriesCount: 0,
    };
  } catch (err) {
    verifiedZipAssets.length = 0;
    validZipAssets.length = 0;
    throw err;
  }
}

async function hasZipMagicHeader(blob: Blob): Promise<boolean> {
  if (blob.size < 4) return false;
  const header = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
  return isZipHeaderBytes(header);
}

export async function inspectBackupFileForImport(
  file: File,
  options?: {signal?: AbortSignal},
): Promise<ProjectBackupInspection> {
  const signal = options?.signal;
  throwIfImportAborted(signal);
  const looksLikeZip =
    (await hasZipMagicHeader(file)) ||
    /\.zip$/i.test(file.name) ||
    file.type === 'application/zip' ||
    file.type === 'application/x-zip-compressed';

  if (looksLikeZip) {
    if (file.size > BACKUP_SECURITY_LIMITS.MAX_ZIP_COMPRESSED_BYTES) {
      throw new ImportSizeLimitError(
        `ZIP yedek dosyası en fazla ${formatBytesAsMb(BACKUP_SECURITY_LIMITS.MAX_ZIP_COMPRESSED_BYTES)} MB olabilir.`,
      );
    }
    return inspectZipBackupForImport(file, {signal});
  }

  if (file.size > BACKUP_SECURITY_LIMITS.MAX_JSON_BACKUP_BYTES) {
    throw new ImportSizeLimitError(
      `JSON yedek dosyası en fazla ${formatBytesAsMb(BACKUP_SECURITY_LIMITS.MAX_JSON_BACKUP_BYTES)} MB olabilir.`,
    );
  }

  const text = await file.text();
  throwIfImportAborted(signal);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Yedek JSON dosyası bozuk veya geçersiz sözdizimine sahip.');
  }
  return inspectProjectBackupForImport(parsed);
}

export interface ImportProjectBackupOptions {
  signal?: AbortSignal;
  expectedRevision?: number;
}

function throwIfImportAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new IndexedDbStorageError(
      'ABORTED',
      'İçe aktarma işlemi iptal edildi. Önceki proje ve medya verileriniz değişmeden korundu.',
    );
  }
}

export async function importProjectBackup(
  rawOrInspection: unknown,
  options?: ImportProjectBackupOptions,
): Promise<{
  project: TaleboundProject;
  assetMetas: AssetMeta[];
}> {
  const signal = options?.signal;
  throwIfImportAborted(signal);

  let inspection: ProjectBackupInspection;
  if (isProjectBackupInspection(rawOrInspection)) {
    inspection = rawOrInspection;
  } else if (typeof File !== 'undefined' && rawOrInspection instanceof File) {
    inspection = await inspectBackupFileForImport(rawOrInspection, {signal});
  } else if (typeof Blob !== 'undefined' && rawOrInspection instanceof Blob) {
    if (await hasZipMagicHeader(rawOrInspection)) {
      inspection = await inspectZipBackupForImport(rawOrInspection, {signal});
    } else {
      if (rawOrInspection.size > BACKUP_SECURITY_LIMITS.MAX_JSON_BACKUP_BYTES) {
        throw new ImportSizeLimitError(
          `JSON yedek dosyası en fazla ${formatBytesAsMb(BACKUP_SECURITY_LIMITS.MAX_JSON_BACKUP_BYTES)} MB olabilir.`,
        );
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(await rawOrInspection.text());
      } catch {
        throw new Error('Yedek JSON dosyası bozuk veya geçersiz sözdizimine sahip.');
      }
      inspection = inspectProjectBackupForImport(parsed);
    }
  } else {
    inspection = inspectProjectBackupForImport(rawOrInspection);
  }

  throwIfImportAborted(signal);

  const hydratedRecords: AssetRecord[] = [];
  const importedAssetIds = new Set<string>();

  try {
    if (inspection.sourceType === 'zip') {
      let zipEntries = inspection.verifiedZipAssets;
      if (!zipEntries) {
        if (!inspection.zipSource) {
          throw new Error('ZIP yedek kaynağı bulunamadı.');
        }
        const reInspected = await inspectZipBackupForImport(inspection.zipSource, {signal});
        zipEntries = reInspected.verifiedZipAssets ?? [];
      }

      for (const {meta, blob} of zipEntries) {
        throwIfImportAborted(signal);
        const kind: AssetKind = meta.kind === 'audio' ? 'audio' : 'image';
        const contentHash =
          typeof meta.contentHash === 'string' && meta.contentHash.trim().length > 0
            ? meta.contentHash.trim()
            : await computeBlobHash(blob);
        const sourceHash =
          typeof meta.sourceHash === 'string' && meta.sourceHash.trim().length > 0
            ? meta.sourceHash.trim()
            : contentHash;
        importedAssetIds.add(meta.assetId);
        hydratedRecords.push({
          assetId: meta.assetId,
          contentHash,
          sourceHash,
          kind,
          fileName: meta.fileName || (kind === 'audio' ? 'audio.mp3' : 'image.png'),
          mimeType: meta.mimeType,
          size: blob.size,
          width: meta.width,
          height: meta.height,
          hasAlpha: meta.hasAlpha,
          pixelArt: meta.pixelArt,
          createdAt: meta.createdAt || Date.now(),
          blob,
        });
      }
      zipEntries = undefined;
    } else {
      for (const item of inspection.bundle.assets) {
        throwIfImportAborted(signal);
        if (importedAssetIds.has(item.assetId)) {
          throw new Error(`Yedekte yinelenen medya kimliği tespit edildi: ${item.assetId}.`);
        }
        const kind: AssetKind = item.kind === 'audio' ? 'audio' : 'image';
        const rawMime = normalizeMimeType(item.mimeType);
        const blob = await dataUrlToBlob(item.dataUrl, rawMime, kind);
        const effectiveMime =
          normalizeMimeType(blob.type) || rawMime || (kind === 'audio' ? 'audio/mpeg' : 'image/png');
        const contentHash =
          typeof item.contentHash === 'string' && item.contentHash.trim().length > 0
            ? item.contentHash.trim()
            : await computeBlobHash(blob);
        const sourceHash =
          typeof item.sourceHash === 'string' && item.sourceHash.trim().length > 0
            ? item.sourceHash.trim()
            : contentHash;
        importedAssetIds.add(item.assetId);
        hydratedRecords.push({
          assetId: item.assetId,
          contentHash,
          sourceHash,
          kind,
          fileName: item.fileName || (kind === 'audio' ? 'audio.mp3' : 'image.png'),
          mimeType: effectiveMime,
          size: blob.size,
          width: item.width,
          height: item.height,
          hasAlpha: item.hasAlpha,
          pixelArt: item.pixelArt,
          createdAt: item.createdAt || Date.now(),
          blob: ensureBlobMimeMatches(blob, effectiveMime),
        });
      }
    }

    throwIfImportAborted(signal);

    // Final in-memory integrity verification before mutating IndexedDB
    const requiredAssetIds = collectActiveProjectAssetIds(inspection.normalizedProject);
    for (const requiredId of requiredAssetIds) {
      if (!importedAssetIds.has(requiredId)) {
        throw new Error(`İçe aktarma bütünlük kontrolü başarısız: eksik medya (${requiredId}).`);
      }
    }

    const filteredAssetFolders: Record<string, string> = {};
    for (const [assetId, folder] of Object.entries(inspection.normalizedProject.assetFolders ?? {})) {
      if (importedAssetIds.has(assetId)) {
        filteredAssetFolders[assetId] = folder;
      }
    }

    const baseImportedProject: TaleboundProject = {
      ...inspection.normalizedProject,
      assetFolders: filteredAssetFolders,
      projectId: ACTIVE_PROJECT_ID,
      updatedAt: Date.now(),
    };

    const committedProject = await runWithIdbWriteLock(async () => {
      throwIfImportAborted(signal);
      return withDatabase('Yedek içe aktarma', async (db) => {
        throwIfImportAborted(signal);
        const tx = db.transaction([STORE_PROJECTS, STORE_ASSETS], 'readwrite');
        const projectStore = tx.objectStore(STORE_PROJECTS);
        const assetStore = tx.objectStore(STORE_ASSETS);

        const existing = await requestToPromise<TaleboundProject | undefined>(
          projectStore.get(ACTIVE_PROJECT_ID),
        );
        if (signal?.aborted) {
          try {
            tx.abort();
          } catch {
            // Ignore if already aborted
          }
          throwIfImportAborted(signal);
        }
        const currentDbRevision = existing ? normalizeProjectRevision(existing.revision, 1) : 0;
        if (
          typeof options?.expectedRevision === 'number' &&
          Number.isFinite(options.expectedRevision) &&
          existing &&
          currentDbRevision !== options.expectedRevision
        ) {
          try {
            tx.abort();
          } catch {
            // Ignore if already aborted
          }
          throw new RevisionConflictError(options.expectedRevision, currentDbRevision);
        }
        const nextRevision = existing ? currentDbRevision + 1 : 1;

        const projectToStore: TaleboundProject = {
          ...baseImportedProject,
          revision: nextRevision,
        };

        try {
          assetStore.clear();
          for (const record of hydratedRecords) {
            if (signal?.aborted) {
              throwIfImportAborted(signal);
            }
            assetStore.put(record);
          }
          if (signal?.aborted) {
            throwIfImportAborted(signal);
          }
          projectStore.put(projectToStore);
        } catch (writeErr) {
          try {
            tx.abort();
          } catch {
            // Ignore if transaction already aborted/finished
          }
          throw writeErr;
        }
        await transactionDone(tx, 'Yedek içe aktarma');
        return projectToStore;
      });
    });

    const assetMetas: AssetMeta[] = hydratedRecords.map(({blob: _blob, ...meta}) => meta);
    return {project: committedProject, assetMetas};
  } finally {
    hydratedRecords.length = 0;
  }
}
