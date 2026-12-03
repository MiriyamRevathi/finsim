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

    const res = calculateLoanAmortization({
      principal: 200000,
      annualRatePct: 6,
      termYears: 30,
      frequency: 'monthly',
    });
    expect(res.schedule[0].interestPaid).toBe(1000);
    expect(res.schedule[0].principalPaid).toBe(199.1);
    expect(res.schedule[res.schedule.length - 1].endingBalance).toBe(0);
  });

  it('handles 0% zero-interest loan accurately without division by zero', () => {
    const res = calculateLoanAmortization({
      principal: 12000,
      annualRatePct: 0,
      termYears: 2,
      frequency: 'monthly',
    });
    expect(res.periodicPayment).toBe(500);
    expect(res.totalInterestActual).toBe(0);
    expect(res.actualPeriods).toBe(24);
    expect(res.schedule[23].endingBalance).toBe(0);
  });

  it('quantifies interest and periods saved from extra periodic and lump-sum payments', () => {
    const res = calculateLoanAmortization({
      principal: 200000,
      annualRatePct: 6,
      termYears: 30,
      frequency: 'monthly',
      extraPeriodicPayment: 200,
      lumpSumPayment: 5000,
      lumpSumPeriod: 12,
    });
    expect(res.interestSaved).toBeGreaterThan(70000);
    expect(res.periodsSaved).toBeGreaterThan(90);
    expect(res.schedule[res.schedule.length - 1].endingBalance).toBe(0);
  });
});

describe('Debt Snowball vs. Debt Avalanche', () => {
  it('demonstrates Avalanche pays strictly less interest than Snowball when large debt has higher APR', () => {
    const debts: DebtItem[] = [
      { id: 'd1', name: 'Small Low-APR Loan', balance: 2500, aprPct: 5.0, minimumPayment: 100, category: 'Personal' },
      { id: 'd2', name: 'Large High-APR Card', balance: 8000, aprPct: 22.0, minimumPayment: 220, category: 'Credit Card' },
    ];
    const comp = compareDebtStrategies(debts, 300, '2026-11-01');
    expect(comp.avalanche.totalInterestPaid).toBeLessThan(comp.snowball.totalInterestPaid);
    expect(comp.avalancheInterestSavingsVsSnowball).toBeGreaterThan(0);
    // Snowball pays off smaller balance first
    expect(comp.snowball.payoffOrder[0].debtId).toBe('d1');
    // Avalanche pays off high-APR balance first
    expect(comp.avalanche.payoffOrder[0].debtId).toBe('d2');
  });
});

describe('Portfolio Expected Return, Volatility & Diversification', () => {
  it('computes exact weighted return and sub-additive covariance volatility', () => {
    const pf: SavedPortfolio = {
      id: 'pf_test',
      name: 'Two-Asset Test',
      description: '',
      initialCapital: 100000,
      horizonYears: 10,
      rebalanceAnnually: true,
      assets: [
        { id: 'a', symbol: 'A', name: 'Asset A', assetClass: 'Eq', weightPct: 50, expectedReturnPct: 10, volatilityPct: 16 },
        { id: 'b', symbol: 'B', name: 'Asset B', assetClass: 'Eq', weightPct: 50, expectedReturnPct: 6, volatilityPct: 16 },
      ],
      correlations: { 'a:b': 0.2 },
    };
    const res = analyzePortfolio(pf);
    expect(res.expectedAnnualReturnPct).toBe(8);
    // sqrt(0.25*0.0256 + 0.25*0.0256 + 2*0.25*0.2*0.0256) = sqrt(0.01536) = 12.3935%
    expect(Math.abs(res.annualVolatilityPct - 12.394)).toBeLessThan(0.01);
    expect(res.diversificationRatio).toBeGreaterThan(1.2);

    const normalized = normalizeAssetWeights([
      { ...pf.assets[0], weightPct: 30 },
      { ...pf.assets[1], weightPct: 30 },
    ]);
    expect(normalized[0].weightPct + normalized[1].weightPct).toBe(100);
  });
});

describe('Monte Carlo Reproducibility & Percentiles', () => {
  it('produces bit-identical results for identical seeds and monotonic percentiles', () => {
    const cfg = {
      simulations: 400,
      horizonYears: 15,
      initialValue: 50000,
      monthlyContribution: 500,
      expectedReturnPct: 7,
      volatilityPct: 15,
      inflationPct: 2.5,
      targetAmount: 300000,
      seed: 12345678,
      annualWithdrawalStartYear: null,
      annualWithdrawalAmount: 0,
    };
    const run1 = runMonteCarloSimulation(cfg);
    const run2 = runMonteCarloSimulation(cfg);
    const run3 = runMonteCarloSimulation({ ...cfg, seed: 87654321 });

    expect(run1.medianNominal).toBe(run2.medianNominal);
    expect(run1.p10Nominal).toBe(run2.p10Nominal);
    expect(run1.p90Nominal).toBe(run2.p90Nominal);
    expect(run1.probabilityOfTargetPct).toBe(run2.probabilityOfTargetPct);
    expect(run1.medianNominal).not.toBe(run3.medianNominal);

    expect(run1.worstOutcome).toBeLessThanOrEqual(run1.p10Nominal);
    expect(run1.p10Nominal).toBeLessThanOrEqual(run1.p25Nominal);
    expect(run1.p25Nominal).toBeLessThanOrEqual(run1.medianNominal);
    expect(run1.medianNominal).toBeLessThanOrEqual(run1.p75Nominal);
    expect(run1.p75Nominal).toBeLessThanOrEqual(run1.p90Nominal);
    expect(run1.p90Nominal).toBeLessThanOrEqual(run1.bestOutcome);
  });

  it('computes exact linear-interpolated percentiles', () => {
    expect(computePercentile([10, 20, 30, 40, 50], 0.5)).toBe(30);
    expect(computePercentile([10, 20, 30, 40, 50], 0.25)).toBe(20);
    expect(computePercentile([10, 20, 30, 40, 50], 0.9)).toBe(46);
  });
});

describe('Inflation, Retirement & Savings Goals', () => {
  it('computes exact Fisher real return', () => {
    // (1.08 / 1.04) - 1 = 0.0384615... -> 3.8462%
    expect(calculateRealReturnPct(8, 4)).toBeCloseTo(3.8462, 3);
    const inf = analyzeInflation({
      amountToday: 10000,
      annualInflationPct: 3,
      nominalReturnPct: 7,
      years: 10,
    });
    expect(inf.purchasingPowerAtEnd).toBeLessThan(10000);
    expect(inf.futureExpenseAtEnd).toBeGreaterThan(13000);
  });

  it('projects retirement corpus, required monthly savings, and timeline', () => {
    const ret = calculateRetirementPlan({
      currentAge: 35,
      targetRetirementAge: 65,
      currentSavings: 50000,
      monthlyContribution: 1000,
      preRetirementReturnPct: 7,
      postRetirementReturnPct: 4.5,
      inflationPct: 2.5,
      monthlyExpensesToday: 4000,
      retirementDurationYears: 30,
    });
    expect(ret.yearsToRetirement).toBe(30);
    expect(ret.projectedCorpusNominal).toBeGreaterThan(ret.projectedCorpusReal);
    expect(ret.timeline[0].age).toBe(35);
    expect(ret.timeline[ret.timeline.length - 1].age).toBe(95);
  });

  it('evaluates savings goal completion date and required monthly contribution', () => {
    const goalEval = evaluateSavingsGoal(
      {
        id: 'g1',
        name: 'Emergency',
        category: 'emergency',
        targetAmount: 12000,
        currentAmount: 6000,
        monthlyContribution: 500,
        expectedAnnualYieldPct: 0,
        deadline: '2027-11-26',
      },
      '2026-11-26'
    );
    expect(goalEval.progressPct).toBe(50);
    expect(goalEval.projectedMonthsToComplete).toBe(12);
    expect(goalEval.onTrackForDeadline).toBe(true);
    expect(goalEval.requiredMonthlyForDeadline).toBe(500);
  });
});
