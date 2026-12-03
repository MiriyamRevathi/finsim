import type { FinancialScenario } from '../../types/finance';
import { d, roundMoney } from '../core/decimal';

export interface ScenarioYearPoint {
  year: number;
  age: number;
  nominalWealth: number;
  realWealth: number;
  cumulativeSavings: number;
}

export interface ScenarioEvaluation {
  scenario: FinancialScenario;
  monthlySurplus: number;
  savingsRatePct: number;
  finalNominalWealth: number;
  finalRealWealth: number;
  wealthAtRetirementNominal: number;
  wealthAtRetirementReal: number;
  totalContributions: number;
  estimatedGrowth: number;
  yearlyCurve: ScenarioYearPoint[];
}

export function evaluateScenario(scenario: FinancialScenario): ScenarioEvaluation {
  const horizon = Math.max(1, Math.min(60, Math.round(scenario.horizonYears)));
  const monthlySurplus = roundMoney(d(scenario.monthlyIncome).minus(scenario.monthlyExpenses));
  const savingsRatePct =
    scenario.monthlyIncome > 0
      ? roundMoney(d(monthlySurplus).div(scenario.monthlyIncome).times(100), 2)
      : 0;

  const monthlyReturn = d(scenario.expectedReturnPct).div(100).div(12);
  const inf = d(scenario.inflationPct).div(100);
  const contrib = d(Math.max(0, scenario.monthlyContribution));

  let wealth = d(Math.max(0, scenario.initialInvestments));
  let cumContrib = wealth;

  const yearlyCurve: ScenarioYearPoint[] = [
    {
      year: 0,
      age: scenario.currentAge,
      nominalWealth: roundMoney(wealth),
      realWealth: roundMoney(wealth),
      cumulativeSavings: roundMoney(cumContrib),
    },
  ];

  const yearsToRetire = Math.max(0, scenario.retirementAge - scenario.currentAge);
  let wealthAtRetNom = roundMoney(wealth);
  let wealthAtRetReal = roundMoney(wealth);

  for (let y = 1; y <= horizon; y++) {
    for (let m = 0; m < 12; m++) {
      wealth = wealth.times(d(1).plus(monthlyReturn)).plus(contrib);
      cumContrib = cumContrib.plus(contrib);
    }
    const inflator = d(1).plus(inf).pow(y);
    const nom = roundMoney(wealth);
    const real = roundMoney(wealth.div(inflator));
    yearlyCurve.push({
      year: y,
      age: scenario.currentAge + y,
      nominalWealth: nom,
      realWealth: real,
      cumulativeSavings: roundMoney(cumContrib),
    });

    if (y === yearsToRetire) {
      wealthAtRetNom = nom;
      wealthAtRetReal = real;
    }
  }

  const finalPt = yearlyCurve[yearlyCurve.length - 1];
  if (yearsToRetire > horizon) {
    wealthAtRetNom = finalPt.nominalWealth;
    wealthAtRetReal = finalPt.realWealth;
  }

  return {
    scenario,
    monthlySurplus,
    savingsRatePct,
    finalNominalWealth: finalPt.nominalWealth,
    finalRealWealth: finalPt.realWealth,
    wealthAtRetirementNominal: wealthAtRetNom,
    wealthAtRetirementReal: wealthAtRetReal,
    totalContributions: finalPt.cumulativeSavings,
    estimatedGrowth: roundMoney(d(finalPt.nominalWealth).minus(finalPt.cumulativeSavings)),
    yearlyCurve,
  };
}
