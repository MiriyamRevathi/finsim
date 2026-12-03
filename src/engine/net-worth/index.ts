import type {
  AssetCategory,
  AssetItem,
  LiabilityCategory,
  LiabilityItem,
  NetWorthSnapshot,
} from '../../types/finance';
import { d, roundMoney } from '../core/decimal';

export interface AllocationSlice {
  category: string;
  label: string;
  amount: number;
  sharePct: number;
}

export interface NetWorthSummary {
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  debtToAssetRatioPct: number;
  liquidAssets: number;
  assetAllocation: AllocationSlice[];
  liabilityAllocation: AllocationSlice[];
  valuationBreakdown: {
    userEstimatedTotal: number;
    statementTotal: number;
    sampleTotal: number;
  };
}

const ASSET_LABELS: Record<AssetCategory, string> = {
  cash: 'Cash',
  savings: 'Savings',
  investments: 'Investments',
  property: 'Property (User Valuation)',
  other: 'Other Assets',
};

const LIABILITY_LABELS: Record<LiabilityCategory, string> = {
  loan: 'Loans',
  credit: 'Credit Balances',
  mortgage: 'Mortgage',
  other: 'Other Liabilities',
};

export function computeNetWorth(
  assets: AssetItem[],
  liabilities: LiabilityItem[]
): NetWorthSummary {
  let totalAssets = d(0);
  let liquidAssets = d(0);
  let userEstimatedTotal = d(0);
  let statementTotal = d(0);
  let sampleTotal = d(0);

  const assetByCat = new Map<AssetCategory, ReturnType<typeof d>>();

  for (const asset of assets) {
    const val = d(Math.max(0, asset.value));
    totalAssets = totalAssets.plus(val);
    if (asset.category === 'cash' || asset.category === 'savings') {
      liquidAssets = liquidAssets.plus(val);
    }
    assetByCat.set(asset.category, (assetByCat.get(asset.category) ?? d(0)).plus(val));

    if (asset.valuationSource === 'user-estimate') userEstimatedTotal = userEstimatedTotal.plus(val);
    else if (asset.valuationSource === 'statement-balance') statementTotal = statementTotal.plus(val);
    else sampleTotal = sampleTotal.plus(val);
  }

  let totalLiabilities = d(0);
  const liabByCat = new Map<LiabilityCategory, ReturnType<typeof d>>();

  for (const liab of liabilities) {
    const bal = d(Math.max(0, liab.balance));
    totalLiabilities = totalLiabilities.plus(bal);
    liabByCat.set(liab.category, (liabByCat.get(liab.category) ?? d(0)).plus(bal));
  }

  const netWorth = totalAssets.minus(totalLiabilities);
  const debtToAssetRatioPct = totalAssets.gt(0)
    ? roundMoney(totalLiabilities.div(totalAssets).times(100), 2)
    : 0;

  const assetAllocation: AllocationSlice[] = Array.from(assetByCat.entries())
    .map(([category, amt]) => ({
      category,
      label: ASSET_LABELS[category],
      amount: roundMoney(amt),
      sharePct: totalAssets.gt(0) ? roundMoney(amt.div(totalAssets).times(100), 2) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const liabilityAllocation: AllocationSlice[] = Array.from(liabByCat.entries())
    .map(([category, amt]) => ({
      category,
      label: LIABILITY_LABELS[category],
      amount: roundMoney(amt),
      sharePct: totalLiabilities.gt(0) ? roundMoney(amt.div(totalLiabilities).times(100), 2) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totalAssets: roundMoney(totalAssets),
    totalLiabilities: roundMoney(totalLiabilities),
    netWorth: roundMoney(netWorth),
    debtToAssetRatioPct,
    liquidAssets: roundMoney(liquidAssets),
    assetAllocation,
    liabilityAllocation,
    valuationBreakdown: {
      userEstimatedTotal: roundMoney(userEstimatedTotal),
      statementTotal: roundMoney(statementTotal),
      sampleTotal: roundMoney(sampleTotal),
    },
  };
}

export function computeNetWorthDelta(history: NetWorthSnapshot[]): {
  changeAmount: number;
  changePct: number | null;
} {
  if (history.length < 2) return { changeAmount: 0, changePct: null };
  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  const first = d(sorted[0].netWorth);
  const last = d(sorted[sorted.length - 1].netWorth);
  const diff = last.minus(first);
  const pct = !first.isZero() ? roundMoney(diff.div(first.abs()).times(100), 2) : null;
  return {
    changeAmount: roundMoney(diff),
    changePct: pct,
  };
}
