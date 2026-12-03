import type { BudgetItem, BudgetPeriod, Transaction } from '../../types/finance';
import { d, getMonthKey, roundMoney } from '../core/decimal';

export type BudgetStatus = 'on-track' | 'approaching-limit' | 'over-budget';

export interface BudgetLineEvaluation {
  budget: BudgetItem;
  normalizedLimit: number; // Limit adjusted to the evaluated period (monthly or yearly)
  actualAmount: number;
  remaining: number;
  utilizationPct: number;
  status: BudgetStatus;
}

export interface BudgetSummary {
  period: BudgetPeriod;
  periodLabel: string;
  plannedIncome: number;
  actualIncome: number;
  plannedExpenses: number;
  actualExpenses: number;
  plannedSavings: number;
  actualSavings: number;
  overallExpenseUtilizationPct: number;
  alertsCount: number;
  lines: BudgetLineEvaluation[];
}

/**
 * Evaluates all budget categories against actual transactions for either a specific month (YYYY-MM)
 * or a full year (YYYY). Monthly budgets scale by 12x for yearly evaluation; yearly budgets scale by 1/12 for monthly.
 */
export function evaluateBudgets(
  budgets: BudgetItem[],
  transactions: Transaction[],
  period: BudgetPeriod,
  periodKey: string // 'YYYY-MM' for monthly, 'YYYY' for yearly
): BudgetSummary {
  const matchingTx = transactions.filter((tx) => {
    if (period === 'monthly') {
      return getMonthKey(tx.date) === periodKey;
    }
    return tx.date.startsWith(periodKey);
  });

  const actualByKey = new Map<string, ReturnType<typeof d>>();
  let actualIncomeTotal = d(0);
  let actualExpenseTotal = d(0);

  for (const tx of matchingTx) {
    const amt = d(Math.abs(tx.amount));
    const mapKey = `${tx.type}::${tx.category.toLowerCase()}`;
    actualByKey.set(mapKey, (actualByKey.get(mapKey) ?? d(0)).plus(amt));
    if (tx.type === 'income') {
      actualIncomeTotal = actualIncomeTotal.plus(amt);
    } else {
      actualExpenseTotal = actualExpenseTotal.plus(amt);
    }
  }

  let plannedIncome = d(0);
  let plannedExpenses = d(0);
  let alertsCount = 0;

  const lines: BudgetLineEvaluation[] = budgets.map((budget) => {
    let limitDec = d(budget.limit);
    if (period === 'yearly' && budget.period === 'monthly') {
      limitDec = limitDec.times(12);
    } else if (period === 'monthly' && budget.period === 'yearly') {
      limitDec = limitDec.div(12);
    }

    const actualDec = actualByKey.get(`${budget.type}::${budget.category.toLowerCase()}`) ?? d(0);
    const remainingDec = limitDec.minus(actualDec);
    const utilizationPct = limitDec.gt(0)
      ? roundMoney(actualDec.div(limitDec).times(100), 1)
      : actualDec.gt(0)
      ? 100
      : 0;

    if (budget.type === 'income') {
      plannedIncome = plannedIncome.plus(limitDec);
    } else {
      plannedExpenses = plannedExpenses.plus(limitDec);
    }

    let status: BudgetStatus = 'on-track';
    if (budget.type === 'expense') {
      if (actualDec.gt(limitDec)) {
        status = 'over-budget';
        alertsCount++;
      } else if (utilizationPct >= budget.alertThresholdPct) {
        status = 'approaching-limit';
        alertsCount++;
      }
    }

    return {
      budget,
      normalizedLimit: roundMoney(limitDec),
      actualAmount: roundMoney(actualDec),
      remaining: roundMoney(remainingDec),
      utilizationPct,
      status,
    };
  });

  const plannedSavings = plannedIncome.minus(plannedExpenses);
  const actualSavings = actualIncomeTotal.minus(actualExpenseTotal);
  const overallExpenseUtilizationPct = plannedExpenses.gt(0)
    ? roundMoney(actualExpenseTotal.div(plannedExpenses).times(100), 1)
    : 0;

  return {
    period,
    periodLabel: periodKey,
    plannedIncome: roundMoney(plannedIncome),
    actualIncome: roundMoney(actualIncomeTotal),
    plannedExpenses: roundMoney(plannedExpenses),
    actualExpenses: roundMoney(actualExpenseTotal),
    plannedSavings: roundMoney(plannedSavings),
    actualSavings: roundMoney(actualSavings),
    overallExpenseUtilizationPct,
    alertsCount,
    lines,
  };
}
