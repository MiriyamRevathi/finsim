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
