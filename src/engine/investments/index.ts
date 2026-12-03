import type { InvestmentConfig } from '../../types/finance';
import { assertRange, d, roundMoney, roundRate } from '../core/decimal';

export interface InvestmentYearPoint {
  year: number;
  totalContributions: number;
  nominalValue: number;
  realValue: number;
  cumulativeEarnings: number;
  cumulativeFeeDrag: number;
}

export interface InvestmentSimulationResult {
  futureValueNominal: number;
  futureValueReal: number;
  totalContributions: number;
  estimatedEarningsNominal: number;
  estimatedEarningsReal: number;
  effectiveAnnualReturnPct: number;
  netNominalReturnPct: number;
  realAnnualReturnPct: number;
  estimatedFeeDrag: number;
  yearlyBreakdown: InvestmentYearPoint[];
  assumptions: string;
}

function freqToCount(freq: 'annually' | 'quarterly' | 'monthly' | 'daily'): number {
  switch (freq) {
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
 * Projects long-term investment growth with periodic contributions, annual fee drag,
 * configurable compounding frequency, and inflation purchasing-power adjustment.
 *
 * Net nominal annual rate: r_net = max(-0.99, r_gross - fee)
 * Real annual return (Fisher): r_real = (1 + EAR_net) / (1 + inflation) - 1
 * Contributions occur at the end of each contribution period.
 */
export function simulateInvestment(
  config: InvestmentConfig
): InvestmentSimulationResult {
  assertRange('Initial investment', config.initialInvestment, 0, 1e12);
  assertRange('Contribution amount', config.contributionAmount, 0, 1e9);
  assertRange('Duration (years)', config.durationYears, 1, 80);
  assertRange('Expected annual return (%)', config.expectedAnnualReturnPct, -50, 100);
  assertRange('Annual fee (%)', config.annualFeePct, 0, 10);
  assertRange('Inflation (%)', config.inflationPct, -5, 30);

  const compN = freqToCount(config.compoundingFrequency);
  const contribM = freqToCount(config.contributionFrequency);

  const grossRate = d(config.expectedAnnualReturnPct).div(100);
  const feeRate = d(config.annualFeePct).div(100);
  const netRate = grossRate.minus(feeRate);
  const inflationRate = d(config.inflationPct).div(100);

  // Effective rate per contribution period (with and without fees to quantify exact fee drag)
  const effPerContribNet = netRate.isZero()
    ? d(0)
    : d(1).plus(netRate.div(compN)).pow(d(compN).div(contribM)).minus(1);

  const effPerContribGross = grossRate.isZero()
    ? d(0)
    : d(1).plus(grossRate.div(compN)).pow(d(compN).div(contribM)).minus(1);

  const earNet = d(1).plus(netRate.div(compN)).pow(compN).minus(1);
  const realAnnual = d(1).plus(earNet).div(d(1).plus(inflationRate)).minus(1);

  let balNet = d(config.initialInvestment);
  let balGross = d(config.initialInvestment);
  let totalContrib = d(config.initialInvestment);
  const contribDec = d(config.contributionAmount);

  const yearlyBreakdown: InvestmentYearPoint[] = [
    {
      year: 0,
      totalContributions: roundMoney(totalContrib),
      nominalValue: roundMoney(balNet),
      realValue: roundMoney(balNet),
      cumulativeEarnings: 0,
      cumulativeFeeDrag: 0,
    },
  ];

  for (let year = 1; year <= config.durationYears; year++) {
    for (let p = 0; p < contribM; p++) {
      balNet = balNet.times(d(1).plus(effPerContribNet)).plus(contribDec);
      balGross = balGross.times(d(1).plus(effPerContribGross)).plus(contribDec);
      totalContrib = totalContrib.plus(contribDec);
    }

    const inflator = d(1).plus(inflationRate).pow(year);
    const realVal = balNet.div(inflator);
    const feeDrag = balGross.minus(balNet);

    yearlyBreakdown.push({
      year,
      totalContributions: roundMoney(totalContrib),
      nominalValue: roundMoney(balNet),
      realValue: roundMoney(realVal),
      cumulativeEarnings: roundMoney(balNet.minus(totalContrib)),
      cumulativeFeeDrag: roundMoney(feeDrag),
    });
  }

  const finalRow = yearlyBreakdown[yearlyBreakdown.length - 1];

  return {
    futureValueNominal: finalRow.nominalValue,
    futureValueReal: finalRow.realValue,
    totalContributions: finalRow.totalContributions,
    estimatedEarningsNominal: finalRow.cumulativeEarnings,
    estimatedEarningsReal: roundMoney(d(finalRow.realValue).minus(finalRow.totalContributions)),
    effectiveAnnualReturnPct: roundRate(earNet.times(100), 3),
    netNominalReturnPct: roundRate(netRate.times(100), 3),
    realAnnualReturnPct: roundRate(realAnnual.times(100), 3),
    estimatedFeeDrag: finalRow.cumulativeFeeDrag,
    yearlyBreakdown,
    assumptions: `Assumes constant hypothetical net nominal return of ${roundRate(netRate.times(100), 2)}% (${config.expectedAnnualReturnPct}% gross minus ${config.annualFeePct}% annual fee), ${config.compoundingFrequency} compounding, end-of-period ${config.contributionFrequency} contributions, and ${config.inflationPct}% constant inflation. Does not account for taxes or market volatility.`,
  };
}
