import type { DebtItem } from '../../types/finance';
import { addMonthsToIso, d, roundMoney } from '../core/decimal';

export type DebtStrategy = 'snowball' | 'avalanche';

export interface DebtPayoffOrderItem {
  debtId: string;
  name: string;
  startingBalance: number;
  aprPct: number;
  payoffMonth: number;
  payoffDate: string;
  totalInterestPaid: number;
}

export interface DebtMonthlyPoint {
  month: number;
  totalRemainingBalance: number;
  cumulativeInterestPaid: number;
}

export interface DebtStrategyResult {
  strategy: DebtStrategy;
  totalMonths: number;
  debtFreeDate: string;
  totalStartingDebt: number;
  totalInterestPaid: number;
  totalAmountPaid: number;
  nonAmortizingWarning: boolean;
  payoffOrder: DebtPayoffOrderItem[];
  monthlyTimeline: DebtMonthlyPoint[];
}

export interface DebtComparisonResult {
  snowball: DebtStrategyResult;
  avalanche: DebtStrategyResult;
  minimumOnly: DebtStrategyResult;
  avalancheInterestSavingsVsSnowball: number;
  extraPaymentInterestSavings: number;
  monthsSavedWithExtra: number;
}

function simulateDebtStrategy(
  debts: DebtItem[],
  extraMonthlyPayment: number,
  strategy: DebtStrategy,
  startDateIso: string
): DebtStrategyResult {
  const activeDebts = debts
    .filter((item) => item.balance > 0)
    .map((item) => ({
      id: item.id,
      name: item.name,
      startingBalance: d(item.balance),
      balance: d(item.balance),
      monthlyRate: d(item.aprPct).div(100).div(12),
      aprPct: item.aprPct,
      minPayment: d(Math.max(0, item.minimumPayment)),
      interestPaid: d(0),
      payoffMonth: 0,
    }));

  const totalStartingDebt = activeDebts.reduce((acc, item) => acc.plus(item.startingBalance), d(0));

  if (activeDebts.length === 0) {
    return {
      strategy,
      totalMonths: 0,
      debtFreeDate: startDateIso,
      totalStartingDebt: 0,
      totalInterestPaid: 0,
      totalAmountPaid: 0,
      nonAmortizingWarning: false,
      payoffOrder: [],
      monthlyTimeline: [{ month: 0, totalRemainingBalance: 0, cumulativeInterestPaid: 0 }],
    };
  }

  // Total fixed monthly budget = sum of all original minimum payments + extra payment
  // As each debt is paid off, its minimum payment rolls into the next target debt.
  const totalMonthlyBudget = activeDebts
    .reduce((acc, item) => acc.plus(item.minPayment), d(0))
    .plus(Math.max(0, extraMonthlyPayment));

  const timeline: DebtMonthlyPoint[] = [
    { month: 0, totalRemainingBalance: roundMoney(totalStartingDebt), cumulativeInterestPaid: 0 },
  ];

  let month = 0;
  let cumInterest = d(0);
  let totalPaid = d(0);
  const MAX_MONTHS = 600;
  let nonAmortizingWarning = false;

  while (activeDebts.some((item) => item.balance.gt(0.005)) && month < MAX_MONTHS) {
    month++;
    let remainingBudget = totalMonthlyBudget;

    // 1. Accrue monthly interest on all open balances
    for (const item of activeDebts) {
      if (item.balance.lte(0.005)) continue;
      const interest = item.balance.times(item.monthlyRate).toDecimalPlaces(2, 4);
      item.balance = item.balance.plus(interest);
      item.interestPaid = item.interestPaid.plus(interest);
