import type { FinSimStateSnapshot, UserPreferences } from '../types/finance';

export const CURRENT_SCHEMA_VERSION = 1;

export const DEFAULT_CATEGORIES = {
  income: ['Salary', 'Freelance & Consulting', 'Dividends (Logged)', 'Rental Income', 'Other Income'],
  expense: [
    'Housing',
    'Groceries',
    'Utilities & Internet',
    'Transportation',
    'Healthcare',
    'Dining & Coffee',
    'Education & Books',
    'Insurance',
    'Leisure & Travel',
    'Subscriptions',
    'Savings Transfer',
    'Miscellaneous',
  ],
};

export const CURRENCY_PRESETS = [
  { code: 'USD', symbol: '$', locale: 'en-US', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', locale: 'de-DE', name: 'Euro' },
  { code: 'GBP', symbol: '£', locale: 'en-GB', name: 'British Pound' },
  { code: 'INR', symbol: '₹', locale: 'en-IN', name: 'Indian Rupee' },
  { code: 'CAD', symbol: 'CA$', locale: 'en-CA', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', locale: 'en-AU', name: 'Australian Dollar' },
  { code: 'JPY', symbol: '¥', locale: 'ja-JP', name: 'Japanese Yen' },
  { code: 'CHF', symbol: 'CHF ', locale: 'de-CH', name: 'Swiss Franc' },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  currencyCode: 'USD',
  currencySymbol: '$',
  locale: 'en-US',
  dateFormat: 'YYYY-MM-DD',
  defaultInflationPct: 2.8,
  defaultExpectedReturnPct: 7.0,
  isSampleDataActive: true,
  customCategories: [],
};

export function createBlankSnapshot(): FinSimStateSnapshot {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    transactions: [],
    recurring: [],
    budgets: [],
    assets: [],
    liabilities: [],
    netWorthHistory: [],
    savingsGoals: [],
    loans: [],
    debts: [],
    portfolios: [
      {
        id: 'pf_starter',
        name: 'My Custom Portfolio',
        description: 'Empty template — add assets and return assumptions to model allocation.',
        initialCapital: 10000,
        horizonYears: 15,
        rebalanceAnnually: true,
        assets: [
          { id: 'pa_1', symbol: 'EQ-DOM', name: 'Broad Equity Index (Hypothetical)', assetClass: 'Equities', weightPct: 60, expectedReturnPct: 7.5, volatilityPct: 16.0 },
          { id: 'pa_2', symbol: 'BND-IG', name: 'Investment-Grade Bonds (Hypothetical)', assetClass: 'Fixed Income', weightPct: 40, expectedReturnPct: 4.0, volatilityPct: 6.0 },
        ],
        correlations: { 'pa_1:pa_2': 0.1 },
      },
    ],
    scenarios: [],
    investmentConfig: {
      initialInvestment: 10000,
      contributionAmount: 500,
      contributionFrequency: 'monthly',
      compoundingFrequency: 'monthly',
      durationYears: 20,
      expectedAnnualReturnPct: 7.0,
      annualFeePct: 0.15,
      inflationPct: 2.8,
    },
    monteCarloConfig: {
      simulations: 1500,
      horizonYears: 20,
      initialValue: 25000,
      monthlyContribution: 600,
      expectedReturnPct: 7.0,
      volatilityPct: 14.5,
      inflationPct: 2.8,
      targetAmount: 450000,
      seed: 20261126,
      annualWithdrawalStartYear: null,
      annualWithdrawalAmount: 0,
    },
    retirementConfig: {
      currentAge: 32,
      targetRetirementAge: 62,
      currentSavings: 35000,
      monthlyContribution: 900,
      preRetirementReturnPct: 7.0,
      postRetirementReturnPct: 4.5,
      inflationPct: 2.8,
      monthlyExpensesToday: 4200,
      retirementDurationYears: 30,
    },
    preferences: {
      ...DEFAULT_PREFERENCES,
      isSampleDataActive: false,
    },
    quizProgress: {},
  };
}

/**
 * Coherent, explicitly labeled sample dataset for exploring FinSim immediately.
 * Users can clear to an empty workspace or modify/delete any item at any time.
 */
export function createSampleSnapshot(): FinSimStateSnapshot {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: '2026-11-26T00:00:00.000Z',
    transactions: [
      // November 2026
      { id: 'tx_101', date: '2026-11-01', type: 'income', category: 'Salary', amount: 6400, paymentMethod: 'Direct Deposit', notes: 'Monthly net salary (sample)', tags: ['payroll'] },
      { id: 'tx_102', date: '2026-11-02', type: 'expense', category: 'Housing', amount: 1850, paymentMethod: 'Bank Transfer', notes: 'Monthly apartment rent (sample)', tags: ['fixed'] },
      { id: 'tx_103', date: '2026-11-04', type: 'expense', category: 'Groceries', amount: 268.4, paymentMethod: 'Debit Card', notes: 'Weekly household groceries', tags: ['food'] },
      { id: 'tx_104', date: '2026-11-06', type: 'expense', category: 'Utilities & Internet', amount: 184.5, paymentMethod: 'Auto-Pay', notes: 'Electricity, water, fiber internet', tags: ['fixed'] },
      { id: 'tx_105', date: '2026-11-08', type: 'expense', category: 'Transportation', amount: 142.0, paymentMethod: 'Credit Card', notes: 'Transit pass and fuel', tags: ['commute'] },
      { id: 'tx_106', date: '2026-11-10', type: 'income', category: 'Freelance & Consulting', amount: 950, paymentMethod: 'Bank Transfer', notes: 'Quantitative workshop advisory (sample)', tags: ['side-income'] },
      { id: 'tx_107', date: '2026-11-11', type: 'expense', category: 'Insurance', amount: 215.0, paymentMethod: 'Auto-Pay', notes: 'Health & renter policy', tags: ['fixed'] },
      { id: 'tx_108', date: '2026-11-13', type: 'expense', category: 'Groceries', amount: 245.1, paymentMethod: 'Debit Card', notes: 'Produce market & pantry restock', tags: ['food'] },
      { id: 'tx_109', date: '2026-11-15', type: 'expense', category: 'Dining & Coffee', amount: 164.0, paymentMethod: 'Credit Card', notes: 'Team lunches and coffee', tags: ['discretionary'] },
      { id: 'tx_110', date: '2026-11-17', type: 'expense', category: 'Education & Books', amount: 128.0, paymentMethod: 'Credit Card', notes: 'Fixed income mathematics textbook', tags: ['learning'] },
      { id: 'tx_111', date: '2026-11-19', type: 'expense', category: 'Healthcare', amount: 95.0, paymentMethod: 'Debit Card', notes: 'Dental checkup copay', tags: ['health'] },
      { id: 'tx_112', date: '2026-11-21', type: 'expense', category: 'Subscriptions', amount: 64.0, paymentMethod: 'Credit Card', notes: 'Cloud backup, journal, music', tags: ['recurring'] },
      { id: 'tx_113', date: '2026-11-23', type: 'expense', category: 'Leisure & Travel', amount: 310.0, paymentMethod: 'Credit Card', notes: 'Weekend rail tickets', tags: ['travel'] },
      { id: 'tx_114', date: '2026-11-24', type: 'expense', category: 'Groceries', amount: 198.2, paymentMethod: 'Debit Card', notes: 'Thanksgiving meal prep', tags: ['food'] },

      // October 2026
      { id: 'tx_201', date: '2026-10-01', type: 'income', category: 'Salary', amount: 6400, paymentMethod: 'Direct Deposit', notes: 'Monthly net salary (sample)', tags: ['payroll'] },
      { id: 'tx_202', date: '2026-10-02', type: 'expense', category: 'Housing', amount: 1850, paymentMethod: 'Bank Transfer', notes: 'Monthly apartment rent', tags: ['fixed'] },
      { id: 'tx_203', date: '2026-10-07', type: 'expense', category: 'Groceries', amount: 612.0, paymentMethod: 'Debit Card', notes: 'October groceries aggregate', tags: ['food'] },
      { id: 'tx_204', date: '2026-10-10', type: 'expense', category: 'Utilities & Internet', amount: 176.0, paymentMethod: 'Auto-Pay', notes: 'Utilities & internet', tags: ['fixed'] },
      { id: 'tx_205', date: '2026-10-14', type: 'expense', category: 'Transportation', amount: 195.0, paymentMethod: 'Credit Card', notes: 'Commute and service', tags: ['commute'] },
      { id: 'tx_206', date: '2026-10-18', type: 'expense', category: 'Insurance', amount: 215.0, paymentMethod: 'Auto-Pay', notes: 'Monthly insurance', tags: ['fixed'] },
      { id: 'tx_207', date: '2026-10-21', type: 'expense', category: 'Dining & Coffee', amount: 230.0, paymentMethod: 'Credit Card', notes: 'Dining out', tags: ['discretionary'] },
      { id: 'tx_208', date: '2026-10-25', type: 'expense', category: 'Leisure & Travel', amount: 260.0, paymentMethod: 'Credit Card', notes: 'Concert & weekend outing', tags: ['leisure'] },
      { id: 'tx_209', date: '2026-10-28', type: 'expense', category: 'Subscriptions', amount: 64.0, paymentMethod: 'Credit Card', notes: 'Monthly subscriptions', tags: ['recurring'] },

      // September 2026
      { id: 'tx_301', date: '2026-09-01', type: 'income', category: 'Salary', amount: 6400, paymentMethod: 'Direct Deposit', notes: 'Monthly net salary (sample)', tags: ['payroll'] },
      { id: 'tx_302', date: '2026-09-12', type: 'income', category: 'Freelance & Consulting', amount: 600, paymentMethod: 'Bank Transfer', notes: 'Spreadsheet modeling engagement', tags: ['side-income'] },
      { id: 'tx_303', date: '2026-09-02', type: 'expense', category: 'Housing', amount: 1850, paymentMethod: 'Bank Transfer', notes: 'Monthly rent', tags: ['fixed'] },
      { id: 'tx_304', date: '2026-09-09', type: 'expense', category: 'Groceries', amount: 585.0, paymentMethod: 'Debit Card', notes: 'September groceries', tags: ['food'] },
      { id: 'tx_305', date: '2026-09-15', type: 'expense', category: 'Utilities & Internet', amount: 192.0, paymentMethod: 'Auto-Pay', notes: 'Utilities & internet', tags: ['fixed'] },
      { id: 'tx_306', date: '2026-09-19', type: 'expense', category: 'Transportation', amount: 168.0, paymentMethod: 'Credit Card', notes: 'Transit & fuel', tags: ['commute'] },
      { id: 'tx_307', date: '2026-09-22', type: 'expense', category: 'Insurance', amount: 215.0, paymentMethod: 'Auto-Pay', notes: 'Monthly insurance', tags: ['fixed'] },
      { id: 'tx_308', date: '2026-09-26', type: 'expense', category: 'Dining & Coffee', amount: 210.0, paymentMethod: 'Credit Card', notes: 'Dining & social', tags: ['discretionary'] },
      { id: 'tx_309', date: '2026-09-29', type: 'expense', category: 'Education & Books', amount: 180.0, paymentMethod: 'Credit Card', notes: 'Online statistics course', tags: ['learning'] },

      // August 2026
      { id: 'tx_401', date: '2026-08-01', type: 'income', category: 'Salary', amount: 6400, paymentMethod: 'Direct Deposit', notes: 'Monthly net salary (sample)', tags: ['payroll'] },
      { id: 'tx_402', date: '2026-08-02', type: 'expense', category: 'Housing', amount: 1850, paymentMethod: 'Bank Transfer', notes: 'Monthly rent', tags: ['fixed'] },
      { id: 'tx_403', date: '2026-08-11', type: 'expense', category: 'Groceries', amount: 640.0, paymentMethod: 'Debit Card', notes: 'August groceries', tags: ['food'] },
      { id: 'tx_404', date: '2026-08-15', type: 'expense', category: 'Utilities & Internet', amount: 208.0, paymentMethod: 'Auto-Pay', notes: 'Summer cooling & fiber', tags: ['fixed'] },
      { id: 'tx_405', date: '2026-08-19', type: 'expense', category: 'Transportation', amount: 185.0, paymentMethod: 'Credit Card', notes: 'Commute', tags: ['commute'] },
      { id: 'tx_406', date: '2026-08-22', type: 'expense', category: 'Insurance', amount: 215.0, paymentMethod: 'Auto-Pay', notes: 'Monthly insurance', tags: ['fixed'] },
      { id: 'tx_407', date: '2026-08-26', type: 'expense', category: 'Leisure & Travel', amount: 490.0, paymentMethod: 'Credit Card', notes: 'Summer road trip lodging', tags: ['travel'] },
    ],
    recurring: [
      { id: 'rec_1', name: 'Apartment Rent', type: 'expense', category: 'Housing', amount: 1850, frequency: 'monthly', nextDueDate: '2026-12-01', paymentMethod: 'Bank Transfer', active: true },
      { id: 'rec_2', name: 'Fiber Internet & Power', type: 'expense', category: 'Utilities & Internet', amount: 185, frequency: 'monthly', nextDueDate: '2026-12-06', paymentMethod: 'Auto-Pay', active: true },
      { id: 'rec_3', name: 'Health & Renter Insurance', type: 'expense', category: 'Insurance', amount: 215, frequency: 'monthly', nextDueDate: '2026-12-11', paymentMethod: 'Auto-Pay', active: true },
      { id: 'rec_4', name: 'Digital Subscriptions Bundle', type: 'expense', category: 'Subscriptions', amount: 64, frequency: 'monthly', nextDueDate: '2026-12-21', paymentMethod: 'Credit Card', active: true },
      { id: 'rec_5', name: 'Net Salary Deposit', type: 'income', category: 'Salary', amount: 6400, frequency: 'monthly', nextDueDate: '2026-12-01', paymentMethod: 'Direct Deposit', active: true },
    ],
    budgets: [
      { id: 'bud_1', category: 'Salary', type: 'income', limit: 6400, period: 'monthly', alertThresholdPct: 100 },
      { id: 'bud_2', category: 'Freelance & Consulting', type: 'income', limit: 500, period: 'monthly', alertThresholdPct: 100 },
      { id: 'bud_3', category: 'Housing', type: 'expense', limit: 1850, period: 'monthly', alertThresholdPct: 95 },
      { id: 'bud_4', category: 'Groceries', type: 'expense', limit: 650, period: 'monthly', alertThresholdPct: 85 },
      { id: 'bud_5', category: 'Utilities & Internet', type: 'expense', limit: 220, period: 'monthly', alertThresholdPct: 85 },
      { id: 'bud_6', category: 'Transportation', type: 'expense', limit: 220, period: 'monthly', alertThresholdPct: 80 },
      { id: 'bud_7', category: 'Insurance', type: 'expense', limit: 215, period: 'monthly', alertThresholdPct: 95 },
      { id: 'bud_8', category: 'Dining & Coffee', type: 'expense', limit: 200, period: 'monthly', alertThresholdPct: 80 },
      { id: 'bud_9', category: 'Education & Books', type: 'expense', limit: 150, period: 'monthly', alertThresholdPct: 85 },
      { id: 'bud_10', category: 'Leisure & Travel', type: 'expense', limit: 280, period: 'monthly', alertThresholdPct: 80 },
      { id: 'bud_11', category: 'Subscriptions', type: 'expense', limit: 80, period: 'monthly', alertThresholdPct: 85 },
      { id: 'bud_12', category: 'Healthcare', type: 'expense', limit: 150, period: 'monthly', alertThresholdPct: 80 },
    ],
    assets: [
      { id: 'ast_1', name: 'Primary Checking Account', category: 'cash', value: 7850, valuationSource: 'sample-data', updatedAt: '2026-11-24', notes: 'Operating cash buffer' },
      { id: 'ast_2', name: 'High-Yield Emergency Savings', category: 'savings', value: 21400, valuationSource: 'sample-data', updatedAt: '2026-11-24', notes: '4.25% assumed APY reserve' },
      { id: 'ast_3', name: 'Broad Equity Index Account', category: 'investments', value: 68500, valuationSource: 'sample-data', updatedAt: '2026-11-24', notes: 'User-entered statement value' },
      { id: 'ast_4', name: 'Tax-Advantaged Retirement Fund', category: 'investments', value: 54200, valuationSource: 'sample-data', updatedAt: '2026-11-24', notes: 'Long-horizon index blend' },
      { id: 'ast_5', name: 'Vehicle (Estimated Resale)', category: 'property', value: 14500, valuationSource: 'user-estimate', updatedAt: '2026-11-20', notes: 'User-entered conservative valuation' },
    ],
    liabilities: [
      { id: 'lib_1', name: 'Graduate Education Loan', category: 'loan', balance: 18400, interestRatePct: 5.25, valuationSource: 'sample-data', updatedAt: '2026-11-24', notes: 'Fixed rate federal loan' },
