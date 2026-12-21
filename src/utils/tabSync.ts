const TAB_SYNC_CHANNEL_NAME = 'talebound_studio_sync';
export const TAB_SYNC_STORAGE_KEY = 'talebound_tab_sync_event';
const IDB_WRITE_LOCK_NAME = 'talebound_idb_write';
export const IDB_WRITE_LEASE_STORAGE_KEY = 'talebound_idb_write_lease_v1';

const FALLBACK_LEASE_TTL_MS = 10_000;
const FALLBACK_LEASE_ACQUIRE_TIMEOUT_MS = 15_000;
const FALLBACK_LEASE_RETRY_BASE_MS = 12;

export type TabSyncReason = 'save' | 'import' | 'reset';
export type TabSyncMessageType = 'hello' | 'ack' | 'bye' | 'db-updated';

export interface StudioTabSyncMessage {
  type: TabSyncMessageType;
  tabId: string;
  msgId: string;
  timestamp: number;
  reason?: TabSyncReason;
  updatedAt?: number;
  revision?: number;
}

function createTabId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export const STUDIO_TAB_ID = createTabId();

let seqCounter = 0;

function nextMsgId(): string {
  seqCounter += 1;
  return `${STUDIO_TAB_ID}:${seqCounter}:${Date.now()}`;
}

function isValidTabSyncType(value: unknown): value is TabSyncMessageType {
  return value === 'hello' || value === 'ack' || value === 'bye' || value === 'db-updated';
}

function isValidTabSyncReason(value: unknown): value is TabSyncReason {
  return value === 'save' || value === 'import' || value === 'reset';
}

/**
 * Runtime-validates an incoming BroadcastChannel or StorageEvent payload.
 * Returns `null` for malformed, unrecognized, tampered, or self-originated messages.
 */
export function parseStudioTabSyncMessage(
  candidate: unknown,
  selfTabId = STUDIO_TAB_ID,
): StudioTabSyncMessage | null {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return null;
  }

  const raw = candidate as Record<string, unknown>;
  if (!isValidTabSyncType(raw.type)) return null;

  if (
    typeof raw.tabId !== 'string' ||
    raw.tabId.trim().length === 0 ||
    raw.tabId.length > 128 ||
    raw.tabId === selfTabId
  ) {
    return null;
  }

  if (typeof raw.msgId !== 'string' || raw.msgId.trim().length === 0 || raw.msgId.length > 192) {
    return null;
  }

  if (typeof raw.timestamp !== 'number' || !Number.isFinite(raw.timestamp) || raw.timestamp <= 0) {
    return null;
  }

  if (raw.reason !== undefined && !isValidTabSyncReason(raw.reason)) {
    return null;
  }

  if (raw.updatedAt !== undefined) {
    if (typeof raw.updatedAt !== 'number' || !Number.isFinite(raw.updatedAt) || raw.updatedAt < 0) {
      return null;
    }
  }

  if (raw.revision !== undefined) {
    if (typeof raw.revision !== 'number' || !Number.isInteger(raw.revision) || raw.revision < 1) {
      return null;
    }
  }

  return {
    type: raw.type,
    tabId: raw.tabId,
    msgId: raw.msgId,
    timestamp: raw.timestamp,
    reason: raw.reason,
    updatedAt: raw.updatedAt,
    revision: raw.revision,
  };
}

interface FallbackWriteLease {
  owner: string;
  token: string;
  acquiredAt: number;
  expiresAt: number;
}

const FALLBACK_LEASE_SETTLE_MS = 18;
const MAX_PLAUSIBLE_LEASE_FUTURE_MS = FALLBACK_LEASE_TTL_MS * 3;

export interface IdbWriteLockOptions {
  acquireTimeoutMs?: number;
  leaseTtlMs?: number;
  settleMs?: number;
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function readFallbackLease(
  storage: Storage,
  now = Date.now(),
  maxFutureMs = MAX_PLAUSIBLE_LEASE_FUTURE_MS,
): FallbackWriteLease | null {
  try {
    const raw = storage.getItem(IDB_WRITE_LEASE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FallbackWriteLease>;
    if (
      typeof parsed.owner === 'string' &&
      parsed.owner.trim().length > 0 &&
      parsed.owner.length <= 128 &&
      typeof parsed.token === 'string' &&
      parsed.token.trim().length > 0 &&
      parsed.token.length <= 192 &&
      typeof parsed.expiresAt === 'number' &&
      Number.isFinite(parsed.expiresAt)
    ) {
      const acquiredAt =
        typeof parsed.acquiredAt === 'number' && Number.isFinite(parsed.acquiredAt)
          ? parsed.acquiredAt
          : parsed.expiresAt - FALLBACK_LEASE_TTL_MS;
      // Treat corrupted or absurdly far-future lease timestamps as expired to avoid permanent deadlock
      const sanitizedExpiresAt =
        parsed.expiresAt > now + maxFutureMs ? now - 1 : parsed.expiresAt;
      return {
        owner: parsed.owner,
        token: parsed.token,
        acquiredAt,
        expiresAt: sanitizedExpiresAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

let inProcessLockTail: Promise<void> = Promise.resolve();
let degradedLockWarningEmitted = false;

interface ActiveFallbackLeaseHandle {
  token: string;
  stopRenewal: () => void;
}

let activeLocalLease: ActiveFallbackLeaseHandle | null = null;

function releaseFallbackLease(storage: Storage | null, token: string): void {
  if (activeLocalLease?.token === token) {
    activeLocalLease.stopRenewal();
    activeLocalLease = null;
  }
  if (!storage) return;
  try {
    const current = readFallbackLease(storage);
    if (current && current.owner === STUDIO_TAB_ID && current.token === token) {
      storage.removeItem(IDB_WRITE_LEASE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors on cleanup
  }
}

export function releaseHeldFallbackWriteLease(): void {
  if (!activeLocalLease) return;
  releaseFallbackLease(getSafeLocalStorage(), activeLocalLease.token);
}

function warnDegradedLockingOnce(reason: string): void {
  if (degradedLockWarningEmitted) return;
  degradedLockWarningEmitted = true;
  if (typeof console !== 'undefined' && typeof console.warn === 'function') {
    console.warn(`[TaleBound tabSync] ${reason}`);
  }
}

/**
 * Best-effort cross-tab lease using localStorage when Web Locks API is unavailable.
 * NOTE: localStorage does NOT provide true hardware/browser compare-and-swap atomicity.
 * Authoritative lost-update protection is enforced by IndexedDB's single-threaded
 * readwrite transaction and monotonic revision check (`RevisionConflictError`).
 */
async function runWithFallbackLease<T>(
  task: () => Promise<T>,
  options?: IdbWriteLockOptions,
): Promise<T> {
  const storage = getSafeLocalStorage();
  if (!storage) {
    warnDegradedLockingOnce(
      'Web Locks API ve localStorage kullanılamıyor; yazma koruması yalnızca sekme içi kuyruk ve IndexedDB revizyon kontrolüyle sürdürülüyor.',
    );
    return task();
  }

  const leaseTtlMs = Math.max(200, options?.leaseTtlMs ?? FALLBACK_LEASE_TTL_MS);
  const acquireTimeoutMs = Math.max(250, options?.acquireTimeoutMs ?? FALLBACK_LEASE_ACQUIRE_TIMEOUT_MS);
  const settleMs = Math.max(0, options?.settleMs ?? FALLBACK_LEASE_SETTLE_MS);
  const maxFutureMs = Math.max(MAX_PLAUSIBLE_LEASE_FUTURE_MS, leaseTtlMs * 3);
  const token = `${STUDIO_TAB_ID}:${Date.now()}:${Math.random().toString(36).slice(2, 10)}`;
  const deadline = Date.now() + acquireTimeoutMs;
  let acquired = false;

  while (Date.now() < deadline) {
    const now = Date.now();
    const existing = readFallbackLease(storage, now, maxFutureMs);
    if (!existing || existing.expiresAt <= now) {
      const candidate: FallbackWriteLease = {
        owner: STUDIO_TAB_ID,
        token,
        acquiredAt: now,
        expiresAt: now + leaseTtlMs,
      };
      try {
        storage.setItem(IDB_WRITE_LEASE_STORAGE_KEY, JSON.stringify(candidate));
        if (settleMs > 0) {
          await sleepMs(settleMs);
        }
        const confirmed = readFallbackLease(storage, Date.now(), maxFutureMs);
        if (confirmed && confirmed.owner === STUDIO_TAB_ID && confirmed.token === token) {
          acquired = true;
          break;
        }
      } catch {
        warnDegradedLockingOnce(
          'localStorage yazma kilidi oluşturulamadı (kota/güvenlik kısıtı); IndexedDB revizyon kontrolü aktif kalmaya devam ediyor.',
        );
        return task();
      }
    }

    const jitter = Math.floor(Math.random() * 14);
    await sleepMs(FALLBACK_LEASE_RETRY_BASE_MS + jitter);
  }

  if (!acquired) {
    throw new Error(
      'Başka bir sekme veritabanı yazma kilidini uzun süre tuttuğu için işlem zaman aşımına uğradı. Lütfen tekrar deneyin.',
    );
  }

  let renewTimer: ReturnType<typeof setInterval> | null = null;
  let stopped = false;

  const stopRenewal = () => {
    stopped = true;
    if (renewTimer !== null) {
      clearInterval(renewTimer);
      renewTimer = null;
    }
  };

  activeLocalLease = {token, stopRenewal};

  const renewEveryMs = Math.max(50, Math.floor(leaseTtlMs / 3));
  renewTimer = setInterval(() => {
    if (stopped) return;
    try {
      const now = Date.now();
      const current = readFallbackLease(storage, now, maxFutureMs);
      if (!current || current.owner !== STUDIO_TAB_ID || current.token !== token) {
        // Another tab took over after expiry/throttling: stop renewing so we never clobber it
        stopRenewal();
        warnDegradedLockingOnce(
          'Yedek yazma kilidinin sahipliği başka bir sekme tarafından devralındı; IndexedDB revizyon kontrolü çakışmayı denetleyecektir.',
        );
        return;
      }
      storage.setItem(
        IDB_WRITE_LEASE_STORAGE_KEY,
        JSON.stringify({
          owner: STUDIO_TAB_ID,
          token,
          acquiredAt: current.acquiredAt,
          expiresAt: now + leaseTtlMs,
        } satisfies FallbackWriteLease),
      );
    } catch {
      stopRenewal();
    }
  }, renewEveryMs);

  try {
    return await task();
  } finally {
    stopRenewal();
    releaseFallbackLease(storage, token);
  }
}

export function hasWebLocksSupport(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.locks) &&
    typeof navigator.locks.request === 'function'
  );
}

function isWebLocksUnsupportedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as {name?: unknown}).name;
  return name === 'NotSupportedError' || name === 'SecurityError';
}

/**
 * Coordinates IndexedDB writes cleanly:
 * 1. Serializes all tasks within the current tab using an in-process mutex queue.
 * 2. Coordinates across tabs via Web Locks API when supported (true exclusive lock),
 *    or a best-effort TTL-guarded localStorage lease fallback otherwise.
 *    NOTE: Authoritative lost-update protection always comes from IndexedDB's
 *    readwrite transaction + monotonic revision check.
 */
export async function runWithIdbWriteLock<T>(
  task: () => Promise<T>,
  options?: IdbWriteLockOptions,
): Promise<T> {
  const prevTail = inProcessLockTail;
  let releaseInProcess!: () => void;
  inProcessLockTail = new Promise<void>((resolve) => {
    releaseInProcess = resolve;
  });

  await prevTail;
  try {
    if (hasWebLocksSupport()) {
      let taskInvoked = false;
      try {
        return await navigator.locks.request(IDB_WRITE_LOCK_NAME, async () => {
          taskInvoked = true;
          return task();
        });
      } catch (err) {
        if (!taskInvoked && isWebLocksUnsupportedError(err)) {
          warnDegradedLockingOnce(
            'Web Locks API bu bağlamda kullanılamadı; yedek sekme kilidi mekanizmasına geçiliyor.',
          );
          return await runWithFallbackLease(task, options);
        }
        throw err;
      }
    }
    return await runWithFallbackLease(task, options);
  } finally {
    releaseInProcess();
  }
}

export function broadcastTabSync(
  type: StudioTabSyncMessage['type'],
  extra?: {reason?: TabSyncReason; updatedAt?: number; revision?: number},
): void {
  if (typeof window === 'undefined') return;
  const payload: StudioTabSyncMessage = {
    type,
    tabId: STUDIO_TAB_ID,
    msgId: nextMsgId(),
    timestamp: Date.now(),
    reason: extra?.reason,
    updatedAt: extra?.updatedAt,
    revision: extra?.revision,
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(TAB_SYNC_CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel restriction errors
  }

  try {
    if (window.localStorage) {
      window.localStorage.setItem(TAB_SYNC_STORAGE_KEY, JSON.stringify(payload));
    }
  } catch {
    // Ignore localStorage quota/iframe errors
  }
}

export function subscribeStudioTabSync(
  onMessage: (message: StudioTabSyncMessage) => void,
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const seenMsgIds = new Set<string>();
  let byeBroadcasted = false;

  const dispatch = (candidate: unknown) => {
    const validated = parseStudioTabSyncMessage(candidate);
    if (!validated || seenMsgIds.has(validated.msgId)) {
      return;
    }
    seenMsgIds.add(validated.msgId);
    if (seenMsgIds.size > 200) {
      const first = seenMsgIds.values().next().value;
      if (first) seenMsgIds.delete(first);
    }
    onMessage(validated);
  };

  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(TAB_SYNC_CHANNEL_NAME);
      channel.onmessage = (event) => {
        dispatch(event.data);
      };
    }
  } catch {
    channel = null;
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== TAB_SYNC_STORAGE_KEY || !event.newValue) return;
    try {
      dispatch(JSON.parse(event.newValue));
    } catch {
      // Ignore malformed JSON
    }
  };

  const emitByeOnce = () => {
    if (!byeBroadcasted) {
      byeBroadcasted = true;
      broadcastTabSync('bye');
    }
  };

  const handlePageUnload = (event: Event) => {
    if ('persisted' in event && Boolean((event as PageTransitionEvent).persisted)) {
      return;
    }
    // Only release active fallback lease on actual tab teardown/navigation
    releaseHeldFallbackWriteLease();
    emitByeOnce();
  };

  const handlePageShow = (event: PageTransitionEvent) => {
    if (event.persisted) {
      byeBroadcasted = false;
      broadcastTabSync('hello');
    }
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener('pagehide', handlePageUnload);
  window.addEventListener('beforeunload', handlePageUnload);
  window.addEventListener('pageshow', handlePageShow);

  broadcastTabSync('hello');

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener('pagehide', handlePageUnload);
    window.removeEventListener('beforeunload', handlePageUnload);
    window.removeEventListener('pageshow', handlePageShow);
    if (channel) {
      try {
        channel.close();
      } catch {
        // ignore
      }
    }
    // Emit bye notification on listener teardown without dropping an in-flight write lock
    emitByeOnce();
  };
}
