import type {
  AssetItem,
  BudgetItem,
  DebtItem,
  LiabilityItem,
  NetWorthSnapshot,
  SavingsGoal,
  Transaction,
} from '../../types/finance';
import { evaluateBudgets } from '../budgeting';
import { d, getMonthKey, roundMoney } from '../core/decimal';
import { computeNetWorth } from '../net-worth';
import { evaluateSavingsGoal } from '../savings';
import { groupSpendingByCategory } from '../transactions';

export interface MonthlyCashFlowPoint {
  monthKey: string;
  income: number;
  expenses: number;
  savings: number;
  savingsRatePct: number;
}

export interface FinancialAnalyticsSnapshot {
  monthlySeries: MonthlyCashFlowPoint[];
  avgMonthlyIncome: number;
  avgMonthlyExpenses: number;
  avgSavingsRatePct: number;
  spendingDistribution: Array<{ category: string; total: number; sharePct: number; count: number }>;
  latestMonthBudgetAdherencePct: number;
  latestMonthKey: string;
  netWorthTrend: NetWorthSnapshot[];
  currentNetWorth: number;
  totalDebtBalance: number;
  weightedAverageDebtAprPct: number;
  goalsSummary: {
    totalTarget: number;
    totalSaved: number;
    overallProgressPct: number;
    onTrackCount: number;
    totalCount: number;
  };
}

export function buildFinancialAnalytics(params: {
  transactions: Transaction[];
  budgets: BudgetItem[];
  assets: AssetItem[];
  liabilities: LiabilityItem[];
  netWorthHistory: NetWorthSnapshot[];
  debts: DebtItem[];
  savingsGoals: SavingsGoal[];
}): FinancialAnalyticsSnapshot {
  const byMonth = new Map<string, { income: ReturnType<typeof d>; expenses: ReturnType<typeof d> }>();

  for (const tx of params.transactions) {
    const mk = getMonthKey(tx.date);
    const entry = byMonth.get(mk) ?? { income: d(0), expenses: d(0) };
    if (tx.type === 'income') entry.income = entry.income.plus(tx.amount);
    else entry.expenses = entry.expenses.plus(tx.amount);
    byMonth.set(mk, entry);
  }

  const monthlySeries: MonthlyCashFlowPoint[] = Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, vals]) => {
      const savings = vals.income.minus(vals.expenses);
      const rate = vals.income.gt(0) ? roundMoney(savings.div(vals.income).times(100), 1) : 0;
      return {
        monthKey,
        income: roundMoney(vals.income),
        expenses: roundMoney(vals.expenses),
        savings: roundMoney(savings),
        savingsRatePct: rate,
      };
    });

  const mCount = monthlySeries.length || 1;
  const avgMonthlyIncome = roundMoney(
    monthlySeries.reduce((acc, m) => acc.plus(m.income), d(0)).div(mCount)
  );
  const avgMonthlyExpenses = roundMoney(
    monthlySeries.reduce((acc, m) => acc.plus(m.expenses), d(0)).div(mCount)
  );
  const avgSavingsRatePct =
    avgMonthlyIncome > 0
      ? roundMoney(d(avgMonthlyIncome).minus(avgMonthlyExpenses).div(avgMonthlyIncome).times(100), 1)
      : 0;

  const latestMonthKey =
    monthlySeries.length > 0 ? monthlySeries[monthlySeries.length - 1].monthKey : '2026-11';
  const budgetEval = evaluateBudgets(params.budgets, params.transactions, 'monthly', latestMonthKey);
  const expenseLines = budgetEval.lines.filter((l) => l.budget.type === 'expense');
  const adherentLines = expenseLines.filter((l) => l.status !== 'over-budget').length;
  const latestMonthBudgetAdherencePct =
    expenseLines.length > 0 ? roundMoney((adherentLines / expenseLines.length) * 100, 1) : 100;

  const nwSummary = computeNetWorth(params.assets, params.liabilities);
  const totalDebtBalance = roundMoney(
    params.debts.reduce((acc, item) => acc.plus(item.balance), d(0))
  );
  const weightedApr =
    totalDebtBalance > 0
      ? roundMoney(
          params.debts
            .reduce((acc, item) => acc.plus(d(item.balance).times(item.aprPct)), d(0))
            .div(totalDebtBalance),
          2
        )
      : 0;

  const goalEvals = params.savingsGoals.map((g) => evaluateSavingsGoal(g));
  const totalTarget = roundMoney(
    params.savingsGoals.reduce((acc, g) => acc.plus(g.targetAmount), d(0))
  );
  const totalSaved = roundMoney(
    params.savingsGoals.reduce((acc, g) => acc.plus(g.currentAmount), d(0))
  );
  const overallProgressPct =
    totalTarget > 0 ? Math.min(100, roundMoney(d(totalSaved).div(totalTarget).times(100), 1)) : 0;

  return {
    monthlySeries,
    avgMonthlyIncome,
    avgMonthlyExpenses,
    avgSavingsRatePct,
    spendingDistribution: groupSpendingByCategory(params.transactions),
    latestMonthBudgetAdherencePct,
    latestMonthKey,
    netWorthTrend: [...params.netWorthHistory].sort((a, b) => a.date.localeCompare(b.date)),
    currentNetWorth: nwSummary.netWorth,
    totalDebtBalance,
    weightedAverageDebtAprPct: weightedApr,
    goalsSummary: {
      totalTarget,
      totalSaved,
      overallProgressPct,
      onTrackCount: goalEvals.filter((e) => e.onTrackForDeadline).length,
      totalCount: goalEvals.length,
    },
  };
}
