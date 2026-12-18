import type { LocalDatabase } from './seed';

const API_ENDPOINT = '/api/system-save';
const IDB_NAME = 'abware_leaderboard_idb';
const IDB_STORE = 'kv';
const IDB_DB_KEY = 'local_database';

export interface SystemReadResult {
  available: boolean;
  exists: boolean;
  filePath?: string;
  savedAt?: string;
  data?: LocalDatabase;
}

export interface SystemWriteResult {
  ok: boolean;
  available: boolean;
  filePath?: string;
  savedAt?: string;
  error?: string;
}

function isValidLocalDb(value: unknown): value is LocalDatabase {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Partial<LocalDatabase>;
  return (
    typeof obj.settings === 'object' &&
    obj.settings !== null &&
    Array.isArray(obj.batches) &&
    Array.isArray(obj.students) &&
    Array.isArray(obj.teams)
  );
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function readDbFromIndexedDb(): Promise<LocalDatabase | null> {
  const idb = await openIdb();
  if (!idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_DB_KEY);
      req.onsuccess = () => {
        idb.close();
        resolve(isValidLocalDb(req.result) ? req.result : null);
      };
      req.onerror = () => {
        idb.close();
        resolve(null);
      };
    } catch {
      idb.close();
      resolve(null);
    }
  });
}

export async function writeDbToIndexedDb(db: LocalDatabase): Promise<boolean> {
  const idb = await openIdb();
  if (!idb) return false;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(db, IDB_DB_KEY);
      tx.oncomplete = () => {
        idb.close();
        resolve(true);
      };
      tx.onerror = () => {
        idb.close();
        resolve(false);
      };
    } catch {
      idb.close();
      resolve(false);
    }
  });
}

export async function loadFromSystemDisk(): Promise<SystemReadResult> {
  try {
    const res = await fetch(API_ENDPOINT, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return { available: false, exists: false };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { available: false, exists: false };
    }
    const payload = (await res.json()) as {
      exists?: boolean;
      filePath?: string;
      savedAt?: string;
      data?: unknown;
    };
    return {
      available: true,
      exists: Boolean(payload.exists && isValidLocalDb(payload.data)),
      filePath: payload.filePath,
      savedAt: payload.savedAt,
      data: isValidLocalDb(payload.data) ? payload.data : undefined,
    };
  } catch {
    return { available: false, exists: false };
  }
}

export async function saveToSystemDisk(db: LocalDatabase): Promise<SystemWriteResult> {
  try {
    const res = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: db }),
    });
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const errBody = (await res.json()) as { error?: string };
        if (errBody.error) msg = errBody.error;
      } catch {
        // Ignore JSON parse failure
      }
      return {
        ok: false,
        available: res.status !== 404,
        error: msg,
      };
    }
    const payload = (await res.json()) as {
      ok?: boolean;
      filePath?: string;
      savedAt?: string;
    };
    return {
      ok: Boolean(payload.ok),
      available: true,
      filePath: payload.filePath,
      savedAt: payload.savedAt,
    };
  } catch (err) {
    return {
      ok: false,
      available: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export function beaconSaveToSystemDisk(db: LocalDatabase): void {
  try {
    if (typeof navigator === 'undefined' || !navigator.sendBeacon) return;
    const blob = new Blob([JSON.stringify({ data: db })], {
      type: 'application/json',
    });
    navigator.sendBeacon(API_ENDPOINT, blob);
  } catch {
    // Ignore beacon error on unload
  }
}
