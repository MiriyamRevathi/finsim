import { describe, expect, it } from 'vitest';
import { evaluateBudgets } from '../budgeting';
import { calculateCompoundInterest, compareAllCompoundingModes } from '../compound-interest';
import { roundMoney } from '../core/decimal';
import { compareDebtStrategies } from '../debt';
import { analyzeInflation, calculateRealReturnPct } from '../inflation';
import { simulateInvestment } from '../investments';
import { calculateLoanAmortization, computePeriodicPayment } from '../loans';
import { computePercentile, runMonteCarloSimulation } from '../monte-carlo';
import { computeNetWorth } from '../net-worth';
import { analyzePortfolio, normalizeAssetWeights } from '../portfolio';
import { calculateRetirementPlan } from '../retirement';
import { evaluateSavingsGoal } from '../savings';
import {
  computeTransactionTotals,
  exportTransactionsToCsv,
  parseTransactionsCsv,
} from '../transactions';
import type { BudgetItem, DebtItem, SavedPortfolio, Transaction } from '../../types/finance';

describe('Budget & Transaction Calculations', () => {
  const txs: Transaction[] = [
    { id: '1', date: '2026-11-01', type: 'income', category: 'Salary', amount: 5000, paymentMethod: 'Direct Deposit', notes: '', tags: [] },
    { id: '2', date: '2026-11-05', type: 'expense', category: 'Housing', amount: 1500, paymentMethod: 'Bank', notes: '', tags: ['fixed'] },
    { id: '3', date: '2026-11-10', type: 'expense', category: 'Groceries', amount: 520.55, paymentMethod: 'Debit', notes: 'Market', tags: ['food'] },
    { id: '4', date: '2026-10-15', type: 'expense', category: 'Groceries', amount: 400, paymentMethod: 'Debit', notes: 'Prev month', tags: [] },
  ];

  it('computes exact income, expenses, net cash flow, and savings rate without float drift', () => {
    const totals = computeTransactionTotals(txs.slice(0, 3));
    expect(totals.totalIncome).toBe(5000);
    expect(totals.totalExpenses).toBe(2020.55);
    expect(totals.netCashFlow).toBe(2979.45);
    expect(totals.savingsRatePct).toBe(59.59);
  });

  it('evaluates monthly budgets and triggers over-budget & approaching alerts', () => {
    const budgets: BudgetItem[] = [
      { id: 'b1', category: 'Salary', type: 'income', limit: 5000, period: 'monthly', alertThresholdPct: 100 },
      { id: 'b2', category: 'Housing', type: 'expense', limit: 1600, period: 'monthly', alertThresholdPct: 90 },
      { id: 'b3', category: 'Groceries', type: 'expense', limit: 500, period: 'monthly', alertThresholdPct: 85 },
    ];
    const evalRes = evaluateBudgets(budgets, txs, 'monthly', '2026-11');
    const housing = evalRes.lines.find((l) => l.budget.category === 'Housing')!;
    const groceries = evalRes.lines.find((l) => l.budget.category === 'Groceries')!;

    expect(housing.status).toBe('approaching-limit'); // 1500/1600 = 93.8% >= 90%
    expect(groceries.status).toBe('over-budget'); // 520.55 > 500
    expect(evalRes.alertsCount).toBe(2);
    expect(evalRes.actualSavings).toBe(2979.45);
  });

  it('scales monthly budgets by 12x for yearly evaluation', () => {
    const budgets: BudgetItem[] = [
      { id: 'b1', category: 'Groceries', type: 'expense', limit: 500, period: 'monthly', alertThresholdPct: 80 },
    ];
    const yearly = evaluateBudgets(budgets, txs, 'yearly', '2026');
    expect(yearly.lines[0].normalizedLimit).toBe(6000);
    expect(yearly.lines[0].actualAmount).toBe(920.55);
  });

  it('roundtrips CSV export and import and flags malformed rows', () => {
    const csv = exportTransactionsToCsv(txs);
    const parsed = parseTransactionsCsv(csv);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.valid).toHaveLength(4);
    expect(parsed.valid[2].amount).toBe(520.55);

    const badCsv = 'date,type,category,amount\n2026-11-01,expense,Food,-50\nbad-date,income,Salary,100';
    const badRes = parseTransactionsCsv(badCsv);
    expect(badRes.valid).toHaveLength(0);
    expect(badRes.errors).toHaveLength(2);
  });
});

describe('Net Worth Calculations', () => {
  it('computes net worth, debt-to-asset ratio, and valuation breakdown accurately', () => {
    const res = computeNetWorth(
      [
        { id: 'a1', name: 'Cash', category: 'cash', value: 10000.55, valuationSource: 'statement-balance', updatedAt: '2026-11-01' },
        { id: 'a2', name: 'Car', category: 'property', value: 15000.45, valuationSource: 'user-estimate', updatedAt: '2026-11-01' },
      ],
      [
        { id: 'l1', name: 'Loan', category: 'loan', balance: 5001, interestRatePct: 5, valuationSource: 'statement-balance', updatedAt: '2026-11-01' },
      ]
    );
    expect(res.totalAssets).toBe(25001);
    expect(res.totalLiabilities).toBe(5001);
    expect(res.netWorth).toBe(20000);
    expect(res.valuationBreakdown.userEstimatedTotal).toBe(15000.45);
    expect(res.valuationBreakdown.statementTotal).toBe(10000.55);
  });
});

describe('Compound Interest & Investment Simulator', () => {
  it('matches known textbook compound interest reference values exactly', () => {
    // $10,000 at 8% for 10 years compounded monthly: 10000 * (1 + 0.08/12)^120 = 22196.40
    const monthly = calculateCompoundInterest({
      principal: 10000,
      annualRatePct: 8,
      years: 10,
      compounding: 'monthly',
    });
    expect(monthly.futureValue).toBe(22196.4);
    expect(monthly.totalInterest).toBe(12196.4);

    // Simple interest: 10000 * (1 + 0.08 * 10) = 18000
    const simple = calculateCompoundInterest({
      principal: 10000,
      annualRatePct: 8,
      years: 10,
      compounding: 'simple',
    });
    expect(simple.futureValue).toBe(18000);
  });

  it('handles beginning-of-month vs end-of-month contributions and 0% boundary case', () => {
    const end = calculateCompoundInterest({
      principal: 0,
      annualRatePct: 6,
      years: 5,
      compounding: 'monthly',
      monthlyContribution: 100,
      contributionTiming: 'end',
    });
    const beg = calculateCompoundInterest({
      principal: 0,
      annualRatePct: 6,
      years: 5,
      compounding: 'monthly',
      monthlyContribution: 100,
      contributionTiming: 'beginning',
    });
    expect(beg.futureValue).toBeGreaterThan(end.futureValue);
    // Exact annuity due relationship: beg = end * (1 + 0.06/12)
    expect(Math.abs(beg.futureValue - roundMoney(end.futureValue * 1.005))).toBeLessThanOrEqual(0.02);

    const zeroRate = calculateCompoundInterest({
      principal: 1000,
      annualRatePct: 0,
      years: 10,
      compounding: 'monthly',
      monthlyContribution: 50,
    });
    expect(zeroRate.futureValue).toBe(7000);
    expect(zeroRate.totalInterest).toBe(0);
  });

  it('orders simple < annual < quarterly < monthly < daily for positive rates', () => {
    const modes = compareAllCompoundingModes(10000, 7, 15, 0);
    for (let i = 1; i < modes.length; i++) {
      expect(modes[i].futureValue).toBeGreaterThan(modes[i - 1].futureValue);
    }
  });

  it('validates invalid inputs and supports very long durations (50 years)', () => {
    expect(() =>
      calculateCompoundInterest({ principal: -100, annualRatePct: 5, years: 10, compounding: 'monthly' })
    ).toThrow(RangeError);

    const longSim = simulateInvestment({
      initialInvestment: 5000,
      contributionAmount: 300,
      contributionFrequency: 'monthly',
      compoundingFrequency: 'monthly',
      durationYears: 50,
      expectedAnnualReturnPct: 7,
      annualFeePct: 0.2,
      inflationPct: 2.5,
    });
    expect(longSim.yearlyBreakdown).toHaveLength(51);
    expect(longSim.futureValueNominal).toBeGreaterThan(longSim.futureValueReal);
    expect(longSim.estimatedFeeDrag).toBeGreaterThan(0);
  });
});

describe('Loan EMI, Zero-Interest Boundary & Extra Repayments', () => {
  it('matches exact reference mortgage EMI ($200k @ 6% 30yr = $1,199.10)', () => {
    const emi = computePeriodicPayment(200000, 6, 360, 12);
    expect(emi).toBe(1199.1);

