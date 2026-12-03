import { CURRENT_SCHEMA_VERSION, createSampleSnapshot } from '../data/sampleData';
import type { FinSimStateSnapshot } from '../types/finance';

const DB_NAME = 'FinSimDB';
const DB_VERSION = 1;
const STORE_NAME = 'app_snapshots';
const PRIMARY_KEY = 'primary_workspace';

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

export async function saveSnapshotToDb(snapshot: FinSimStateSnapshot): Promise<void> {
  const payload: FinSimStateSnapshot = {
    ...snapshot,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
  };

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(payload, PRIMARY_KEY);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Fallback to localStorage if IndexedDB is blocked in private mode
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('finsim_fallback_snapshot', JSON.stringify(payload));
    }
  }
}

export async function loadSnapshotFromDb(): Promise<FinSimStateSnapshot | null> {
  try {
    const db = await openDatabase();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(PRIMARY_KEY);
      req.onsuccess = () => {
        db.close();
        resolve(req.result ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });

    if (raw) {
      const validated = validateAndMigrateSnapshot(raw);
      if (validated.ok && validated.data) {
        return validated.data;
      }
    }
  } catch {
    if (typeof localStorage !== 'undefined') {
      const str = localStorage.getItem('finsim_fallback_snapshot');
      if (str) {
        try {
          const validated = validateAndMigrateSnapshot(JSON.parse(str));
          if (validated.ok && validated.data) return validated.data;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

export async function clearSnapshotDb(): Promise<void> {
