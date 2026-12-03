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
    const wi = weights[i];
    expectedReturnDec = expectedReturnDec.plus(wi.times(d(assets[i].expectedReturnPct).div(100)));
    weightedVolDec = weightedVolDec.plus(wi.times(d(assets[i].volatilityPct).div(100)));
    hhiDec = hhiDec.plus(wi.pow(2));
  }

  let varianceDec = d(0);
  for (let i = 0; i < assets.length; i++) {
    const wi = weights[i];
    const si = d(assets[i].volatilityPct).div(100);
    for (let j = 0; j < assets.length; j++) {
      const wj = weights[j];
      const sj = d(assets[j].volatilityPct).div(100);
      const rho = d(getPairCorrelation(portfolio.correlations, assets[i].id, assets[j].id));
      varianceDec = varianceDec.plus(wi.times(wj).times(si).times(sj).times(rho));
    }
  }

  // Clamp tiny negative floating/non-PSD edge cases safely to 0
  const safeVariance = varianceDec.lt(0) ? d(0) : varianceDec;
  const volDec = safeVariance.sqrt();
  const divRatio = volDec.gt(0) ? weightedVolDec.div(volDec) : d(1);
  const effN = hhiDec.gt(0) ? d(1).div(hhiDec) : d(0);
  const retToVol = volDec.gt(0) ? expectedReturnDec.div(volDec) : d(0);

  // Deterministic multi-year projection comparing annual rebalancing vs buy-and-hold drift
  const capital = d(Math.max(0, portfolio.initialCapital));
  const horizon = Math.max(1, Math.min(60, Math.round(portfolio.horizonYears)));
  let rebalBal = capital;
  const assetBuckets = assets.map((a, idx) => ({
    asset: a,
    initialWeight: weights[idx],
    balance: capital.times(weights[idx]),
  }));

  const projection: PortfolioProjectionPoint[] = [
    {
      year: 0,
      rebalancedValue: roundMoney(capital),
      driftingValue: roundMoney(capital),
      conservativeBand: roundMoney(capital),
      optimisticBand: roundMoney(capital),
    },
  ];

  // Geometric mean drift approximation for ±1 std dev log-normal analytical cone
  const mu = expectedReturnDec.toNumber();
  const sigma = volDec.toNumber();

  for (let y = 1; y <= horizon; y++) {
    rebalBal = rebalBal.times(d(1).plus(expectedReturnDec));
    let driftTotal = d(0);
    for (const bucket of assetBuckets) {
      bucket.balance = bucket.balance.times(d(1).plus(d(bucket.asset.expectedReturnPct).div(100)));
      driftTotal = driftTotal.plus(bucket.balance);
    }

    const medianDrift = Math.log(Math.max(0.01, 1 + mu)) - 0.5 * sigma * sigma;
    const baseNum = capital.toNumber();
    const conservative = baseNum * Math.exp(medianDrift * y - sigma * Math.sqrt(y));
    const optimistic = baseNum * Math.exp(medianDrift * y + sigma * Math.sqrt(y));

    projection.push({
      year: y,
      rebalancedValue: roundMoney(rebalBal),
      driftingValue: roundMoney(driftTotal),
      conservativeBand: roundMoney(Math.max(0, conservative)),
      optimisticBand: roundMoney(Math.max(0, optimistic)),
    });
  }

  const finalDriftTotal = assetBuckets.reduce((acc, b) => acc.plus(b.balance), d(0));
  const endingWeightsIfDrifting = assetBuckets.map((b) => ({
    symbol: b.asset.symbol,
    name: b.asset.name,
    initialWeightPct: roundMoney(b.initialWeight.times(100), 2),
    driftedWeightPct: finalDriftTotal.gt(0) ? roundMoney(b.balance.div(finalDriftTotal).times(100), 2) : 0,
  }));

  const lastPt = projection[projection.length - 1];

  return {
    totalWeightPct,
    isWeightNormalized,
    expectedAnnualReturnPct: roundRate(expectedReturnDec.times(100), 3),
    annualVolatilityPct: roundRate(volDec.times(100), 3),
    weightedAvgVolatilityPct: roundRate(weightedVolDec.times(100), 3),
    diversificationRatio: roundRate(divRatio, 3),
    effectiveAssetCount: roundRate(effN, 2),
    returnToVolatilityRatio: roundRate(retToVol, 3),
    projectedFinalRebalanced: lastPt.rebalancedValue,
    projectedFinalDrifting: lastPt.driftingValue,
    endingWeightsIfDrifting,
    projection,
    assumptions:
      'All returns, volatilities, and pairwise correlations are user-entered hypothetical assumptions. Unspecified asset pairs default to 0.25 correlation. Bands illustrate ±1 standard deviation log-normal dispersion and do not predict future market performance.',
  };
}
