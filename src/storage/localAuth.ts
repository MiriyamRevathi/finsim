export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface StoredUserRecord {
  id: string;
  name: string;
  email: string;
  saltHex: string;
  passwordHashHex: string;
  createdAt: string;
}

const AUTH_DB_NAME = 'FinSimAuthDB';
const AUTH_DB_VERSION = 1;
const USERS_STORE = 'users';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateSaltHex(): string {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return bytesToHex(salt);
}

async function derivePasswordHash(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(saltHex);
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function openAuthDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(AUTH_DB_NAME, AUTH_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(USERS_STORE)) {
        db.createObjectStore(USERS_STORE, { keyPath: 'email' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open local auth storage'));
  });
}

async function getUserByEmail(email: string): Promise<StoredUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  const db = await openAuthDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(USERS_STORE, 'readonly');
    const store = tx.objectStore(USERS_STORE);
    const req = store.get(normalized);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredUserRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

async function putUserRecord(record: StoredUserRecord): Promise<void> {
  const db = await openAuthDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(USERS_STORE, 'readwrite');
    const store = tx.objectStore(USERS_STORE);
    const req = store.put(record);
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
}

export async function hasAnyLocalAccount(): Promise<boolean> {
  try {
    const db = await openAuthDb();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(USERS_STORE, 'readonly');
      const store = tx.objectStore(USERS_STORE);
      const req = store.count();
      req.onsuccess = () => {
        db.close();
        resolve((req.result ?? 0) > 0);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return false;
  }
}

export async function clearAllLocalAccounts(): Promise<void> {
  const db = await openAuthDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(USERS_STORE, 'readwrite');
    const store = tx.objectStore(USERS_STORE);
    const req = store.clear();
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
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AuthResult {
  ok: boolean;
  user?: AuthUser;
  error?: string;
}

export async function registerLocalAccount(params: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  const name = params.name.trim();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: 'Please enter your name (2 to 80 characters).' };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }

  const existing = await getUserByEmail(email);
  if (existing) {
    return { ok: false, error: 'An account with this email already exists on this browser. Please sign in instead.' };
  }

  const saltHex = generateSaltHex();
  const passwordHashHex = await derivePasswordHash(password, saltHex);
  const id =
    typeof crypto.randomUUID === 'function'
      ? `usr_${crypto.randomUUID().slice(0, 10)}`
      : `usr_${Date.now().toString(36)}`;

  const record: StoredUserRecord = {
    id,
    name,
    email,
    saltHex,
    passwordHashHex,
    createdAt: new Date().toISOString(),
  };

  await putUserRecord(record);

  return {
    ok: true,
    user: {
      id: record.id,
      name: record.name,
      email: record.email,
      createdAt: record.createdAt,
    },
  };
}

export async function loginLocalAccount(params: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!EMAIL_RE.test(email) || !password) {
    return { ok: false, error: 'Please enter both your email address and password.' };
  }

  const record = await getUserByEmail(email);
  if (!record) {
    return { ok: false, error: 'Invalid email or password. If you are new, create a local account first.' };
  }

  const candidateHash = await derivePasswordHash(password, record.saltHex);
  if (!timingSafeEqualHex(candidateHash, record.passwordHashHex)) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  return {
    ok: true,
    user: {
      id: record.id,
      name: record.name,
      email: record.email,
      createdAt: record.createdAt,
    },
  };
}
