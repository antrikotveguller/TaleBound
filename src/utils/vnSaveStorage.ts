/**
 * Safe origin-isolated IndexedDB mirror for Visual Novel save slots.
 * localStorage remains the fast synchronous cache; IndexedDB provides durable
 * larger storage across browser sessions with silent fallback if unavailable.
 */

const DB_NAME_PREFIX = 'talebound_vn_saves_db_';
const STORE_NAME = 'slots';
const DB_VERSION = 1;

function openSaveDb(gameKey: string): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined' || !indexedDB) {
        resolve(null);
        return;
      }
      const req = indexedDB.open(`${DB_NAME_PREFIX}${gameKey}`, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function mirrorSavesToIndexedDb(gameKey: string, payloadJson: string): Promise<boolean> {
  const db = await openSaveDb(gameKey);
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(payloadJson, 'snapshot');
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function readSavesFromIndexedDb(gameKey: string): Promise<string | null> {
  const db = await openSaveDb(gameKey);
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get('snapshot');
      req.onsuccess = () => {
        if (typeof req.result === 'string' && req.result.length > 0) {
          db.close();
          resolve(req.result);
          return;
        }
        try {
          const fallbackReq = store.get('all');
          fallbackReq.onsuccess = () => {
            db.close();
            resolve(typeof fallbackReq.result === 'string' ? fallbackReq.result : null);
          };
          fallbackReq.onerror = () => {
            db.close();
            resolve(null);
          };
        } catch {
          db.close();
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}
