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
      cumInterest = cumInterest.plus(interest);
    }

    // 2. Pay minimum payment on every active debt
    for (const item of activeDebts) {
      if (item.balance.lte(0.005)) continue;
      const pay = item.balance.lt(item.minPayment) ? item.balance : item.minPayment;
      const actualPay = pay.gt(remainingBudget) ? remainingBudget : pay;
      item.balance = item.balance.minus(actualPay);
      remainingBudget = remainingBudget.minus(actualPay);
      totalPaid = totalPaid.plus(actualPay);
      if (item.balance.lte(0.005) && item.payoffMonth === 0) {
        item.balance = d(0);
        item.payoffMonth = month;
      }
    }

    // 3. Allocate leftover budget (freed minimums + extra payment) according to strategy
    if (remainingBudget.gt(0.005)) {
      const open = activeDebts.filter((item) => item.balance.gt(0.005));
      open.sort((a, b) => {
        if (strategy === 'snowball') {
          const diff = a.balance.minus(b.balance).toNumber();
          return diff !== 0 ? diff : b.aprPct - a.aprPct;
        }
        const diff = b.aprPct - a.aprPct;
        return diff !== 0 ? diff : a.balance.minus(b.balance).toNumber();
      });

      for (const target of open) {
        if (remainingBudget.lte(0.005)) break;
        const pay = target.balance.lt(remainingBudget) ? target.balance : remainingBudget;
        target.balance = target.balance.minus(pay);
        remainingBudget = remainingBudget.minus(pay);
        totalPaid = totalPaid.plus(pay);
        if (target.balance.lte(0.005) && target.payoffMonth === 0) {
          target.balance = d(0);
          target.payoffMonth = month;
        }
      }
    }

    const totalRem = activeDebts.reduce((acc, item) => acc.plus(item.balance), d(0));
    timeline.push({
      month,
      totalRemainingBalance: roundMoney(totalRem),
      cumulativeInterestPaid: roundMoney(cumInterest),
    });

    if (month === MAX_MONTHS && totalRem.gt(0.01)) {
      nonAmortizingWarning = true;
    }
  }

  const payoffOrder: DebtPayoffOrderItem[] = activeDebts
    .map((item) => ({
      debtId: item.id,
      name: item.name,
      startingBalance: roundMoney(item.startingBalance),
      aprPct: item.aprPct,
      payoffMonth: item.payoffMonth || month,
      payoffDate: addMonthsToIso(startDateIso, item.payoffMonth || month),
      totalInterestPaid: roundMoney(item.interestPaid),
    }))
    .sort((a, b) => a.payoffMonth - b.payoffMonth);

  return {
    strategy,
    totalMonths: month,
    debtFreeDate: addMonthsToIso(startDateIso, month),
    totalStartingDebt: roundMoney(totalStartingDebt),
    totalInterestPaid: roundMoney(cumInterest),
    totalAmountPaid: roundMoney(totalPaid),
    nonAmortizingWarning,
    payoffOrder,
    monthlyTimeline: timeline,
  };
}

export function compareDebtStrategies(
  debts: DebtItem[],
  extraMonthlyPayment: number,
  startDateIso = '2026-11-01'
): DebtComparisonResult {
  const snowball = simulateDebtStrategy(debts, extraMonthlyPayment, 'snowball', startDateIso);
  const avalanche = simulateDebtStrategy(debts, extraMonthlyPayment, 'avalanche', startDateIso);
  const minimumOnly = simulateDebtStrategy(debts, 0, 'avalanche', startDateIso);

  return {
    snowball,
    avalanche,
    minimumOnly,
    avalancheInterestSavingsVsSnowball: roundMoney(
      d(snowball.totalInterestPaid).minus(avalanche.totalInterestPaid)
    ),
    extraPaymentInterestSavings: roundMoney(
      d(minimumOnly.totalInterestPaid).minus(avalanche.totalInterestPaid)
    ),
    monthsSavedWithExtra: Math.max(0, minimumOnly.totalMonths - avalanche.totalMonths),
  };
}
