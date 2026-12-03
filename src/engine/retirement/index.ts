import type { RetirementConfig } from '../../types/finance';
import { assertRange, d, roundMoney } from '../core/decimal';

export interface RetirementYearPoint {
  age: number;
  phase: 'accumulation' | 'retirement';
  nominalBalance: number;
  realBalanceToday: number;
  annualContribution: number;
  annualWithdrawalNominal: number;
}

export interface RetirementAlternativeScenario {
  label: string;
  retirementAge: number;
  returnPct: number;
  projectedCorpusNominal: number;
  projectedCorpusReal: number;
  requiredCorpusNominal: number;
  surplusOrShortfallNominal: number;
}

export interface RetirementProjectionResult {
  yearsToRetirement: number;
  projectedCorpusNominal: number;
  projectedCorpusReal: number;
  requiredCorpusNominal: number;
  requiredCorpusReal: number;
  surplusOrShortfallNominal: number;
  surplusOrShortfallReal: number;
  requiredMonthlyContribution: number;
  firstYearRetirementExpenseNominal: number;
  fundsLastUntilAge: number;
  timeline: RetirementYearPoint[];
  alternatives: RetirementAlternativeScenario[];
  assumptions: string;
}

/**
 * Computes present value at retirement needed to fund inflation-growing monthly withdrawals
 * over `retirementDurationYears` at `postRetirementReturnPct`.
 */
function computeRequiredCorpusAtRetirement(
  firstYearAnnualExpenseNominal: number,
  postReturnPct: number,
  inflationPct: number,
  retirementYears: number
): number {
  const r = d(postReturnPct).div(100);
  const g = d(inflationPct).div(100);
  const E1 = d(firstYearAnnualExpenseNominal);

  // Growing annuity PV (beginning-of-year withdrawals for conservative margin)
  let pv = d(0);
  for (let t = 0; t < retirementYears; t++) {
    const cashFlow = E1.times(d(1).plus(g).pow(t));
    const disc = d(1).plus(r).pow(t);
    pv = pv.plus(cashFlow.div(disc));
  }
  return roundMoney(pv);
}

function projectAccumulation(
  currentSavings: number,
  monthlyContribution: number,
  annualReturnPct: number,
  years: number
): number {
  if (years <= 0) return roundMoney(currentSavings);
  const monthlyRate = d(annualReturnPct).div(100).div(12);
  let bal = d(currentSavings);
  const contrib = d(monthlyContribution);
  for (let m = 0; m < years * 12; m++) {
    bal = bal.times(d(1).plus(monthlyRate)).plus(contrib);
  }
  return roundMoney(bal);
}

export function calculateRetirementPlan(
  config: RetirementConfig
): RetirementProjectionResult {
  assertRange('Current age', config.currentAge, 16, 90);
  assertRange('Target retirement age', config.targetRetirementAge, config.currentAge + 1, 95);
  assertRange('Current savings', config.currentSavings, 0, 1e12);
  assertRange('Monthly contribution', config.monthlyContribution, 0, 1e9);
  assertRange('Pre-retirement return (%)', config.preRetirementReturnPct, -10, 40);
  assertRange('Post-retirement return (%)', config.postRetirementReturnPct, -5, 30);
  assertRange('Inflation (%)', config.inflationPct, 0, 20);
  assertRange('Monthly expenses today', config.monthlyExpensesToday, 0, 1e8);
  assertRange('Retirement duration (years)', config.retirementDurationYears, 5, 60);

  const yearsToRetirement = config.targetRetirementAge - config.currentAge;
  const inf = d(config.inflationPct).div(100);
  const inflatorAtRet = d(1).plus(inf).pow(yearsToRetirement);

  const firstYearAnnualExpenseNominal = roundMoney(
    d(config.monthlyExpensesToday).times(12).times(inflatorAtRet)
  );

  const requiredCorpusNominal = computeRequiredCorpusAtRetirement(
    firstYearAnnualExpenseNominal,
    config.postRetirementReturnPct,
    config.inflationPct,
    config.retirementDurationYears
  );
  const requiredCorpusReal = roundMoney(d(requiredCorpusNominal).div(inflatorAtRet));

  const projectedCorpusNominal = projectAccumulation(
    config.currentSavings,
    config.monthlyContribution,
    config.preRetirementReturnPct,
    yearsToRetirement
  );
  const projectedCorpusReal = roundMoney(d(projectedCorpusNominal).div(inflatorAtRet));

  const surplusOrShortfallNominal = roundMoney(
    d(projectedCorpusNominal).minus(requiredCorpusNominal)
  );
  const surplusOrShortfallReal = roundMoney(
    d(projectedCorpusReal).minus(requiredCorpusReal)
  );

  // Compute required monthly contribution to hit requiredCorpusNominal exactly
  const preMonthly = d(config.preRetirementReturnPct).div(100).div(12);
  const totalMonths = yearsToRetirement * 12;
  const fvOfCurrent = d(config.currentSavings).times(d(1).plus(preMonthly).pow(totalMonths));
  const gap = d(requiredCorpusNominal).minus(fvOfCurrent);
  let requiredMonthlyContribution = 0;
  if (gap.gt(0)) {
    if (preMonthly.isZero()) {
      requiredMonthlyContribution = roundMoney(gap.div(totalMonths));
    } else {
      const annuityFactor = d(1).plus(preMonthly).pow(totalMonths).minus(1).div(preMonthly);
      requiredMonthlyContribution = roundMoney(gap.div(annuityFactor));
    }
  }

  // Year-by-year full lifecycle timeline (accumulation + drawdown)
  const timeline: RetirementYearPoint[] = [];
  let bal = d(config.currentSavings);
  let fundsLastUntilAge = config.targetRetirementAge + config.retirementDurationYears;
  let depleted = false;

  timeline.push({
    age: config.currentAge,
    phase: 'accumulation',
    nominalBalance: roundMoney(bal),
    realBalanceToday: roundMoney(bal),
    annualContribution: 0,
    annualWithdrawalNominal: 0,
  });

  // Accumulation phase
  for (let y = 1; y <= yearsToRetirement; y++) {
    for (let m = 0; m < 12; m++) {
      bal = bal.times(d(1).plus(preMonthly)).plus(config.monthlyContribution);
    }
    const infY = d(1).plus(inf).pow(y);
    timeline.push({
      age: config.currentAge + y,
      phase: 'accumulation',
      nominalBalance: roundMoney(bal),
      realBalanceToday: roundMoney(bal.div(infY)),
      annualContribution: roundMoney(config.monthlyContribution * 12),
      annualWithdrawalNominal: 0,
    });
  }

  // Drawdown phase
  const postRate = d(config.postRetirementReturnPct).div(100);
  for (let ry = 1; ry <= config.retirementDurationYears; ry++) {
    const totalY = yearsToRetirement + ry;
    const annualWithdrawal = d(config.monthlyExpensesToday)
      .times(12)
      .times(d(1).plus(inf).pow(totalY - 1));

    // Withdraw at start of year, remaining corpus earns post-retirement return
    const afterWithdraw = bal.minus(annualWithdrawal);
    if (afterWithdraw.lte(0)) {
      bal = d(0);
      if (!depleted) {
        depleted = true;
        fundsLastUntilAge = config.targetRetirementAge + ry - 1;
      }
    } else {
      bal = afterWithdraw.times(d(1).plus(postRate));
    }

    const infY = d(1).plus(inf).pow(totalY);
    timeline.push({
      age: config.targetRetirementAge + ry,
      phase: 'retirement',
      nominalBalance: roundMoney(bal),
      realBalanceToday: roundMoney(bal.div(infY)),
      annualContribution: 0,
      annualWithdrawalNominal: roundMoney(annualWithdrawal),
    });
  }

  // Alternative scenarios
  const altSpecs = [
    { label: 'Conservative Return (-1.5%)', retAge: config.targetRetirementAge, retPct: Math.max(0.5, config.preRetirementReturnPct - 1.5) },
    { label: 'Delay Retirement (+3 Years)', retAge: Math.min(90, config.targetRetirementAge + 3), retPct: config.preRetirementReturnPct },
    { label: 'Retire Earlier (-2 Years)', retAge: Math.max(config.currentAge + 1, config.targetRetirementAge - 2), retPct: config.preRetirementReturnPct },
    { label: 'Optimistic Return (+1.5%)', retAge: config.targetRetirementAge, retPct: config.preRetirementReturnPct + 1.5 },
  ];

  const alternatives: RetirementAlternativeScenario[] = altSpecs.map((spec) => {
    const yrs = Math.max(1, spec.retAge - config.currentAge);
    const infl = d(1).plus(inf).pow(yrs);
    const exp1 = roundMoney(d(config.monthlyExpensesToday).times(12).times(infl));
    const reqNom = computeRequiredCorpusAtRetirement(
      exp1,
      config.postRetirementReturnPct,
      config.inflationPct,
      config.retirementDurationYears
    );
    const projNom = projectAccumulation(
      config.currentSavings,
      config.monthlyContribution,
      spec.retPct,
      yrs
    );
    return {
      label: spec.label,
      retirementAge: spec.retAge,
      returnPct: spec.retPct,
      projectedCorpusNominal: projNom,
      projectedCorpusReal: roundMoney(d(projNom).div(infl)),
      requiredCorpusNominal: reqNom,
      surplusOrShortfallNominal: roundMoney(d(projNom).minus(reqNom)),
    };
  });

  return {
    yearsToRetirement,
    projectedCorpusNominal,
    projectedCorpusReal,
    requiredCorpusNominal,
    requiredCorpusReal,
    surplusOrShortfallNominal,
    surplusOrShortfallReal,
    requiredMonthlyContribution,
    firstYearRetirementExpenseNominal: firstYearAnnualExpenseNominal,
    fundsLastUntilAge,
    timeline,
    alternatives,
    assumptions: `Deterministic projection assuming ${config.preRetirementReturnPct}% pre-retirement return, ${config.postRetirementReturnPct}% post-retirement return, and ${config.inflationPct}% constant annual inflation. Withdrawals occur at the beginning of each retirement year. Estimates are educational and not guaranteed.`,
  };
}
