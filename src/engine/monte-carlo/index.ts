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
