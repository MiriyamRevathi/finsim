import type { PortfolioAsset, SavedPortfolio } from '../../types/finance';
import { d, roundMoney, roundRate } from '../core/decimal';

export interface PortfolioProjectionPoint {
  year: number;
  rebalancedValue: number;
  driftingValue: number;
  conservativeBand: number;
  optimisticBand: number;
}

export interface PortfolioAnalysisResult {
  totalWeightPct: number;
  isWeightNormalized: boolean;
  expectedAnnualReturnPct: number;
  annualVolatilityPct: number;
  weightedAvgVolatilityPct: number;
  diversificationRatio: number;
  effectiveAssetCount: number; // 1 / sum(w_i^2)
  returnToVolatilityRatio: number;
  projectedFinalRebalanced: number;
  projectedFinalDrifting: number;
  endingWeightsIfDrifting: Array<{ symbol: string; name: string; initialWeightPct: number; driftedWeightPct: number }>;
  projection: PortfolioProjectionPoint[];
  assumptions: string;
}

export function getCorrelationKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}:${idB}` : `${idB}:${idA}`;
}

export function getPairCorrelation(
  correlations: Record<string, number>,
  idA: string,
  idB: string
): number {
  if (idA === idB) return 1;
  const key = getCorrelationKey(idA, idB);
  const val = correlations[key];
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.max(-1, Math.min(1, val));
  }
  return 0.25; // documented default moderate positive correlation if unspecified
}

export function normalizeAssetWeights(assets: PortfolioAsset[]): PortfolioAsset[] {
  const total = assets.reduce((acc, a) => acc.plus(Math.max(0, a.weightPct)), d(0));
  if (total.lte(0)) {
    const equal = assets.length > 0 ? roundMoney(d(100).div(assets.length), 2) : 0;
    return assets.map((a) => ({ ...a, weightPct: equal }));
  }
  return assets.map((a) => ({
    ...a,
    weightPct: roundMoney(d(Math.max(0, a.weightPct)).div(total).times(100), 2),
  }));
}

/**
 * Evaluates a user-defined hypothetical portfolio using mean-variance mathematics:
 * - Expected Return: E[R_p] = sum(w_i * r_i)
 * - Portfolio Variance: sigma_p^2 = sum_i sum_j w_i * w_j * rho_ij * sigma_i * sigma_j
 * - Diversification Ratio: (sum w_i * sigma_i) / sigma_p
 * - Effective N (inverse HHI): 1 / sum(w_i^2)
 */
export function analyzePortfolio(portfolio: SavedPortfolio): PortfolioAnalysisResult {
  const assets = portfolio.assets;
  const rawWeightSum = assets.reduce((acc, a) => acc.plus(Math.max(0, a.weightPct)), d(0));
  const totalWeightPct = roundMoney(rawWeightSum, 2);
  const isWeightNormalized = Math.abs(totalWeightPct - 100) <= 0.05;

  if (assets.length === 0 || rawWeightSum.lte(0)) {
    return {
      totalWeightPct: 0,
      isWeightNormalized: false,
      expectedAnnualReturnPct: 0,
      annualVolatilityPct: 0,
      weightedAvgVolatilityPct: 0,
      diversificationRatio: 1,
      effectiveAssetCount: 0,
      returnToVolatilityRatio: 0,
      projectedFinalRebalanced: portfolio.initialCapital,
      projectedFinalDrifting: portfolio.initialCapital,
      endingWeightsIfDrifting: [],
      projection: [{ year: 0, rebalancedValue: portfolio.initialCapital, driftingValue: portfolio.initialCapital, conservativeBand: portfolio.initialCapital, optimisticBand: portfolio.initialCapital }],
      assumptions: 'Add at least one asset with positive weight to calculate hypothetical portfolio metrics.',
    };
  }

  // Normalize weights internally for math so metrics remain mathematically valid even while editing
  const weights = assets.map((a) => d(Math.max(0, a.weightPct)).div(rawWeightSum));

  let expectedReturnDec = d(0);
  let weightedVolDec = d(0);
  let hhiDec = d(0);

  for (let i = 0; i < assets.length; i++) {
