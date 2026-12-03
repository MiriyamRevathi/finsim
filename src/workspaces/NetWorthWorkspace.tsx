import React, { useMemo, useState } from 'react';
import { Camera, Plus, Trash2 } from 'lucide-react';
import { DonutAllocationChart, LineAreaChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  CHART_PALETTE,
  EmptyState,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
  PrimaryButton,
  SELECT_CLS,
  SecondaryButton,
} from '../components/ui/Primitives';
import { formatCurrency, formatDate } from '../engine/core/decimal';
import { computeNetWorth, computeNetWorthDelta } from '../engine/net-worth';
import { useFinSimStore } from '../store/useFinSimStore';
import type { AssetCategory, LiabilityCategory, ValuationSource } from '../types/finance';

const SOURCE_LABELS: Record<ValuationSource, string> = {
  'user-estimate': 'User-entered estimate',
  'statement-balance': 'Manual statement entry',
  'sample-data': 'Sample dataset value',
};

export function NetWorthWorkspace() {
  const assets = useFinSimStore((s) => s.assets);
  const liabilities = useFinSimStore((s) => s.liabilities);
  const netWorthHistory = useFinSimStore((s) => s.netWorthHistory);
  const prefs = useFinSimStore((s) => s.preferences);
  const addAsset = useFinSimStore((s) => s.addAsset);
  const updateAsset = useFinSimStore((s) => s.updateAsset);
  const deleteAsset = useFinSimStore((s) => s.deleteAsset);
  const addLiability = useFinSimStore((s) => s.addLiability);
  const updateLiability = useFinSimStore((s) => s.updateLiability);
  const deleteLiability = useFinSimStore((s) => s.deleteLiability);
  const recordNetWorthSnapshot = useFinSimStore((s) => s.recordNetWorthSnapshot);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const summary = useMemo(() => computeNetWorth(assets, liabilities), [assets, liabilities]);
  const sortedHistory = useMemo(
    () => [...netWorthHistory].sort((a, b) => a.date.localeCompare(b.date)),
    [netWorthHistory]
  );
  const delta = useMemo(() => computeNetWorthDelta(sortedHistory), [sortedHistory]);

  // Add asset state
  const [aName, setAName] = useState('');
  const [aCategory, setACategory] = useState<AssetCategory>('investments');
  const [aValue, setAValue] = useState('');
  const [aSource, setASource] = useState<ValuationSource>('user-estimate');

  // Add liability state
  const [lName, setLName] = useState('');
  const [lCategory, setLCategory] = useState<LiabilityCategory>('loan');
  const [lBalance, setLBalance] = useState('');
  const [lRate, setLRate] = useState('5.5');

  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(aValue);
    if (!aName.trim() || !Number.isFinite(val) || val < 0) return;
    addAsset({
      name: aName.trim(),
      category: aCategory,
      value: val,
      valuationSource: aSource,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setAName('');
    setAValue('');
  };

  const handleAddLiability = (e: React.FormEvent) => {
    e.preventDefault();
    const bal = Number(lBalance);
    if (!lName.trim() || !Number.isFinite(bal) || bal < 0) return;
    addLiability({
      name: lName.trim(),
      category: lCategory,
      balance: bal,
      interestRatePct: Math.max(0, Number(lRate) || 0),
      valuationSource: 'user-estimate',
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setLName('');
    setLBalance('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Estimated Net Worth"
          value={fmt(summary.netWorth)}
          subtext={
            delta.changePct !== null
              ? `${delta.changeAmount >= 0 ? '+' : ''}${fmt(delta.changeAmount)} (${delta.changePct >= 0 ? '+' : ''}${delta.changePct}%) over recorded snapshots`
              : 'Record snapshots to track trend'
          }
          tone="accent"
        />
        <MetricTile
          label="Total Assets"
          value={fmt(summary.totalAssets)}
          subtext={`Liquid cash & savings: ${fmt(summary.liquidAssets, true)}`}
          tone="positive"
        />
        <MetricTile
          label="Total Liabilities"
          value={fmt(summary.totalLiabilities)}
          subtext={`Debt-to-Asset ratio: ${summary.debtToAssetRatioPct.toFixed(1)}%`}
          tone={summary.debtToAssetRatioPct > 50 ? 'negative' : 'neutral'}
        />
        <MetricTile
          label="User-Estimated Assets"
          value={fmt(summary.valuationBreakdown.userEstimatedTotal)}
          subtext={`Manual statements: ${fmt(summary.valuationBreakdown.statementTotal, true)} · Sample: ${fmt(summary.valuationBreakdown.sampleTotal, true)}`}
        />
      </div>

      {/* Trend & Allocation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Panel
          className="xl:col-span-7"
          title="Net Worth Trend"
          subtitle="Historical balance sheet snapshots stored locally"
          action={
            <SecondaryButton onClick={() => recordNetWorthSnapshot()}>
              <Camera className="w-3.5 h-3.5" /> Record Today’s Snapshot
            </SecondaryButton>
          }
        >
          {sortedHistory.length >= 2 ? (
            <LineAreaChart
              labels={sortedHistory.map((h) => h.date.slice(0, 7))}
              series={[
                {
                  id: 'nw',
                  label: 'Net Worth',
                  color: '#7C3AED',
                  values: sortedHistory.map((h) => h.netWorth),
                  fillArea: true,
                },
                {
                  id: 'assets',
                  label: 'Total Assets',
                  color: '#10B981',
                  values: sortedHistory.map((h) => h.totalAssets),
                  dashed: true,
                },
                {
                  id: 'liab',
                  label: 'Total Liabilities',
                  color: '#F43F5E',
                  values: sortedHistory.map((h) => h.totalLiabilities),
                  dashed: true,
                },
              ]}
              formatY={(v) => fmt(v, true)}
              formatTooltip={(v) => fmt(v)}
            />
          ) : (
            <EmptyState
              title="Need at least two snapshots for a trend line"
              description="Click 'Record Today’s Snapshot' after updating assets or liabilities to build your net worth history."
              actionLabel="Record Snapshot Now"
              onAction={() => recordNetWorthSnapshot()}
            />
          )}
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="Asset Allocation Breakdown"
          subtitle="Distribution across cash, savings, investments, property, and other assets"
        >
          <DonutAllocationChart
            slices={summary.assetAllocation.map((s, i) => ({
              label: s.label,
              value: s.amount,
              color: CHART_PALETTE[i % CHART_PALETTE.length],
            }))}
            centerLabel="Total Assets"
            centerValue={fmt(summary.totalAssets, true)}
            formatValue={(v) => fmt(v, true)}
          />
        </Panel>
      </div>

      {/* Assets & Liabilities Ledgers */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel title="Assets" subtitle="Edit balances inline; valuation source distinguishes estimates from manual statements">
          <div className="divide-y divide-[#EAE4F3] mb-5">
            {assets.map((a) => (
              <div key={a.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-[#29243A] truncate">{a.name}</p>
                  <p className="text-[#81798F] capitalize">
                    {a.category} · {SOURCE_LABELS[a.valuationSource]} · Updated {formatDate(a.updatedAt, prefs.dateFormat)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    min="0"
                    step="100"
                    aria-label={`Value for ${a.name}`}
                    className="w-28 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs"
                    value={a.value}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= 0) {
                        updateAsset(a.id, {
                          value: v,
                          valuationSource: a.valuationSource === 'sample-data' ? 'user-estimate' : a.valuationSource,
                          updatedAt: new Date().toISOString().slice(0, 10),
                        });
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => deleteAsset(a.id)}
                    aria-label={`Delete ${a.name}`}
                    className="p-1 text-[#81798F] hover:text-[#9E3B4F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {assets.length === 0 && (
              <p className="text-xs text-[#81798F] py-3">No assets entered yet.</p>
            )}
          </div>

          <form onSubmit={handleAddAsset} className="space-y-3 pt-4 border-t border-[#EAE4F3]">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Asset Name">
                <input
                  type="text"
                  className={INPUT_CLS}
                  placeholder="e.g., Brokerage Account"
                  value={aName}
                  onChange={(e) => setAName(e.target.value)}
                  required
                />
              </Field>
              <Field label="Category">
                <select
                  className={SELECT_CLS}
                  value={aCategory}
                  onChange={(e) => setACategory(e.target.value as AssetCategory)}
                >
                  <option value="cash">Cash</option>
                  <option value="savings">Savings</option>
                  <option value="investments">Investments</option>
                  <option value="property">Property (User Valuation)</option>
                  <option value="other">Other Asset</option>
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Value (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={`${INPUT_CLS} font-mono`}
                  value={aValue}
                  onChange={(e) => setAValue(e.target.value)}
                  required
                />
              </Field>
              <Field label="Valuation Source">
                <select
                  className={SELECT_CLS}
                  value={aSource}
                  onChange={(e) => setASource(e.target.value as ValuationSource)}
                >
                  <option value="user-estimate">User-entered estimate</option>
                  <option value="statement-balance">Manual statement entry</option>
                </select>
              </Field>
            </div>
            <PrimaryButton type="submit">
              <Plus className="w-3.5 h-3.5" /> Add Asset
            </PrimaryButton>
          </form>
        </Panel>

        <Panel title="Liabilities" subtitle="Track loans, mortgages, credit balances, and other obligations">
          <div className="divide-y divide-[#EAE4F3] mb-5">
            {liabilities.map((l) => (
              <div key={l.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-[#29243A] truncate">{l.name}</p>
                  <p className="text-[#81798F] capitalize">
                    {l.category} · {l.interestRatePct}% APR · {SOURCE_LABELS[l.valuationSource]}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    min="0"
                    step="100"
                    aria-label={`Balance for ${l.name}`}
                    className="w-28 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs"
                    value={l.balance}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= 0) {
                        updateLiability(l.id, {
                          balance: v,
                          updatedAt: new Date().toISOString().slice(0, 10),
                        });
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => deleteLiability(l.id)}
                    aria-label={`Delete ${l.name}`}
                    className="p-1 text-[#81798F] hover:text-[#9E3B4F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {liabilities.length === 0 && (
              <p className="text-xs text-[#81798F] py-3">No liabilities recorded.</p>
            )}
          </div>

          <form onSubmit={handleAddLiability} className="space-y-3 pt-4 border-t border-[#EAE4F3]">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Liability Name">
                <input
                  type="text"
                  className={INPUT_CLS}
                  placeholder="e.g., Home Mortgage"
                  value={lName}
                  onChange={(e) => setLName(e.target.value)}
                  required
                />
              </Field>
              <Field label="Category">
                <select
                  className={SELECT_CLS}
                  value={lCategory}
                  onChange={(e) => setLCategory(e.target.value as LiabilityCategory)}
                >
                  <option value="loan">Loan</option>
                  <option value="credit">Credit Balance</option>
                  <option value="mortgage">Mortgage</option>
                  <option value="other">Other Liability</option>
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Balance (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={`${INPUT_CLS} font-mono`}
                  value={lBalance}
                  onChange={(e) => setLBalance(e.target.value)}
                  required
                />
              </Field>
              <Field label="Interest Rate (% APR)">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  className={`${INPUT_CLS} font-mono`}
                  value={lRate}
                  onChange={(e) => setLRate(e.target.value)}
                />
              </Field>
            </div>
            <PrimaryButton type="submit">
              <Plus className="w-3.5 h-3.5" /> Add Liability
            </PrimaryButton>
          </form>
        </Panel>
      </div>

      <AssumptionNote title="Valuation Disclaimer">
        All asset and property values shown here are user-entered estimates or manual statement entries rather than verified live market valuations.
      </AssumptionNote>
    </div>
  );
}
