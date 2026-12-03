import { create } from 'zustand';
import {
  CURRENT_SCHEMA_VERSION,
  createBlankSnapshot,
  createSampleSnapshot,
} from '../data/sampleData';
import { generateId, roundMoney } from '../engine/core/decimal';
import { computeNetWorth } from '../engine/net-worth';
import {
  clearSnapshotDb,
  loadSnapshotFromDb,
  saveSnapshotToDb,
  validateAndMigrateSnapshot,
  type SnapshotValidationResult,
} from '../storage/indexedDb';
import type { AuthUser } from '../storage/localAuth';
import type {
  AssetItem,
  BudgetItem,
  DebtItem,
  FinancialScenario,
  FinSimStateSnapshot,
  InvestmentConfig,
  LiabilityItem,
  MonteCarloConfig,
  NetWorthSnapshot,
  QuizProgress,
  RecurringItem,
  RetirementConfig,
  SavedLoanModel,
  SavedPortfolio,
  SavingsGoal,
  Transaction,
  UserPreferences,
  WorkspaceId,
} from '../types/finance';

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleAutosave(getState: () => FinSimStore) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const s = getState();
    const snap = extractSnapshot(s);
    void saveSnapshotToDb(snap).then(() => {
      s._setLastSavedAt(new Date().toISOString());
    });
  }, 220);
}

function extractSnapshot(s: FinSimStore): FinSimStateSnapshot {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    transactions: s.transactions,
    recurring: s.recurring,
    budgets: s.budgets,
    assets: s.assets,
    liabilities: s.liabilities,
    netWorthHistory: s.netWorthHistory,
    savingsGoals: s.savingsGoals,
    loans: s.loans,
    debts: s.debts,
    portfolios: s.portfolios,
    scenarios: s.scenarios,
    investmentConfig: s.investmentConfig,
    monteCarloConfig: s.monteCarloConfig,
    retirementConfig: s.retirementConfig,
    preferences: s.preferences,
    quizProgress: s.quizProgress,
  };
}

export interface FinSimStore {
  hydrated: boolean;
  currentUser: AuthUser | null;
  activeWorkspace: WorkspaceId;
  lastSavedAt: string | null;
  quickTransactionOpen: boolean;

  transactions: Transaction[];
  recurring: RecurringItem[];
  budgets: BudgetItem[];
  assets: AssetItem[];
  liabilities: LiabilityItem[];
  netWorthHistory: NetWorthSnapshot[];
  savingsGoals: SavingsGoal[];
  loans: SavedLoanModel[];
  debts: DebtItem[];
  portfolios: SavedPortfolio[];
  scenarios: FinancialScenario[];
  investmentConfig: InvestmentConfig;
  monteCarloConfig: MonteCarloConfig;
  retirementConfig: RetirementConfig;
  preferences: UserPreferences;
  quizProgress: Record<string, QuizProgress>;

  // Navigation, Session & UI
  setCurrentUser: (user: AuthUser | null) => void;
  signOut: () => void;
  setActiveWorkspace: (ws: WorkspaceId) => void;
  setQuickTransactionOpen: (open: boolean) => void;
  _setLastSavedAt: (iso: string) => void;

  // Hydration & Data Management
  hydrate: () => Promise<void>;
  exportSnapshot: () => FinSimStateSnapshot;
  importSnapshot: (raw: unknown) => Promise<SnapshotValidationResult>;
  loadSampleDataset: () => Promise<void>;
  resetToBlankWorkspace: () => Promise<void>;

  // Transactions
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  addTransactionsBulk: (txs: Transaction[]) => void;
  updateTransaction: (id: string, patch: Partial<Omit<Transaction, 'id'>>) => void;
  deleteTransaction: (id: string) => void;

  // Recurring
  addRecurring: (item: Omit<RecurringItem, 'id'>) => void;
  toggleRecurring: (id: string) => void;
  deleteRecurring: (id: string) => void;
  logRecurringAsTransaction: (id: string) => void;

  // Budgets
  addBudget: (budget: Omit<BudgetItem, 'id'>) => void;
  updateBudget: (id: string, patch: Partial<Omit<BudgetItem, 'id'>>) => void;
  deleteBudget: (id: string) => void;

  // Net Worth
  addAsset: (asset: Omit<AssetItem, 'id'>) => void;
  updateAsset: (id: string, patch: Partial<Omit<AssetItem, 'id'>>) => void;
  deleteAsset: (id: string) => void;
  addLiability: (liab: Omit<LiabilityItem, 'id'>) => void;
  updateLiability: (id: string, patch: Partial<Omit<LiabilityItem, 'id'>>) => void;
  deleteLiability: (id: string) => void;
  recordNetWorthSnapshot: (dateIso?: string) => void;

  // Savings Goals
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateSavingsGoal: (id: string, patch: Partial<Omit<SavingsGoal, 'id'>>) => void;
  deleteSavingsGoal: (id: string) => void;

  // Loans
  saveLoanModel: (loan: Omit<SavedLoanModel, 'id'> & { id?: string }) => void;
  deleteLoanModel: (id: string) => void;

  // Debts
  addDebt: (debt: Omit<DebtItem, 'id'>) => void;
  updateDebt: (id: string, patch: Partial<Omit<DebtItem, 'id'>>) => void;
  deleteDebt: (id: string) => void;

  // Portfolios
  upsertPortfolio: (portfolio: SavedPortfolio) => void;
  deletePortfolio: (id: string) => void;

  // Scenarios
  addScenario: (scenario: Omit<FinancialScenario, 'id'>) => void;
  updateScenario: (id: string, patch: Partial<Omit<FinancialScenario, 'id'>>) => void;
  deleteScenario: (id: string) => void;

  // Lab Configs
  updateInvestmentConfig: (patch: Partial<InvestmentConfig>) => void;
  updateMonteCarloConfig: (patch: Partial<MonteCarloConfig>) => void;
  updateRetirementConfig: (patch: Partial<RetirementConfig>) => void;

  // Preferences & Education
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  addCustomCategory: (cat: string) => void;
  saveQuizResult: (moduleId: string, score: number, total: number) => void;
}

const initialSample = createSampleSnapshot();

export const useFinSimStore = create<FinSimStore>((set, get) => ({
  hydrated: false,
  currentUser: null,
  activeWorkspace: 'dashboard',
  lastSavedAt: null,
  quickTransactionOpen: false,

  transactions: initialSample.transactions,
  recurring: initialSample.recurring,
  budgets: initialSample.budgets,
  assets: initialSample.assets,
  liabilities: initialSample.liabilities,
  netWorthHistory: initialSample.netWorthHistory,
  savingsGoals: initialSample.savingsGoals,
  loans: initialSample.loans,
  debts: initialSample.debts,
  portfolios: initialSample.portfolios,
  scenarios: initialSample.scenarios,
  investmentConfig: initialSample.investmentConfig,
  monteCarloConfig: initialSample.monteCarloConfig,
  retirementConfig: initialSample.retirementConfig,
  preferences: initialSample.preferences,
  quizProgress: initialSample.quizProgress,

  setCurrentUser: (user) => set({ currentUser: user }),
  signOut: () => set({ currentUser: null, activeWorkspace: 'dashboard', quickTransactionOpen: false }),
  setActiveWorkspace: (ws) => set({ activeWorkspace: ws }),
  setQuickTransactionOpen: (open) => set({ quickTransactionOpen: open }),
  _setLastSavedAt: (iso) => set({ lastSavedAt: iso }),

  hydrate: async () => {
    const stored = await loadSnapshotFromDb();
    if (stored) {
      set({
        hydrated: true,
        transactions: stored.transactions,
        recurring: stored.recurring,
        budgets: stored.budgets,
        assets: stored.assets,
        liabilities: stored.liabilities,
        netWorthHistory: stored.netWorthHistory,
        savingsGoals: stored.savingsGoals,
        loans: stored.loans,
        debts: stored.debts,
        portfolios: stored.portfolios,
        scenarios: stored.scenarios,
        investmentConfig: stored.investmentConfig,
        monteCarloConfig: stored.monteCarloConfig,
        retirementConfig: stored.retirementConfig,
        preferences: stored.preferences,
        quizProgress: stored.quizProgress,
        lastSavedAt: stored.exportedAt,
      });
    } else {
      const sample = createSampleSnapshot();
      await saveSnapshotToDb(sample);
      set({ hydrated: true, lastSavedAt: new Date().toISOString() });
    }
  },

  exportSnapshot: () => extractSnapshot(get()),

  importSnapshot: async (raw) => {
    const res = validateAndMigrateSnapshot(raw);
    if (!res.ok || !res.data) return res;
    const d = res.data;
    set({
      transactions: d.transactions,
      recurring: d.recurring,
      budgets: d.budgets,
      assets: d.assets,
      liabilities: d.liabilities,
      netWorthHistory: d.netWorthHistory,
      savingsGoals: d.savingsGoals,
      loans: d.loans,
      debts: d.debts,
      portfolios: d.portfolios,
      scenarios: d.scenarios,
      investmentConfig: d.investmentConfig,
      monteCarloConfig: d.monteCarloConfig,
      retirementConfig: d.retirementConfig,
      preferences: d.preferences,
      quizProgress: d.quizProgress,
    });
    await saveSnapshotToDb(d);
    set({ lastSavedAt: new Date().toISOString() });
    return res;
  },

  loadSampleDataset: async () => {
    const sample = createSampleSnapshot();
    set({
      transactions: sample.transactions,
      recurring: sample.recurring,
      budgets: sample.budgets,
      assets: sample.assets,
      liabilities: sample.liabilities,
      netWorthHistory: sample.netWorthHistory,
      savingsGoals: sample.savingsGoals,
      loans: sample.loans,
      debts: sample.debts,
      portfolios: sample.portfolios,
      scenarios: sample.scenarios,
      investmentConfig: sample.investmentConfig,
      monteCarloConfig: sample.monteCarloConfig,
      retirementConfig: sample.retirementConfig,
      preferences: { ...get().preferences, isSampleDataActive: true },
      quizProgress: sample.quizProgress,
    });
    await saveSnapshotToDb(extractSnapshot(get()));
    set({ lastSavedAt: new Date().toISOString() });
  },

  resetToBlankWorkspace: async () => {
    await clearSnapshotDb();
    const blank = createBlankSnapshot();
    set({
      transactions: blank.transactions,
      recurring: blank.recurring,
      budgets: blank.budgets,
      assets: blank.assets,
      liabilities: blank.liabilities,
      netWorthHistory: blank.netWorthHistory,
      savingsGoals: blank.savingsGoals,
      loans: blank.loans,
      debts: blank.debts,
      portfolios: blank.portfolios,
      scenarios: blank.scenarios,
      investmentConfig: blank.investmentConfig,
      monteCarloConfig: blank.monteCarloConfig,
      retirementConfig: blank.retirementConfig,
      preferences: { ...get().preferences, isSampleDataActive: false },
      quizProgress: blank.quizProgress,
    });
    await saveSnapshotToDb(extractSnapshot(get()));
    set({ lastSavedAt: new Date().toISOString() });
  },

  addTransaction: (tx) => {
    const item: Transaction = { id: generateId('tx'), ...tx, amount: roundMoney(Math.abs(tx.amount)) };
    set((s) => ({ transactions: [item, ...s.transactions] }));
    scheduleAutosave(get);
  },

  addTransactionsBulk: (txs) => {
    set((s) => ({ transactions: [...txs, ...s.transactions] }));
    scheduleAutosave(get);
  },

  updateTransaction: (id, patch) => {
    set((s) => ({
      transactions: s.transactions.map((tx) =>
        tx.id === id
          ? { ...tx, ...patch, amount: patch.amount !== undefined ? roundMoney(Math.abs(patch.amount)) : tx.amount }
          : tx
      ),
    }));
    scheduleAutosave(get);
  },

  deleteTransaction: (id) => {
    set((s) => ({ transactions: s.transactions.filter((tx) => tx.id !== id) }));
    scheduleAutosave(get);
  },

  addRecurring: (item) => {
    set((s) => ({ recurring: [...s.recurring, { id: generateId('rec'), ...item }] }));
    scheduleAutosave(get);
  },

  toggleRecurring: (id) => {
    set((s) => ({
      recurring: s.recurring.map((r) => (r.id === id ? { ...r, active: !r.active } : r)),
    }));
    scheduleAutosave(get);
  },

  deleteRecurring: (id) => {
    set((s) => ({ recurring: s.recurring.filter((r) => r.id !== id) }));
    scheduleAutosave(get);
  },

  logRecurringAsTransaction: (id) => {
    const item = get().recurring.find((r) => r.id === id);
    if (!item) return;
    const tx: Transaction = {
      id: generateId('tx'),
      date: item.nextDueDate,
      type: item.type,
      category: item.category,
      amount: roundMoney(item.amount),
      paymentMethod: item.paymentMethod,
      notes: `${item.name} (logged from recurring)`,
      tags: ['recurring'],
      isRecurring: true,
    };
    set((s) => ({ transactions: [tx, ...s.transactions] }));
    scheduleAutosave(get);
  },

  addBudget: (budget) => {
    set((s) => ({ budgets: [...s.budgets, { id: generateId('bud'), ...budget }] }));
    scheduleAutosave(get);
  },

  updateBudget: (id, patch) => {
    set((s) => ({
      budgets: s.budgets.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
    scheduleAutosave(get);
