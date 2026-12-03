import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createSampleSnapshot } from '../../data/sampleData';
import {
  clearSnapshotDb,
  loadSnapshotFromDb,
  saveSnapshotToDb,
  validateAndMigrateSnapshot,
} from '../../storage/indexedDb';
import {
  clearAllLocalAccounts,
  hasAnyLocalAccount,
  loginLocalAccount,
  registerLocalAccount,
} from '../../storage/localAuth';

describe('IndexedDB Persistence & Import Recovery', () => {
  it('saves, reloads, and clears a complete FinSim state snapshot via IndexedDB', async () => {
    await clearSnapshotDb();
    const emptyLoad = await loadSnapshotFromDb();
    expect(emptyLoad).toBeNull();

    const sample = createSampleSnapshot();
    sample.preferences.currencyCode = 'EUR';
    sample.preferences.currencySymbol = '€';
    await saveSnapshotToDb(sample);

    const loaded = await loadSnapshotFromDb();
    expect(loaded).not.toBeNull();
    expect(loaded?.preferences.currencyCode).toBe('EUR');
    expect(loaded?.transactions.length).toBe(sample.transactions.length);
    expect(loaded?.budgets.length).toBe(sample.budgets.length);

    await clearSnapshotDb();
    const afterClear = await loadSnapshotFromDb();
    expect(afterClear).toBeNull();
  });

  it('recovers partial imports safely and rejects corrupted non-FinSim payloads', () => {
    const partial = validateAndMigrateSnapshot({
      transactions: [
        { id: 't1', date: '2026-11-01', type: 'income', category: 'Salary', amount: 3000, paymentMethod: 'Bank', notes: '', tags: [] },
      ],
      budgets: 'not-an-array',
    });
    expect(partial.ok).toBe(true);
    expect(partial.data?.transactions).toHaveLength(1);
    expect(partial.data?.budgets).toEqual([]);
    expect(partial.warnings.length).toBeGreaterThan(0);

    const invalid = validateAndMigrateSnapshot({ randomKey: 42 });
    expect(invalid.ok).toBe(false);
    expect(invalid.error).toBeDefined();

    const nonObject = validateAndMigrateSnapshot([1, 2, 3]);
    expect(nonObject.ok).toBe(false);
  });
});

describe('Local PBKDF2 Authentication Gate', () => {
  it('registers a salted PBKDF2 local account, verifies valid sign-in, and rejects invalid credentials', async () => {
    await clearAllLocalAccounts();
    expect(await hasAnyLocalAccount()).toBe(false);

    const shortPw = await registerLocalAccount({
      name: 'Maya Lin',
      email: 'maya@example.com',
      password: 'short',
    });
    expect(shortPw.ok).toBe(false);

    const reg = await registerLocalAccount({
      name: 'Maya Lin',
      email: 'maya@example.com',
      password: 'SecurePassword2026!',
    });
    expect(reg.ok).toBe(true);
    expect(reg.user?.name).toBe('Maya Lin');
    expect(await hasAnyLocalAccount()).toBe(true);

    // Duplicate email rejected
    const dup = await registerLocalAccount({
      name: 'Maya Duplicate',
      email: 'MAYA@example.com',
      password: 'AnotherPassword2026!',
    });
    expect(dup.ok).toBe(false);

    // Wrong password rejected
    const badLogin = await loginLocalAccount({
      email: 'maya@example.com',
      password: 'WrongPassword2026!',
    });
    expect(badLogin.ok).toBe(false);

    // Valid login succeeds
    const goodLogin = await loginLocalAccount({
      email: 'MAYA@example.com',
      password: 'SecurePassword2026!',
    });
    expect(goodLogin.ok).toBe(true);
    expect(goodLogin.user?.email).toBe('maya@example.com');

    await clearAllLocalAccounts();
  });
});
