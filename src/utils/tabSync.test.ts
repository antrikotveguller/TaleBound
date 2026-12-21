// @vitest-environment jsdom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  broadcastTabSync,
  hasWebLocksSupport,
  IDB_WRITE_LEASE_STORAGE_KEY,
  parseStudioTabSyncMessage,
  releaseHeldFallbackWriteLease,
  runWithIdbWriteLock,
  STUDIO_TAB_ID,
  subscribeStudioTabSync,
} from './tabSync';

describe('tabSync coordination & runtime message validation', () => {
  const originalLocksDescriptor = Object.getOwnPropertyDescriptor(navigator, 'locks');

  beforeEach(() => {
    window.localStorage.clear();
    releaseHeldFallbackWriteLease();
  });

  afterEach(() => {
    releaseHeldFallbackWriteLease();
    window.localStorage.clear();
    if (originalLocksDescriptor) {
      Object.defineProperty(navigator, 'locks', originalLocksDescriptor);
    } else {
      Object.defineProperty(navigator, 'locks', {
        value: undefined,
        configurable: true,
      });
    }
    vi.restoreAllMocks();
  });

  describe('parseStudioTabSyncMessage', () => {
    it('accepts valid peer sync messages including revision metadata', () => {
      const msg = parseStudioTabSyncMessage({
        type: 'db-updated',
        tabId: 'peer_tab_1',
        msgId: 'peer_tab_1:1:1700000000000',
        timestamp: 1700000000000,
        reason: 'save',
        updatedAt: 1700000000100,
        revision: 4,
      });

      expect(msg).toEqual({
        type: 'db-updated',
        tabId: 'peer_tab_1',
        msgId: 'peer_tab_1:1:1700000000000',
        timestamp: 1700000000000,
        reason: 'save',
        updatedAt: 1700000000100,
        revision: 4,
      });
    });

    it('rejects self messages, unknown types, invalid revisions, invalid reasons, and malformed payloads', () => {
      const base = {
        type: 'db-updated',
        tabId: 'peer_tab_1',
        msgId: 'msg_1',
        timestamp: Date.now(),
        reason: 'save',
        revision: 2,
      };

      expect(parseStudioTabSyncMessage(null)).toBeNull();
      expect(parseStudioTabSyncMessage('not-an-object')).toBeNull();
      expect(parseStudioTabSyncMessage([])).toBeNull();
      expect(parseStudioTabSyncMessage({...base, tabId: STUDIO_TAB_ID})).toBeNull();
      expect(parseStudioTabSyncMessage({...base, tabId: ''})).toBeNull();
      expect(parseStudioTabSyncMessage({...base, msgId: ''})).toBeNull();
      expect(parseStudioTabSyncMessage({...base, type: 'evil-type'})).toBeNull();
      expect(parseStudioTabSyncMessage({...base, reason: 'drop-table'})).toBeNull();
      expect(parseStudioTabSyncMessage({...base, timestamp: -10})).toBeNull();
      expect(parseStudioTabSyncMessage({...base, timestamp: Number.NaN})).toBeNull();
      expect(parseStudioTabSyncMessage({...base, revision: 0})).toBeNull();
      expect(parseStudioTabSyncMessage({...base, revision: 1.5})).toBeNull();
      expect(parseStudioTabSyncMessage({...base, updatedAt: -1})).toBeNull();
    });
  });

  describe('runWithIdbWriteLock', () => {
    it('uses Web Locks API when available', async () => {
      const requestMock = vi.fn(
        async (_name: string, cb: () => Promise<unknown>) => cb(),
      );
      Object.defineProperty(navigator, 'locks', {
        value: {request: requestMock},
        configurable: true,
      });

      expect(hasWebLocksSupport()).toBe(true);
      const res = await runWithIdbWriteLock(async () => 'locked-result');
      expect(res).toBe('locked-result');
      expect(requestMock).toHaveBeenCalledTimes(1);
    });

    it('serializes writes and coordinates via localStorage lease when Web Locks API is unavailable', async () => {
      Object.defineProperty(navigator, 'locks', {
        value: undefined,
        configurable: true,
      });
      expect(hasWebLocksSupport()).toBe(false);

      const timeline: string[] = [];
      let leaseObservedInsideTask = false;

      const task1 = runWithIdbWriteLock(async () => {
        timeline.push('t1-start');
        leaseObservedInsideTask = Boolean(
          window.localStorage.getItem(IDB_WRITE_LEASE_STORAGE_KEY),
        );
        await new Promise((r) => setTimeout(r, 35));
        timeline.push('t1-end');
        return 1;
      });

      const task2 = runWithIdbWriteLock(async () => {
        timeline.push('t2-start');
        await new Promise((r) => setTimeout(r, 10));
        timeline.push('t2-end');
        return 2;
      });

      const results = await Promise.all([task1, task2]);
      expect(results).toEqual([1, 2]);
      expect(leaseObservedInsideTask).toBe(true);
      expect(timeline).toEqual(['t1-start', 't1-end', 't2-start', 't2-end']);
      expect(window.localStorage.getItem(IDB_WRITE_LEASE_STORAGE_KEY)).toBeNull();
    });

    it('recovers from an expired fallback lease left behind by a crashed peer tab', async () => {
      Object.defineProperty(navigator, 'locks', {
        value: undefined,
        configurable: true,
      });

      window.localStorage.setItem(
        IDB_WRITE_LEASE_STORAGE_KEY,
        JSON.stringify({
          owner: 'crashed_tab',
          token: 'stale_token',
          expiresAt: Date.now() - 1000,
        }),
      );

      const value = await runWithIdbWriteLock(async () => 'recovered');
      expect(value).toBe('recovered');
      expect(window.localStorage.getItem(IDB_WRITE_LEASE_STORAGE_KEY)).toBeNull();
    });
  });

  describe('subscribeStudioTabSync', () => {
    it('validates storage sync events, deduplicates msgId, and emits bye on pagehide', () => {
      const received: unknown[] = [];
      const unsubscribe = subscribeStudioTabSync((msg) => {
        received.push(msg);
      });

      const validPayload = {
        type: 'db-updated',
        tabId: 'other_tab',
        msgId: 'other_tab:1:1700000000000',
        timestamp: Date.now(),
        reason: 'import',
        revision: 7,
      };

      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'talebound_tab_sync_event',
          newValue: JSON.stringify(validPayload),
        }),
      );
      // Duplicate msgId ignored
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'talebound_tab_sync_event',
          newValue: JSON.stringify(validPayload),
        }),
      );
      // Malformed payload ignored
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'talebound_tab_sync_event',
          newValue: '{"type":"db-updated","tabId":"other_tab","revision":-5}',
        }),
      );

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({type: 'db-updated', revision: 7, reason: 'import'});

      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
      window.dispatchEvent(new Event('pagehide'));
      const byeCalls = setItemSpy.mock.calls.filter(
        ([k, v]) => k === 'talebound_tab_sync_event' && typeof v === 'string' && v.includes('"bye"'),
      );
      expect(byeCalls).toHaveLength(1);

      unsubscribe();
      broadcastTabSync('ack', {revision: 3});
    });

    it('releases fallback lease on pagehide/beforeunload, but unsubscribe alone does NOT drop an in-flight write lock', async () => {
      Object.defineProperty(navigator, 'locks', {
        value: undefined,
        configurable: true,
      });

      let releaseTask!: () => void;
      const taskGate = new Promise<void>((resolve) => {
        releaseTask = resolve;
      });
      let taskEntered!: () => void;
      const enteredPromise = new Promise<void>((resolve) => {
        taskEntered = resolve;
      });

      const unsubscribeA = subscribeStudioTabSync(() => {});
      const unsubscribeB = subscribeStudioTabSync(() => {});

      const lockPromise = runWithIdbWriteLock(
        async () => {
          taskEntered();
          await taskGate;
          return 'done';
        },
        {settleMs: 0},
      );

      try {
        await enteredPromise;
        expect(window.localStorage.getItem(IDB_WRITE_LEASE_STORAGE_KEY)).not.toBeNull();

        // Listener teardown (e.g. React remount / StrictMode) must NOT release active write lease
        unsubscribeA();
        expect(window.localStorage.getItem(IDB_WRITE_LEASE_STORAGE_KEY)).not.toBeNull();

        // Actual tab unload (pagehide) on active subscriber DOES release active fallback lease immediately
        window.dispatchEvent(new Event('pagehide'));
        expect(window.localStorage.getItem(IDB_WRITE_LEASE_STORAGE_KEY)).toBeNull();
      } finally {
        releaseTask();
        unsubscribeB();
      }

      expect(await lockPromise).toBe('done');
    });

    it('recovers from corrupted far-future lease timestamps and never deletes another tab lease on release', async () => {
      Object.defineProperty(navigator, 'locks', {
        value: undefined,
        configurable: true,
      });

      // Corrupted far-future lease must be treated as expired to prevent permanent deadlock
      window.localStorage.setItem(
        IDB_WRITE_LEASE_STORAGE_KEY,
        JSON.stringify({
          owner: 'corrupted_tab',
          token: 'bad_future_token',
          expiresAt: Date.now() + 999_999_999,
        }),
      );

      const result = await runWithIdbWriteLock(
        async () => {
          // Simulate lease expiring & another tab legitimately claiming a new token while task runs
          window.localStorage.setItem(
            IDB_WRITE_LEASE_STORAGE_KEY,
            JSON.stringify({
              owner: 'newer_peer_tab',
              token: 'peer_token_new',
              acquiredAt: Date.now(),
              expiresAt: Date.now() + 5000,
            }),
          );
          return 'finished-late';
        },
        {settleMs: 0, leaseTtlMs: 250},
      );

      expect(result).toBe('finished-late');
      // Our cleanup must NOT erase the newer peer tab's lease!
      const remaining = JSON.parse(
        window.localStorage.getItem(IDB_WRITE_LEASE_STORAGE_KEY) || 'null',
      ) as {owner: string; token: string} | null;
      expect(remaining?.owner).toBe('newer_peer_tab');
      expect(remaining?.token).toBe('peer_token_new');
    });

    it('falls back cleanly when Web Locks API throws SecurityError before task execution', async () => {
      const requestMock = vi.fn(async () => {
        throw new DOMException('Web Locks blocked in sandboxed context', 'SecurityError');
      });
      Object.defineProperty(navigator, 'locks', {
        value: {request: requestMock},
        configurable: true,
      });

      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const val = await runWithIdbWriteLock(async () => 'fallback-ok', {settleMs: 0});
      expect(val).toBe('fallback-ok');
      expect(requestMock).toHaveBeenCalledTimes(1);
      expect(window.localStorage.getItem(IDB_WRITE_LEASE_STORAGE_KEY)).toBeNull();
      warnSpy.mockRestore();
    });
  });
});
