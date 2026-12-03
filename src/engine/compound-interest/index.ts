import { assertRange, d, roundMoney, roundRate } from '../core/decimal';

export type CompoundingMode = 'simple' | 'annually' | 'quarterly' | 'monthly' | 'daily';
export type ContributionTiming = 'end' | 'beginning';

export interface CompoundInterestInput {
  principal: number;
  annualRatePct: number;
  years: number;
  compounding: CompoundingMode;
  monthlyContribution?: number;
  contributionTiming?: ContributionTiming;
}

export interface CompoundYearPoint {
  year: number;
  totalContributions: number;
  interestEarned: number;
  balance: number;
}

export interface CompoundInterestResult {
  mode: CompoundingMode;
  periodsPerYear: number;
  futureValue: number;
  totalPrincipalAndContributions: number;
  totalInterest: number;
  effectiveAnnualRatePct: number;
  formulaLabel: string;
  assumptions: string;
  yearlySchedule: CompoundYearPoint[];
}

export function getPeriodsPerYear(mode: CompoundingMode): number {
  switch (mode) {
    case 'simple':
      return 0;
    case 'annually':
      return 1;
    case 'quarterly':
      return 4;
    case 'monthly':
      return 12;
    case 'daily':
      return 365;
  }
}

/**
 * Computes compound or simple interest with optional monthly contributions.
 *
 * Formulas:
 * - Simple Interest (no contributions): FV = P * (1 + r * t)
 * - Simple Interest (with monthly contributions): each contribution earns simple interest
 *   for its exact remaining time fraction in years.
 * - Compound Interest: FV_principal = P * (1 + r/n)^(n*t)
 *   Contributions use exact effective monthly rate i_m = (1 + r/n)^(n/12) - 1:
 *   End-of-month (ordinary annuity): FV_c = C * ((1 + i_m)^(12t) - 1) / i_m
 *   Beginning-of-month (annuity due): FV_c * (1 + i_m)
 */
export function calculateCompoundInterest(
  input: CompoundInterestInput
): CompoundInterestResult {
  assertRange('Principal', input.principal, 0, 1e12);
  assertRange('Annual rate (%)', input.annualRatePct, 0, 100);
  assertRange('Years', input.years, 0, 100);
  const monthlyContrib = input.monthlyContribution ?? 0;
  assertRange('Monthly contribution', monthlyContrib, 0, 1e9);

  const timing: ContributionTiming = input.contributionTiming ?? 'end';
  const P = d(input.principal);
  const r = d(input.annualRatePct).div(100);
  const C = d(monthlyContrib);
  const n = getPeriodsPerYear(input.compounding);
  const totalYears = Math.floor(input.years);
  const fractionalYear = input.years - totalYears;

  const computeAtTime = (tYears: number) => {
    const tDec = d(tYears);
    const totalMonths = Math.round(tYears * 12);
    const totalContrib = P.plus(C.times(totalMonths));

    if (tYears === 0) {
      return { balance: P, totalContrib: P, interest: d(0) };
    }

    if (input.compounding === 'simple') {
      const principalFV = P.times(d(1).plus(r.times(tDec)));
      let contribInterest = d(0);
      for (let m = 1; m <= totalMonths; m++) {
        const monthsInvested = timing === 'beginning' ? totalMonths - m + 1 : totalMonths - m;
        contribInterest = contribInterest.plus(C.times(r).times(d(monthsInvested).div(12)));
