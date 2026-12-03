import type { MonteCarloConfig } from '../../types/finance';
import { assertRange, roundMoney } from '../core/decimal';

export interface MonteCarloYearPercentiles {
  year: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
}

export interface HistogramBin {
  binStart: number;
  binEnd: number;
  count: number;
  frequencyPct: number;
}

export interface MonteCarloResult {
  seed: number;
  simulations: number;
  horizonYears: number;
  elapsedMs: number;
  medianNominal: number;
  medianReal: number;
  meanNominal: number;
  p10Nominal: number;
  p25Nominal: number;
  p75Nominal: number;
  p90Nominal: number;
  worstOutcome: number;
  bestOutcome: number;
  probabilityOfTargetPct: number;
  probabilityOfShortfallPct: number;
  totalContributions: number;
  yearlyPercentiles: MonteCarloYearPercentiles[];
  yearlyPercentilesReal: MonteCarloYearPercentiles[];
  samplePaths: number[][]; // up to 18 representative paths for visualization
  histogram: HistogramBin[];
  assumptions: string;
}

/**
 * Mulberry32 deterministic 32-bit PRNG.
 * Documented, fast, and 100% reproducible given an integer seed.
 */
export function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Box-Muller transform producing standard normal variates N(0, 1)
 * from a deterministic uniform PRNG.
 */
export function createNormalGenerator(rng: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const val = spare;
      spare = null;
      return val;
    }
    let u = 0;
    let v = 0;
    while (u <= 1e-12) u = rng();
    while (v <= 1e-12) v = rng();
    const mag = Math.sqrt(-2.0 * Math.log(u));
    const angle = 2.0 * Math.PI * v;
    spare = mag * Math.sin(angle);
    return mag * Math.cos(angle);
  };
}

/**
 * Linear interpolation percentile on an already-sorted ascending array.
 */
export function computePercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const clamped = Math.max(0, Math.min(1, p));
  const idx = clamped * (sorted.length - 1);
  const low = Math.floor(idx);
  const high = Math.ceil(idx);
  if (low === high) return sorted[low];
  const weight = idx - low;
  return sorted[low] * (1 - weight) + sorted[high] * weight;
}

/**
 * Runs a seeded Monte Carlo portfolio wealth simulation using Geometric Brownian Motion (log-normal monthly steps).
 *
 * Step model (dt = 1/12 year):
 *   S_{t+dt} = max(0, S_t * exp((mu - 0.5 * sigma^2) * dt + sigma * sqrt(dt) * Z) + monthlyContribution - monthlyWithdrawal)
 * Where:
 *   mu = ln(1 + expectedReturn) (arithmetic-to-log drift adjustment so E[exp(r)] = 1 + expectedReturn)
 *   Z ~ N(0, 1) via Box-Muller on Mulberry32 PRNG.
 */
export function runMonteCarloSimulation(config: MonteCarloConfig): MonteCarloResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  assertRange('Simulations', config.simulations, 10, 20000);
  assertRange('Horizon (years)', config.horizonYears, 1, 60);
  assertRange('Initial value', config.initialValue, 0, 1e12);
  assertRange('Monthly contribution', config.monthlyContribution, 0, 1e9);
  assertRange('Expected return (%)', config.expectedReturnPct, -50, 100);
  assertRange('Volatility (%)', config.volatilityPct, 0, 150);
  assertRange('Inflation (%)', config.inflationPct, -5, 30);

  const sims = Math.round(config.simulations);
  const years = Math.round(config.horizonYears);
  const dt = 1 / 12;
  const sqrtDt = Math.sqrt(dt);

  const annualExpected = config.expectedReturnPct / 100;
  const sigma = config.volatilityPct / 100;
  const inflation = config.inflationPct / 100;
  // Choose log-drift so expected annual return matches user's arithmetic expectedReturnPct
  const mu = Math.log(Math.max(0.01, 1 + annualExpected));
  const driftStep = (mu - 0.5 * sigma * sigma) * dt;
  const volStep = sigma * sqrtDt;

  const rng = createMulberry32(Math.trunc(config.seed));
  const nextNormal = createNormalGenerator(rng);

  // Store values per year across all simulations: yearlyColumns[year][sim]
  const yearlyColumns: Float64Array[] = Array.from(
    { length: years + 1 },
    () => new Float64Array(sims)
  );

  const samplePathCount = Math.min(16, sims);
  const samplePaths: number[][] = [];
  let totalContributed = config.initialValue;
  const withdrawStart = config.annualWithdrawalStartYear;
  const monthlyWithdrawal = (config.annualWithdrawalAmount || 0) / 12;

  for (let y = 1; y <= years; y++) {
    const isWithdrawing = withdrawStart !== null && y >= withdrawStart;
    if (!isWithdrawing) {
      totalContributed += config.monthlyContribution * 12;
    }
  }

  for (let s = 0; s < sims; s++) {
    let value = config.initialValue;
    yearlyColumns[0][s] = value;
    const recordPath = s < samplePathCount;
    const path = recordPath ? [roundMoney(value)] : null;

    for (let y = 1; y <= years; y++) {
      const isWithdrawing = withdrawStart !== null && y >= withdrawStart;
      for (let m = 0; m < 12; m++) {
        const z = sigma > 0 ? nextNormal() : 0;
        const growthFactor = Math.exp(driftStep + volStep * z);
        value = value * growthFactor;
        if (isWithdrawing) {
          value = Math.max(0, value - monthlyWithdrawal);
        } else {
          value = Math.max(0, value + config.monthlyContribution);
        }
      }
      yearlyColumns[y][s] = value;
      if (path) path.push(roundMoney(value));
    }

    if (path) samplePaths.push(path);
  }

  const yearlyPercentiles: MonteCarloYearPercentiles[] = [];
  const yearlyPercentilesReal: MonteCarloYearPercentiles[] = [];

  for (let y = 0; y <= years; y++) {
    const arr = Array.from(yearlyColumns[y]).sort((a, b) => a - b);
    const inflator = Math.pow(1 + inflation, y);

    const p10 = computePercentile(arr, 0.1);
    const p25 = computePercentile(arr, 0.25);
    const p50 = computePercentile(arr, 0.5);
    const p75 = computePercentile(arr, 0.75);
    const p90 = computePercentile(arr, 0.9);

    yearlyPercentiles.push({
      year: y,
      p10: roundMoney(p10),
      p25: roundMoney(p25),
      p50: roundMoney(p50),
      p75: roundMoney(p75),
      p90: roundMoney(p90),
    });

    yearlyPercentilesReal.push({
      year: y,
      p10: roundMoney(p10 / inflator),
      p25: roundMoney(p25 / inflator),
      p50: roundMoney(p50 / inflator),
      p75: roundMoney(p75 / inflator),
      p90: roundMoney(p90 / inflator),
    });
  }

  const terminalSorted = Array.from(yearlyColumns[years]).sort((a, b) => a - b);
  const terminalSum = terminalSorted.reduce((acc, v) => acc + v, 0);
  const meanNominal = terminalSum / sims;
  const hitTargetCount = terminalSorted.filter((v) => v >= config.targetAmount).length;
  const shortfallCount = terminalSorted.filter((v) => v < totalContributed).length;

  // Build 18-bin histogram clipped at P98 to avoid extreme outlier distortion while counting tail in top bin
  const minBinVal = terminalSorted[0] ?? 0;
  const maxBinCap = Math.max(minBinVal + 1, computePercentile(terminalSorted, 0.98));
  const binCount = 18;
  const binWidth = (maxBinCap - minBinVal) / binCount;
  const counts = new Array<number>(binCount).fill(0);

  for (const val of terminalSorted) {
    const rawIdx = Math.floor((val - minBinVal) / binWidth);
    const idx = Math.max(0, Math.min(binCount - 1, rawIdx));
    counts[idx]++;
  }

  const histogram: HistogramBin[] = counts.map((count, i) => ({
    binStart: roundMoney(minBinVal + i * binWidth),
    binEnd: roundMoney(minBinVal + (i + 1) * binWidth),
    count,
    frequencyPct: roundMoney((count / sims) * 100, 2),
  }));

  const finalP = yearlyPercentiles[years];
  const finalReal = yearlyPercentilesReal[years];
  const elapsedMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));

  return {
    seed: Math.trunc(config.seed),
    simulations: sims,
    horizonYears: years,
    elapsedMs,
    medianNominal: finalP.p50,
    medianReal: finalReal.p50,
    meanNominal: roundMoney(meanNominal),
    p10Nominal: finalP.p10,
    p25Nominal: finalP.p25,
    p75Nominal: finalP.p75,
    p90Nominal: finalP.p90,
    worstOutcome: roundMoney(terminalSorted[0] ?? 0),
    bestOutcome: roundMoney(terminalSorted[terminalSorted.length - 1] ?? 0),
    probabilityOfTargetPct: roundMoney((hitTargetCount / sims) * 100, 2),
    probabilityOfShortfallPct: roundMoney((shortfallCount / sims) * 100, 2),
    totalContributions: roundMoney(totalContributed),
    yearlyPercentiles,
    yearlyPercentilesReal,
    samplePaths,
    histogram,
    assumptions: `Seeded Mulberry32 + Box-Muller log-normal GBM model (${sims} paths, seed ${Math.trunc(config.seed)}), monthly steps with ${config.expectedReturnPct}% expected return, ${config.volatilityPct}% annualized volatility, and ${config.inflationPct}% inflation. Statistical simulations are educational models and do not predict future market returns.`,
  };
}
