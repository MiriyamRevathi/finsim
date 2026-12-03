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
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(PRIMARY_KEY);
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
    // Ignore
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('finsim_fallback_snapshot');
  }
}

export interface SnapshotValidationResult {
  ok: boolean;
  data?: FinSimStateSnapshot;
  warnings: string[];
  error?: string;
}

/**
 * Validates and safely migrates an imported JSON object into a valid FinSimStateSnapshot.
 * Recovers missing optional sections using safe defaults while rejecting corrupted payloads.
 */
export function validateAndMigrateSnapshot(raw: unknown): SnapshotValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, warnings: [], error: 'Import file must be a valid JSON object.' };
  }

  const obj = raw as Record<string, unknown>;
  const warnings: string[] = [];
  const defaults = createSampleSnapshot();

  // Basic structural verification: must contain at least one recognized FinSim collection
  const knownKeys = ['transactions', 'budgets', 'assets', 'liabilities', 'preferences', 'portfolios', 'loans'];
  const hasKnownKey = knownKeys.some((k) => k in obj);
  if (!hasKnownKey) {
    return {
      ok: false,
      warnings: [],
      error: 'Unrecognized JSON structure. Expected FinSim backup fields (transactions, budgets, assets, etc.).',
    };
  }

  const pickArray = <T>(key: string, fallback: T[]): T[] => {
    if (Array.isArray(obj[key])) return obj[key] as T[];
    if (key in obj) warnings.push(`Field "${key}" was invalid and reset to empty list.`);
    return fallback;
  };

  const prefsRaw = obj.preferences && typeof obj.preferences === 'object' ? (obj.preferences as Partial<FinSimStateSnapshot['preferences']>) : {};

  const snapshot: FinSimStateSnapshot = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    transactions: pickArray('transactions', []),
    recurring: pickArray('recurring', []),
    budgets: pickArray('budgets', []),
    assets: pickArray('assets', []),
    liabilities: pickArray('liabilities', []),
    netWorthHistory: pickArray('netWorthHistory', []),
    savingsGoals: pickArray('savingsGoals', []),
    loans: pickArray('loans', []),
    debts: pickArray('debts', []),
    portfolios: pickArray('portfolios', defaults.portfolios),
    scenarios: pickArray('scenarios', []),
    investmentConfig:
      obj.investmentConfig && typeof obj.investmentConfig === 'object'
        ? { ...defaults.investmentConfig, ...(obj.investmentConfig as Partial<FinSimStateSnapshot['investmentConfig']>) }
        : defaults.investmentConfig,
    monteCarloConfig:
      obj.monteCarloConfig && typeof obj.monteCarloConfig === 'object'
        ? { ...defaults.monteCarloConfig, ...(obj.monteCarloConfig as Partial<FinSimStateSnapshot['monteCarloConfig']>) }
        : defaults.monteCarloConfig,
    retirementConfig:
      obj.retirementConfig && typeof obj.retirementConfig === 'object'
        ? { ...defaults.retirementConfig, ...(obj.retirementConfig as Partial<FinSimStateSnapshot['retirementConfig']>) }
        : defaults.retirementConfig,
    preferences: {
      ...defaults.preferences,
      ...prefsRaw,
      isSampleDataActive: typeof prefsRaw.isSampleDataActive === 'boolean' ? prefsRaw.isSampleDataActive : false,
    },
    quizProgress:
      obj.quizProgress && typeof obj.quizProgress === 'object' && !Array.isArray(obj.quizProgress)
        ? (obj.quizProgress as FinSimStateSnapshot['quizProgress'])
        : {},
  };

  return { ok: true, data: snapshot, warnings };
}
