import {useCallback, useEffect, useRef, useState} from 'react';
import type {MutableRefObject} from 'react';
import {getAsset} from '../../db/indexedDb';
import {TaleboundProject} from '../../types/project';
import {collectVisibleProjectAssetIds} from '../../utils/virtualFs';

const MAX_ACTIVE_OBJECT_URLS = 48;
const MAX_ACTIVE_OBJECT_URL_BYTES = 160 * 1024 * 1024; // 160 MB

interface UseAssetUrlCacheParams {
  project: TaleboundProject | null;
  mountedRef: MutableRefObject<boolean>;
}

export function useAssetUrlCache({project, mountedRef}: UseAssetUrlCacheParams) {
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});

  const lruUrlsRef = useRef<Map<string, string>>(new Map());
  const urlSizesRef = useRef<Map<string, number>>(new Map());
  const totalUrlBytesRef = useRef<number>(0);
  const pinnedAssetIdsRef = useRef<Set<string>>(new Set());
  const manualPinCountsRef = useRef<Map<string, number>>(new Map());
  const inflightUrlMapRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const assetGenRef = useRef<Map<string, number>>(new Map());
  const urlEpochRef = useRef<number>(0);
  const lastVisibleSigRef = useRef<string>('');

  const isAssetPinned = useCallback((assetId: string) => {
    return (
      pinnedAssetIdsRef.current.has(assetId) ||
      (manualPinCountsRef.current.get(assetId) ?? 0) > 0
    );
  }, []);

  const getAssetGen = useCallback((assetId: string) => {
    return assetGenRef.current.get(assetId) ?? 0;
  }, []);

  const bumpAssetGen = useCallback((assetId: string) => {
    assetGenRef.current.set(assetId, (assetGenRef.current.get(assetId) ?? 0) + 1);
  }, []);

  const touchLruUrl = useCallback((assetId: string) => {
    const existing = lruUrlsRef.current.get(assetId);
    if (existing) {
      lruUrlsRef.current.delete(assetId);
      lruUrlsRef.current.set(assetId, existing);
    }
    return existing ?? null;
  }, []);

  const deleteAndRevokeEntry = useCallback((assetId: string): boolean => {
    const url = lruUrlsRef.current.get(assetId);
    if (!url) return false;
    lruUrlsRef.current.delete(assetId);
    const size = urlSizesRef.current.get(assetId) ?? 0;
    urlSizesRef.current.delete(assetId);
    totalUrlBytesRef.current = Math.max(0, totalUrlBytesRef.current - size);
    URL.revokeObjectURL(url);
    return true;
  }, []);

  const evictExcessUrls = useCallback(
    (protectIds?: Set<string>): string[] => {
      const evictedIds: string[] = [];
      if (
        lruUrlsRef.current.size <= MAX_ACTIVE_OBJECT_URLS &&
        totalUrlBytesRef.current <= MAX_ACTIVE_OBJECT_URL_BYTES
      ) {
        return evictedIds;
      }
      for (const [id] of Array.from(lruUrlsRef.current.entries())) {
        if (
          lruUrlsRef.current.size <= MAX_ACTIVE_OBJECT_URLS &&
          totalUrlBytesRef.current <= MAX_ACTIVE_OBJECT_URL_BYTES
        ) {
          break;
        }
        if (isAssetPinned(id) || protectIds?.has(id)) {
          continue;
        }
        if (deleteAndRevokeEntry(id)) {
          evictedIds.push(id);
        }
      }
      return evictedIds;
    },
    [deleteAndRevokeEntry, isAssetPinned],
  );

  const fetchAndRegisterUrl = useCallback(
    (assetId: string, epochAtRequest: number): Promise<string | null> => {
      const cached = touchLruUrl(assetId);
      if (cached) {
        return Promise.resolve(cached);
      }
      const existingPromise = inflightUrlMapRef.current.get(assetId);
      if (existingPromise) {
        return existingPromise;
      }

      const genAtRequest = getAssetGen(assetId);
      let promise!: Promise<string | null>;
      promise = (async () => {
        try {
          const record = await getAsset(assetId);
          if (
            !record ||
            !mountedRef.current ||
            urlEpochRef.current !== epochAtRequest ||
            getAssetGen(assetId) !== genAtRequest
          ) {
            return null;
          }
          const alreadyCached = touchLruUrl(assetId);
          if (alreadyCached) {
            return alreadyCached;
          }
          const url = URL.createObjectURL(record.blob);
          const blobBytes = typeof record.blob?.size === 'number' && record.blob.size > 0
            ? record.blob.size
            : (typeof record.size === 'number' && record.size > 0 ? record.size : 0);
          lruUrlsRef.current.set(assetId, url);
          urlSizesRef.current.set(assetId, blobBytes);
          totalUrlBytesRef.current += blobBytes;
          return url;
        } finally {
          if (inflightUrlMapRef.current.get(assetId) === promise) {
            inflightUrlMapRef.current.delete(assetId);
          }
        }
      })();

      inflightUrlMapRef.current.set(assetId, promise);
      return promise;
    },
    [getAssetGen, mountedRef, touchLruUrl],
  );

  const ensureAssetUrlsBatch = useCallback(
    async (assetIds: (string | null | undefined)[]) => {
      const requestedUnique = Array.from(
        new Set(assetIds.filter((id): id is string => Boolean(id))),
      );
      if (requestedUnique.length === 0) return;

      const uniqueMissing: string[] = [];
      for (const id of requestedUnique) {
        const hit = touchLruUrl(id);
        if (!hit) {
          uniqueMissing.push(id);
        }
      }
      if (uniqueMissing.length === 0) return;

      const epochAtStart = urlEpochRef.current;
      const genSnapshot = new Map<string, number>();
      for (const id of uniqueMissing) {
        genSnapshot.set(id, getAssetGen(id));
      }

      const entries = await Promise.all(
        uniqueMissing.map(async (id) => {
          const url = await fetchAndRegisterUrl(id, epochAtStart);
          return [id, url] as const;
        }),
      );

      if (!mountedRef.current || urlEpochRef.current !== epochAtStart) {
        return;
      }

      const resolvedBatch: Record<string, string> = {};
      for (const [id, url] of entries) {
        if (url && getAssetGen(id) === genSnapshot.get(id) && lruUrlsRef.current.get(id) === url) {
          resolvedBatch[id] = url;
        }
      }

      const protectSet = new Set(
        requestedUnique.slice(Math.max(0, requestedUnique.length - MAX_ACTIVE_OBJECT_URLS)),
      );
      const evictedIds = evictExcessUrls(protectSet);

      if (Object.keys(resolvedBatch).length > 0 || evictedIds.length > 0) {
        setAssetUrls((prev) => {
          const next = {...prev};
          let changed = false;
          for (const evictedId of evictedIds) {
            if (evictedId in next) {
              delete next[evictedId];
              changed = true;
            }
          }
          for (const [id, url] of Object.entries(resolvedBatch)) {
            if (next[id] !== url) {
              next[id] = url;
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      }
    },
    [evictExcessUrls, fetchAndRegisterUrl, getAssetGen, mountedRef, touchLruUrl],
  );

  const ensureAssetUrl = useCallback(
    async (assetId: string | null) => {
      if (!assetId) return;
      await ensureAssetUrlsBatch([assetId]);
    },
    [ensureAssetUrlsBatch],
  );

  const pinAssetUrls = useCallback((assetIds: (string | null | undefined)[]) => {
    for (const id of assetIds) {
      if (!id) continue;
      manualPinCountsRef.current.set(id, (manualPinCountsRef.current.get(id) ?? 0) + 1);
    }
  }, []);

  const unpinAssetUrls = useCallback(
    (assetIds: (string | null | undefined)[]) => {
      let anyDropped = false;
      for (const id of assetIds) {
        if (!id) continue;
        const count = manualPinCountsRef.current.get(id) ?? 0;
        if (count <= 1) {
          if (manualPinCountsRef.current.delete(id)) {
            anyDropped = true;
          }
        } else {
          manualPinCountsRef.current.set(id, count - 1);
        }
      }
      if (anyDropped && mountedRef.current) {
        const evictedIds = evictExcessUrls();
        if (evictedIds.length > 0) {
          setAssetUrls((prev) => {
            const next = {...prev};
            let changed = false;
            for (const evictedId of evictedIds) {
              if (evictedId in next) {
                delete next[evictedId];
                changed = true;
              }
            }
            return changed ? next : prev;
          });
        }
      }
    },
    [evictExcessUrls, mountedRef],
  );

  const revokeAssetUrl = useCallback(
    (assetId: string) => {
      bumpAssetGen(assetId);
      inflightUrlMapRef.current.delete(assetId);
      pinnedAssetIdsRef.current.delete(assetId);
      if (deleteAndRevokeEntry(assetId) && mountedRef.current) {
        setAssetUrls((prev) => {
          if (!(assetId in prev)) return prev;
          const next = {...prev};
          delete next[assetId];
          return next;
        });
      }
    },
    [bumpAssetGen, deleteAndRevokeEntry, mountedRef],
  );

  const revokeAllUrls = useCallback(() => {
    urlEpochRef.current += 1;
    lastVisibleSigRef.current = '';
    inflightUrlMapRef.current.clear();
    lruUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    lruUrlsRef.current.clear();
    urlSizesRef.current.clear();
    totalUrlBytesRef.current = 0;
    pinnedAssetIdsRef.current.clear();
    manualPinCountsRef.current.clear();
    assetGenRef.current.clear();
    if (mountedRef.current) {
      setAssetUrls({});
    }
  }, [mountedRef]);

  // Lazy-load object URLs for currently visible/active assets and pin them in LRU cache.
  // Deduplicate by signature so typing in dialogue/titles does not re-scan or churn state.
  useEffect(() => {
    if (!project) {
      pinnedAssetIdsRef.current.clear();
      lastVisibleSigRef.current = '';
      return;
    }
    const visibleIds = collectVisibleProjectAssetIds(project);
    const sig = [...visibleIds].sort().join('\u0000');
    if (sig === lastVisibleSigRef.current && (visibleIds.length === 0 || lruUrlsRef.current.size > 0)) {
      return;
    }
    lastVisibleSigRef.current = sig;
    pinnedAssetIdsRef.current = new Set(visibleIds);
    void ensureAssetUrlsBatch(visibleIds);
  }, [project, ensureAssetUrlsBatch]);

  // Guarantee Object URL cleanup on unmount even if caller does not invoke revokeAllUrls.
  useEffect(() => {
    const lruMap = lruUrlsRef.current;
    const sizeMap = urlSizesRef.current;
    const inflightMap = inflightUrlMapRef.current;
    const pinnedSet = pinnedAssetIdsRef.current;
    const manualPins = manualPinCountsRef.current;
    const genMap = assetGenRef.current;
    return () => {
      urlEpochRef.current += 1;
      lastVisibleSigRef.current = '';
      inflightMap.clear();
      lruMap.forEach((url) => URL.revokeObjectURL(url));
      lruMap.clear();
      sizeMap.clear();
      totalUrlBytesRef.current = 0;
      pinnedSet.clear();
      manualPins.clear();
      genMap.clear();
      setAssetUrls({});
    };
  }, []);

  const getCacheStats = useCallback(() => {
    return {
      count: lruUrlsRef.current.size,
      bytes: totalUrlBytesRef.current,
      maxCount: MAX_ACTIVE_OBJECT_URLS,
      maxBytes: MAX_ACTIVE_OBJECT_URL_BYTES,
      inflight: inflightUrlMapRef.current.size,
    };
  }, []);

  return {
    assetUrls,
    ensureAssetUrl,
    ensureAssetUrlsBatch,
    pinAssetUrls,
    unpinAssetUrls,
    revokeAssetUrl,
    revokeAllUrls,
    getCacheStats,
  };
}
