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
      }
      const contribFV = C.times(totalMonths).plus(contribInterest);
      const balance = principalFV.plus(contribFV);
      return { balance, totalContrib, interest: balance.minus(totalContrib) };
    }

    const nDec = d(n);
    const ratePerComp = r.div(nDec);
    const principalFV = P.times(d(1).plus(ratePerComp).pow(nDec.times(tDec)));

    let contribFV = d(0);
    if (C.gt(0) && totalMonths > 0) {
      if (r.isZero()) {
        contribFV = C.times(totalMonths);
      } else {
        // Exact effective monthly rate equivalent to nominal r compounded n times/yr
        const effMonthly = d(1).plus(ratePerComp).pow(nDec.div(12)).minus(1);
        const factor = d(1).plus(effMonthly).pow(totalMonths).minus(1).div(effMonthly);
        contribFV = C.times(factor);
        if (timing === 'beginning') {
          contribFV = contribFV.times(d(1).plus(effMonthly));
        }
      }
    }

    const balance = principalFV.plus(contribFV);
    return { balance, totalContrib, interest: balance.minus(totalContrib) };
  };

  const yearlySchedule: CompoundYearPoint[] = [];
  for (let y = 0; y <= totalYears; y++) {
    const pt = computeAtTime(y);
    yearlySchedule.push({
      year: y,
      totalContributions: roundMoney(pt.totalContrib),
      interestEarned: roundMoney(pt.interest),
      balance: roundMoney(pt.balance),
    });
  }

  const finalPoint = fractionalYear > 0 ? computeAtTime(input.years) : computeAtTime(totalYears);

  const effectiveAnnualRatePct =
    input.compounding === 'simple'
      ? roundRate(input.annualRatePct, 4)
      : roundRate(d(1).plus(r.div(n)).pow(n).minus(1).times(100), 4);

  const formulaLabel =
    input.compounding === 'simple'
      ? 'FV = P(1 + r·t)'
      : `FV = P(1 + r/${n})^(${n}·t)`;

  const assumptions =
    input.compounding === 'simple'
      ? `Simple interest applied linearly to principal${monthlyContrib > 0 ? ` and each ${timing}-of-month contribution` : ''}.`
      : `Compounded ${input.compounding} (n=${n}/yr)${monthlyContrib > 0 ? ` with ${timing}-of-month contributions using exact equivalent monthly rate` : ''}.`;

  return {
    mode: input.compounding,
    periodsPerYear: n,
    futureValue: roundMoney(finalPoint.balance),
    totalPrincipalAndContributions: roundMoney(finalPoint.totalContrib),
    totalInterest: roundMoney(finalPoint.interest),
    effectiveAnnualRatePct,
    formulaLabel,
    assumptions,
    yearlySchedule,
  };
}

/**
 * Compares Simple, Annual, Quarterly, Monthly, and Daily compounding side by side.
 */
export function compareAllCompoundingModes(
  principal: number,
  annualRatePct: number,
  years: number,
  monthlyContribution = 0,
  contributionTiming: ContributionTiming = 'end'
): CompoundInterestResult[] {
  const modes: CompoundingMode[] = ['simple', 'annually', 'quarterly', 'monthly', 'daily'];
  return modes.map((compounding) =>
    calculateCompoundInterest({
      principal,
      annualRatePct,
      years,
      compounding,
      monthlyContribution,
      contributionTiming,
    })
  );
}
