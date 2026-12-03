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
  balance: number;
  aprPct: number;
  minimumPayment: number;
  category: string;
}

export interface PortfolioAsset {
  id: string;
  symbol: string;
  name: string;
  assetClass: string;
  weightPct: number; // 0 to 100
  expectedReturnPct: number;
  volatilityPct: number;
}

export interface SavedPortfolio {
  id: string;
  name: string;
  description: string;
  initialCapital: number;
  horizonYears: number;
  rebalanceAnnually: boolean;
  assets: PortfolioAsset[];
  /** Upper-triangular or full correlation map keyed by `${idA}:${idB}` */
  correlations: Record<string, number>;
}

export interface FinancialScenario {
  id: string;
  name: string;
  description: string;
  monthlyIncome: number;
  monthlyExpenses: number;
  initialInvestments: number;
  monthlyContribution: number;
  expectedReturnPct: number;
  inflationPct: number;
  horizonYears: number;
  retirementAge: number;
  currentAge: number;
}

export interface MonteCarloConfig {
  simulations: number;
  horizonYears: number;
  initialValue: number;
  monthlyContribution: number;
  expectedReturnPct: number;
  volatilityPct: number;
  inflationPct: number;
  targetAmount: number;
  seed: number;
  annualWithdrawalStartYear: number | null;
  annualWithdrawalAmount: number;
}

export interface InvestmentConfig {
  initialInvestment: number;
  contributionAmount: number;
  contributionFrequency: 'monthly' | 'quarterly' | 'annually';
  compoundingFrequency: 'annually' | 'quarterly' | 'monthly' | 'daily';
  durationYears: number;
  expectedAnnualReturnPct: number;
  annualFeePct: number;
  inflationPct: number;
}

export interface RetirementConfig {
  currentAge: number;
  targetRetirementAge: number;
  currentSavings: number;
  monthlyContribution: number;
  preRetirementReturnPct: number;
  postRetirementReturnPct: number;
  inflationPct: number;
  monthlyExpensesToday: number;
  retirementDurationYears: number;
}

export type DateFormatOption = 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';

export interface UserPreferences {
  currencyCode: string;
  currencySymbol: string;
  locale: string;
  dateFormat: DateFormatOption;
  defaultInflationPct: number;
  defaultExpectedReturnPct: number;
  isSampleDataActive: boolean;
  customCategories: string[];
}

export interface QuizProgress {
  moduleId: string;
  score: number;
  total: number;
  completedAt: string;
}

export interface FinSimStateSnapshot {
  schemaVersion: number;
  exportedAt: string;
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
}
