export type WorkspaceId =
  | 'dashboard'
  | 'budgets'
  | 'transactions'
  | 'net-worth'
  | 'investments'
  | 'compound-interest'
  | 'portfolio'
  | 'monte-carlo'
  | 'loans'
  | 'debt'
  | 'retirement'
  | 'savings'
  | 'scenarios'
  | 'inflation'
  | 'analytics'
  | 'education'
  | 'reports'
  | 'settings';

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  amount: number; // positive monetary amount
  paymentMethod: string;
  notes: string;
  tags: string[];
  isRecurring?: boolean;
}

export interface RecurringItem {
  id: string;
  name: string;
  type: TransactionType;
  category: string;
  amount: number;
  frequency: 'monthly' | 'quarterly' | 'yearly';
  nextDueDate: string; // YYYY-MM-DD
  paymentMethod: string;
  active: boolean;
}

export type BudgetPeriod = 'monthly' | 'yearly';

export interface BudgetItem {
  id: string;
  category: string;
  type: TransactionType;
  limit: number;
  period: BudgetPeriod;
  alertThresholdPct: number; // e.g., 80 means alert at 80%
  monthKey?: string; // optional YYYY-MM override, or applies generally
}

export type AssetCategory = 'cash' | 'savings' | 'investments' | 'property' | 'other';
export type LiabilityCategory = 'loan' | 'credit' | 'mortgage' | 'other';
export type ValuationSource = 'user-estimate' | 'statement-balance' | 'sample-data';

export interface AssetItem {
  id: string;
  name: string;
  category: AssetCategory;
  value: number;
  valuationSource: ValuationSource;
  updatedAt: string; // YYYY-MM-DD
  notes?: string;
}

export interface LiabilityItem {
  id: string;
  name: string;
  category: LiabilityCategory;
  balance: number;
  interestRatePct: number;
  valuationSource: ValuationSource;
  updatedAt: string;
  notes?: string;
}

export interface NetWorthSnapshot {
  id: string;
  date: string; // YYYY-MM-DD
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  isSample?: boolean;
}

export type SavingsGoalCategory = 'emergency' | 'travel' | 'education' | 'home' | 'custom';

export interface SavingsGoal {
  id: string;
  name: string;
  category: SavingsGoalCategory;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  expectedAnnualYieldPct: number;
  deadline: string; // YYYY-MM-DD
}

export type LoanType = 'personal' | 'home' | 'education' | 'car' | 'custom';
export type RepaymentFrequency = 'monthly' | 'biweekly' | 'quarterly';

export interface SavedLoanModel {
  id: string;
  name: string;
  loanType: LoanType;
  principal: number;
  annualRatePct: number;
  termYears: number;
  frequency: RepaymentFrequency;
  extraPeriodicPayment: number;
  lumpSumPayment: number;
  lumpSumPeriod: number;
}

export interface DebtItem {
  id: string;
  name: string;
