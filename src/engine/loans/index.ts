import type { RepaymentFrequency } from '../../types/finance';
import { assertRange, d, roundMoney } from '../core/decimal';

export interface LoanInput {
  principal: number;
  annualRatePct: number;
  termYears: number;
  frequency: RepaymentFrequency;
  extraPeriodicPayment?: number;
  lumpSumPayment?: number;
  lumpSumPeriod?: number; // 1-indexed payment period
}

export interface AmortizationRow {
  period: number;
  year: number;
  beginningBalance: number;
  scheduledPayment: number;
  extraPayment: number;
  totalPayment: number;
  principalPaid: number;
  interestPaid: number;
  endingBalance: number;
  cumulativeInterest: number;
  cumulativePrincipal: number;
}

export interface LoanCalculationResult {
  periodicPayment: number;
  periodsPerYear: number;
  scheduledPeriods: number;
  actualPeriods: number;
  totalInterestScheduled: number;
  totalInterestActual: number;
  totalRepaymentScheduled: number;
  totalRepaymentActual: number;
  interestSaved: number;
  periodsSaved: number;
  yearsSaved: number;
  schedule: AmortizationRow[];
  formulaLabel: string;
}

export function getLoanPeriodsPerYear(frequency: RepaymentFrequency): number {
  switch (frequency) {
    case 'monthly':
      return 12;
    case 'biweekly':
      return 26;
    case 'quarterly':
      return 4;
  }
}

/**
 * Standard EMI formula:
 * EMI = P * i * (1 + i)^n / ((1 + i)^n - 1)
 * Zero-interest boundary case (i = 0): EMI = P / n
 */
export function computePeriodicPayment(
  principal: number,
  annualRatePct: number,
  totalPeriods: number,
  periodsPerYear: number
): number {
  assertRange('Principal', principal, 0, 1e12);
  assertRange('Annual rate (%)', annualRatePct, 0, 100);
  assertRange('Total periods', totalPeriods, 1, 2600);

  if (principal === 0) return 0;

  const P = d(principal);
  const n = d(totalPeriods);

  if (annualRatePct === 0) {
    return roundMoney(P.div(n));
  }

  const i = d(annualRatePct).div(100).div(periodsPerYear);
  const factor = d(1).plus(i).pow(n);
  const emi = P.times(i).times(factor).div(factor.minus(1));
  return roundMoney(emi);
}

function buildSchedule(
  principal: number,
  annualRatePct: number,
  totalPeriods: number,
  periodsPerYear: number,
  scheduledPayment: number,
  extraPeriodic: number,
  lumpSum: number,
  lumpSumPeriod: number
): AmortizationRow[] {
  const i = d(annualRatePct).div(100).div(periodsPerYear);
  let balance = d(principal);
  let cumInterest = d(0);
  let cumPrincipal = d(0);
  const rows: AmortizationRow[] = [];

  const maxGuard = totalPeriods + 24;
  for (let period = 1; period <= maxGuard && balance.gt(0.005); period++) {
    const begBal = balance;
    const interest = begBal.times(i).toDecimalPlaces(2, 4); // ROUND_HALF_UP = 4

    let basePayment = d(scheduledPayment);
    // On final scheduled period or when remaining balance + interest is smaller than payment
    const fullPayoffNeeded = begBal.plus(interest);
    if (basePayment.gte(fullPayoffNeeded)) {
      basePayment = fullPayoffNeeded;
    }

