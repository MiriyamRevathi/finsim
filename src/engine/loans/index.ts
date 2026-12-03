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

    let principalFromBase = basePayment.minus(interest);
    let extra = d(extraPeriodic);
    if (lumpSum > 0 && period === lumpSumPeriod) {
      extra = extra.plus(lumpSum);
    }

    const remainingAfterBase = begBal.minus(principalFromBase);
    if (extra.gt(remainingAfterBase)) {
      extra = remainingAfterBase.gt(0) ? remainingAfterBase : d(0);
    }

    const principalPaid = principalFromBase.plus(extra);
    const totalPayment = interest.plus(principalPaid);
    balance = begBal.minus(principalPaid);
    if (balance.lt(0.005)) {
      balance = d(0);
    }

    cumInterest = cumInterest.plus(interest);
    cumPrincipal = cumPrincipal.plus(principalPaid);

    rows.push({
      period,
      year: Math.ceil(period / periodsPerYear),
      beginningBalance: roundMoney(begBal),
      scheduledPayment: roundMoney(basePayment),
      extraPayment: roundMoney(extra),
      totalPayment: roundMoney(totalPayment),
      principalPaid: roundMoney(principalPaid),
      interestPaid: roundMoney(interest),
      endingBalance: roundMoney(balance),
      cumulativeInterest: roundMoney(cumInterest),
      cumulativePrincipal: roundMoney(cumPrincipal),
    });
  }

  return rows;
}

export function calculateLoanAmortization(input: LoanInput): LoanCalculationResult {
  assertRange('Principal', input.principal, 0, 1e12);
  assertRange('Annual rate (%)', input.annualRatePct, 0, 100);
  assertRange('Term (years)', input.termYears, 0.25, 60);

  const periodsPerYear = getLoanPeriodsPerYear(input.frequency);
  const scheduledPeriods = Math.max(1, Math.round(input.termYears * periodsPerYear));
  const periodicPayment = computePeriodicPayment(
    input.principal,
    input.annualRatePct,
    scheduledPeriods,
    periodsPerYear
  );

  const extraPeriodic = Math.max(0, input.extraPeriodicPayment ?? 0);
  const lumpSum = Math.max(0, input.lumpSumPayment ?? 0);
  const lumpSumPeriod = Math.max(1, Math.round(input.lumpSumPeriod ?? 1));

  const baselineSchedule = buildSchedule(
    input.principal,
    input.annualRatePct,
    scheduledPeriods,
    periodsPerYear,
    periodicPayment,
    0,
    0,
    1
  );

  const hasExtra = extraPeriodic > 0 || lumpSum > 0;
  const actualSchedule = hasExtra
    ? buildSchedule(
        input.principal,
        input.annualRatePct,
        scheduledPeriods,
        periodsPerYear,
        periodicPayment,
        extraPeriodic,
        lumpSum,
        lumpSumPeriod
      )
    : baselineSchedule;

  const baseLast = baselineSchedule[baselineSchedule.length - 1];
  const actLast = actualSchedule[actualSchedule.length - 1];

  const totalInterestScheduled = baseLast ? baseLast.cumulativeInterest : 0;
  const totalInterestActual = actLast ? actLast.cumulativeInterest : 0;
  const totalRepaymentScheduled = roundMoney(d(input.principal).plus(totalInterestScheduled));
  const totalRepaymentActual = roundMoney(d(input.principal).plus(totalInterestActual));
  const interestSaved = roundMoney(d(totalInterestScheduled).minus(totalInterestActual));
  const periodsSaved = Math.max(0, baselineSchedule.length - actualSchedule.length);
  const yearsSaved = roundMoney(d(periodsSaved).div(periodsPerYear), 2);

  return {
    periodicPayment,
    periodsPerYear,
    scheduledPeriods: baselineSchedule.length,
    actualPeriods: actualSchedule.length,
    totalInterestScheduled,
    totalInterestActual,
    totalRepaymentScheduled,
    totalRepaymentActual,
    interestSaved,
    periodsSaved,
    yearsSaved,
    schedule: actualSchedule,
    formulaLabel:
      input.annualRatePct === 0
        ? 'EMI = P / n (0% interest)'
        : 'EMI = P × i × (1+i)^n / ((1+i)^n - 1)',
  };
}
