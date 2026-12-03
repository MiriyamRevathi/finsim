import { assertRange, d, roundMoney, roundRate } from '../core/decimal';

export interface InflationInput {
  amountToday: number;
  annualInflationPct: number;
  nominalReturnPct: number;
  years: number;
}

export interface InflationYearPoint {
  year: number;
  purchasingPowerOfCash: number;
  futureEquivalentExpense: number;
  nominalSavingsValue: number;
  realSavingsValue: number;
  cumulativeInflationPct: number;
}

export interface InflationResult {
  realReturnPct: number;
  approximateRealReturnPct: number;
  purchasingPowerAtEnd: number;
  purchasingPowerLossPct: number;
  futureExpenseAtEnd: number;
  nominalInvestmentEnd: number;
  realInvestmentEnd: number;
  yearlySchedule: InflationYearPoint[];
  formulaLabel: string;
}

export interface HistoricalInflationSample {
  id: string;
  label: string;
  period: string;
  avgAnnualRatePct: number;
  note: string;
}

/**
 * Explicitly labeled educational historical reference regimes (local static sample presets,
 * NOT live economic statistics).
 */
export const HISTORICAL_SAMPLE_PRESETS: HistoricalInflationSample[] = [
  {
    id: 'low-target',
    label: 'Low Target Regime (Sample)',
    period: 'Illustrative 2.0% benchmark',
    avgAnnualRatePct: 2.0,
    note: 'Common central-bank long-term inflation anchor used in textbook models.',
  },
  {
    id: 'long-term-us',
    label: 'Historical Multi-Decade Average (Sample)',
    period: 'Illustrative ~3.2% long-run sample',
    avgAnnualRatePct: 3.2,
    note: 'Educational sample representing typical multi-decade developed-economy CPI averages.',
  },
  {
    id: 'elevated-cycle',
    label: 'Elevated Inflation Stress (Sample)',
    period: 'Illustrative 5.5% stress test',
    avgAnnualRatePct: 5.5,
    note: 'Educational stress-testing rate for periods of supply shocks and high price growth.',
  },
  {
    id: 'high-inflation',
    label: 'High Inflation Decade (Sample)',
    period: 'Illustrative 8.0% historical peak sample',
    avgAnnualRatePct: 8.0,
    note: 'Educational stress scenario illustrating rapid purchasing power erosion.',
  },
];

/**
 * Exact Fisher equation:
 * Real return = (1 + nominal return) / (1 + inflation rate) - 1
 */
export function calculateRealReturnPct(
  nominalReturnPct: number,
  inflationPct: number
): number {
  assertRange('Nominal return (%)', nominalReturnPct, -90, 200);
  assertRange('Inflation (%)', inflationPct, -20, 100);
  const nom = d(nominalReturnPct).div(100);
  const inf = d(inflationPct).div(100);
  const real = d(1).plus(nom).div(d(1).plus(inf)).minus(1);
  return roundRate(real.times(100), 4);
}

export function analyzeInflation(input: InflationInput): InflationResult {
  assertRange('Amount today', input.amountToday, 0, 1e12);
  assertRange('Annual inflation (%)', input.annualInflationPct, -10, 50);
  assertRange('Nominal return (%)', input.nominalReturnPct, -50, 100);
  assertRange('Years', input.years, 1, 80);

  const realReturnPct = calculateRealReturnPct(input.nominalReturnPct, input.annualInflationPct);
  const approximateRealReturnPct = roundRate(input.nominalReturnPct - input.annualInflationPct, 4);

  const base = d(input.amountToday);
  const inf = d(input.annualInflationPct).div(100);
  const nom = d(input.nominalReturnPct).div(100);

  const yearlySchedule: InflationYearPoint[] = [];

  for (let y = 0; y <= input.years; y++) {
    const inflator = d(1).plus(inf).pow(y);
    const purchasingPower = base.div(inflator);
    const futureExpense = base.times(inflator);
    const nominalVal = base.times(d(1).plus(nom).pow(y));
    const realVal = nominalVal.div(inflator);
    const cumInfPct = inflator.minus(1).times(100);

    yearlySchedule.push({
      year: y,
      purchasingPowerOfCash: roundMoney(purchasingPower),
      futureEquivalentExpense: roundMoney(futureExpense),
      nominalSavingsValue: roundMoney(nominalVal),
      realSavingsValue: roundMoney(realVal),
      cumulativeInflationPct: roundMoney(cumInfPct, 2),
    });
  }

  const last = yearlySchedule[yearlySchedule.length - 1];
  const lossPct =
    input.amountToday > 0
      ? roundMoney(d(1).minus(d(last.purchasingPowerOfCash).div(base)).times(100), 2)
      : 0;

  return {
    realReturnPct,
    approximateRealReturnPct,
    purchasingPowerAtEnd: last.purchasingPowerOfCash,
    purchasingPowerLossPct: lossPct,
    futureExpenseAtEnd: last.futureEquivalentExpense,
    nominalInvestmentEnd: last.nominalSavingsValue,
    realInvestmentEnd: last.realSavingsValue,
    yearlySchedule,
    formulaLabel: 'Real Return = (1 + r_nominal) / (1 + inflation) - 1',
  };
}
