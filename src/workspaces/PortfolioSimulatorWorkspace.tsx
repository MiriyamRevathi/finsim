import React, { useMemo, useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { DonutAllocationChart, LineAreaChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  CHART_PALETTE,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
  PrimaryButton,
  SecondaryButton,
} from '../components/ui/Primitives';
import { formatCurrency, formatPercent, generateId } from '../engine/core/decimal';
import {
  analyzePortfolio,
  getCorrelationKey,
  getPairCorrelation,
  normalizeAssetWeights,
} from '../engine/portfolio';
import { useFinSimStore } from '../store/useFinSimStore';
import type { PortfolioAsset, SavedPortfolio } from '../types/finance';

export function PortfolioSimulatorWorkspace() {
  const portfolios = useFinSimStore((s) => s.portfolios);
  const upsertPortfolio = useFinSimStore((s) => s.upsertPortfolio);
  const deletePortfolio = useFinSimStore((s) => s.deletePortfolio);
  const prefs = useFinSimStore((s) => s.preferences);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const [selectedId, setSelectedId] = useState<string>(portfolios[0]?.id ?? '');
  const activePortfolio: SavedPortfolio | undefined =
    portfolios.find((p) => p.id === selectedId) ?? portfolios[0];

  const [newSymbol, setNewSymbol] = useState('');
  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState('Equities');
  const [newWeight, setNewWeight] = useState('10');
  const [newReturn, setNewReturn] = useState('7.0');
  const [newVol, setNewVol] = useState('15.0');

  const analysis = useMemo(
    () => (activePortfolio ? analyzePortfolio(activePortfolio) : null),
    [activePortfolio]
  );

  const comparisonList = useMemo(
    () => portfolios.map((p) => ({ portfolio: p, result: analyzePortfolio(p) })),
    [portfolios]
  );

  if (!activePortfolio || !analysis) {
    return null;
  }

  const updateActive = (patch: Partial<SavedPortfolio>) => {
    upsertPortfolio({ ...activePortfolio, ...patch });
  };

  const updateAsset = (assetId: string, patch: Partial<PortfolioAsset>) => {
    updateActive({
      assets: activePortfolio.assets.map((a) => (a.id === assetId ? { ...a, ...patch } : a)),
    });
  };

  const removeAsset = (assetId: string) => {
    updateActive({
      assets: activePortfolio.assets.filter((a) => a.id !== assetId),
    });
  };

  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSymbol.trim() || !newName.trim()) return;
    const item: PortfolioAsset = {
      id: generateId('pa'),
      symbol: newSymbol.trim().toUpperCase(),
      name: newName.trim(),
      assetClass: newClass,
      weightPct: Math.max(0, Number(newWeight) || 0),
      expectedReturnPct: Number(newReturn) || 0,
      volatilityPct: Math.max(0, Number(newVol) || 0),
    };
    updateActive({ assets: [...activePortfolio.assets, item] });
    setNewSymbol('');
    setNewName('');
  };

  const handleRebalanceNormalize = () => {
    updateActive({ assets: normalizeAssetWeights(activePortfolio.assets) });
  };

  const handleSetCorrelation = (idA: string, idB: string, val: number) => {
    const key = getCorrelationKey(idA, idB);
    const clamped = Math.max(-1, Math.min(1, val));
    updateActive({
      correlations: { ...activePortfolio.correlations, [key]: clamped },
    });
  };

  const handleDuplicatePortfolio = () => {
    const clone: SavedPortfolio = {
      ...activePortfolio,
      id: generateId('pf'),
      name: `${activePortfolio.name} (Copy)`,
      assets: activePortfolio.assets.map((a) => ({ ...a })),
      correlations: { ...activePortfolio.correlations },
    };
    upsertPortfolio(clone);
    setSelectedId(clone.id);
  };

  return (
    <div className="space-y-6">
      {/* Portfolio Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {portfolios.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                p.id === activePortfolio.id
                  ? 'bg-[#6D4CC3] text-white border-[#6D4CC3]'
                  : 'bg-white text-[#29243A] border-[#EAE4F3] hover:bg-[#F5F0FF]'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <SecondaryButton onClick={handleDuplicatePortfolio}>Duplicate Allocation</SecondaryButton>
          {portfolios.length > 1 && (
            <SecondaryButton
              onClick={() => {
                deletePortfolio(activePortfolio.id);
                const next = portfolios.find((p) => p.id !== activePortfolio.id);
                if (next) setSelectedId(next.id);
              }}
            >
              Delete Current
            </SecondaryButton>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Hypothetical Expected Return"
          value={formatPercent(analysis.expectedAnnualReturnPct)}
          subtext={`Weighted sum Σ(wᵢ · rᵢ) · Weight sum ${analysis.totalWeightPct.toFixed(1)}%`}
          tone="accent"
        />
        <MetricTile
          label="Estimated Annual Volatility (σ)"
          value={formatPercent(analysis.annualVolatilityPct)}
          subtext={`Weighted avg standalone σ: ${formatPercent(analysis.weightedAvgVolatilityPct)}`}
          tone={analysis.annualVolatilityPct > 18 ? 'warning' : 'neutral'}
        />
        <MetricTile
          label="Diversification Ratio"
          value={`${analysis.diversificationRatio.toFixed(2)}×`}
          subtext={`Effective N (1/HHI): ${analysis.effectiveAssetCount.toFixed(2)} assets`}
          tone="positive"
        />
        <MetricTile
          label={`Projected Value (${activePortfolio.horizonYears} yrs)`}
          value={fmt(analysis.projectedFinalRebalanced)}
          subtext={`Unrebalanced drift: ${fmt(analysis.projectedFinalDrifting)} · Ret/Vol ${analysis.returnToVolatilityRatio.toFixed(2)}`}
        />
      </div>

      {/* Allocation Chart & Projection */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Panel
          className="xl:col-span-5"
          title="Target Allocation"
          subtitle={
            analysis.isWeightNormalized
              ? 'Weights sum to 100.0%'
              : `Current weights sum to ${analysis.totalWeightPct.toFixed(1)}% — click Normalize to rebalance to 100%`
          }
          action={
            <SecondaryButton onClick={handleRebalanceNormalize}>
              <RefreshCw className="w-3.5 h-3.5" /> Normalize 100%
            </SecondaryButton>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Initial Capital (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={activePortfolio.initialCapital}
                  onChange={(e) =>
                    updateActive({ initialCapital: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </Field>
              <Field label="Horizon (Years)">
                <input
                  type="number"
                  min="1"
                  max="50"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={activePortfolio.horizonYears}
                  onChange={(e) =>
                    updateActive({
                      horizonYears: Math.max(1, Math.min(50, Number(e.target.value) || 1)),
                    })
                  }
                />
              </Field>
            </div>

            <DonutAllocationChart
              slices={activePortfolio.assets.map((a, i) => ({
                label: `${a.symbol} (${a.assetClass})`,
                value: Math.max(0, a.weightPct),
                color: CHART_PALETTE[i % CHART_PALETTE.length],
              }))}
              centerLabel="Weights Sum"
              centerValue={`${analysis.totalWeightPct.toFixed(1)}%`}
              formatValue={(v) => `${v.toFixed(1)}%`}
            />
          </div>
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Hypothetical Growth & ±1σ Analytical Dispersion"
          subtitle="Compares annually rebalanced trajectory against unrebalanced buy-and-hold drift"
        >
          <LineAreaChart
            labels={analysis.projection.map((p) => `Y${p.year}`)}
            series={[
              {
                id: 'opt',
                label: '+1σ Illustrative Upper Band',
                color: '#10B981',
                values: analysis.projection.map((p) => p.optimisticBand),
                dashed: true,
              },
              {
                id: 'rebal',
                label: 'Rebalanced Expected Path',
                color: '#7C3AED',
                values: analysis.projection.map((p) => p.rebalancedValue),
                fillArea: true,
              },
              {
                id: 'drift',
                label: 'Unrebalanced Drift Path',
                color: '#D946EF',
                values: analysis.projection.map((p) => p.driftingValue),
              },
              {
                id: 'cons',
                label: '−1σ Illustrative Lower Band',
                color: '#F43F5E',
                values: analysis.projection.map((p) => p.conservativeBand),
                dashed: true,
              },
            ]}
            formatY={(v) => fmt(v, true)}
            formatTooltip={(v) => fmt(v)}
          />
        </Panel>
      </div>

      {/* Asset Assumptions Editor */}
      <Panel
        title="Asset Weights & Hypothetical Capital Market Assumptions"
        subtitle="Edit asset weight, expected return, and annualized volatility directly"
      >
        <div className="overflow-x-auto mb-5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                <th className="py-2 pr-3">Symbol & Name</th>
                <th className="py-2 pr-3">Asset Class</th>
                <th className="py-2 pr-3 text-right">Weight (%)</th>
                <th className="py-2 pr-3 text-right">Assumed Return (%)</th>
                <th className="py-2 pr-3 text-right">Assumed Volatility (%)</th>
                <th className="py-2 pr-3 text-right">Drifted Weight ({activePortfolio.horizonYears}y)</th>
                <th className="py-2 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4F3] text-xs">
              {activePortfolio.assets.map((asset) => {
                const drift = analysis.endingWeightsIfDrifting.find((d) => d.symbol === asset.symbol);
                return (
                  <tr key={asset.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-2.5 pr-3">
                      <span className="font-mono font-semibold text-[#6D4CC3]">{asset.symbol}</span>
                      <span className="text-[#29243A] ml-2">{asset.name}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-[#81798F]">{asset.assetClass}</td>
                    <td className="py-2.5 pr-3 text-right">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        aria-label={`Weight for ${asset.symbol}`}
                        className="w-20 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs"
                        value={asset.weightPct}
                        onChange={(e) =>
                          updateAsset(asset.id, { weightPct: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <input
                        type="number"
                        min="-20"
                        max="35"
                        step="0.2"
                        aria-label={`Expected return for ${asset.symbol}`}
                        className="w-20 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs"
                        value={asset.expectedReturnPct}
                        onChange={(e) =>
                          updateAsset(asset.id, { expectedReturnPct: Number(e.target.value) || 0 })
                        }
                      />
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <input
                        type="number"
                        min="0"
                        max="80"
                        step="0.5"
                        aria-label={`Volatility for ${asset.symbol}`}
                        className="w-20 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs"
                        value={asset.volatilityPct}
                        onChange={(e) =>
                          updateAsset(asset.id, { volatilityPct: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#81798F]">
                      {drift ? `${drift.driftedWeightPct.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => removeAsset(asset.id)}
                        disabled={activePortfolio.assets.length <= 1}
                        aria-label={`Remove ${asset.symbol}`}
                        className="p-1 text-[#81798F] hover:text-[#9E3B4F] disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Add Asset Inline Form */}
        <form onSubmit={handleAddAsset} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 pt-4 border-t border-[#EAE4F3]">
          <input
            type="text"
            className={`${INPUT_CLS} text-xs font-mono uppercase`}
            placeholder="Symbol (e.g. GOLD)"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value)}
            required
          />
          <input
            type="text"
            className={`${INPUT_CLS} text-xs lg:col-span-2`}
            placeholder="Asset name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <input
            type="text"
            className={`${INPUT_CLS} text-xs`}
            placeholder="Asset class"
            value={newClass}
            onChange={(e) => setNewClass(e.target.value)}
          />
          <input
            type="number"
            step="1"
            className={`${INPUT_CLS} text-xs font-mono`}
            placeholder="Wt %"
            value={newWeight}
            onChange={(e) => setNewWeight(e.target.value)}
          />
          <div className="flex gap-1.5">
            <input
              type="number"
              step="0.2"
              className={`${INPUT_CLS} text-xs font-mono`}
              placeholder="Ret %"
              title="Expected Return %"
              value={newReturn}
              onChange={(e) => setNewReturn(e.target.value)}
            />
            <input
              type="number"
              step="0.5"
              className={`${INPUT_CLS} text-xs font-mono`}
              placeholder="Vol %"
              title="Annual Volatility %"
              value={newVol}
              onChange={(e) => setNewVol(e.target.value)}
            />
          </div>
          <PrimaryButton type="submit">
            <Plus className="w-3.5 h-3.5" /> Add
          </PrimaryButton>
        </form>
      </Panel>

      {/* Pairwise Correlation Matrix & Allocation Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel
          title="Pairwise Correlation Matrix (ρ)"
          subtitle="Edit correlations (−1.0 to +1.0) to inspect diversification impact on portfolio σ"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-[#EAE4F3] text-[#81798F]">
                  <th className="py-2 px-2 text-left">Asset</th>
                  {activePortfolio.assets.map((a) => (
                    <th key={a.id} className="py-2 px-2">
                      {a.symbol}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3]">
                {activePortfolio.assets.map((rowA, rIdx) => (
                  <tr key={rowA.id}>
                    <td className="py-2 px-2 text-left font-semibold text-[#29243A]">{rowA.symbol}</td>
                    {activePortfolio.assets.map((colB, cIdx) => {
                      const val = getPairCorrelation(activePortfolio.correlations, rowA.id, colB.id);
                      if (rIdx === cIdx) {
                        return (
                          <td key={colB.id} className="py-2 px-2 bg-[#F5F0FF] text-[#81798F]">
                            1.00
                          </td>
                        );
                      }
                      if (cIdx < rIdx) {
                        return (
                          <td key={colB.id} className="py-2 px-2 text-[#81798F]">
                            {val.toFixed(2)}
                          </td>
                        );
                      }
                      return (
                        <td key={colB.id} className="py-1.5 px-1">
                          <input
                            type="number"
                            min="-1"
                            max="1"
                            step="0.05"
                            aria-label={`Correlation between ${rowA.symbol} and ${colB.symbol}`}
                            className="w-16 text-center px-1 py-1 border border-[#EAE4F3] rounded-md text-xs font-mono bg-white"
                            value={val}
                            onChange={(e) =>
                              handleSetCorrelation(rowA.id, colB.id, Number(e.target.value) || 0)
                            }
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          title="Saved Portfolio Comparison"
          subtitle="Side-by-side return, risk, and diversification across all configured allocations"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                  <th className="py-2 pr-3">Portfolio</th>
                  <th className="py-2 pr-3 text-right">Exp. Return</th>
                  <th className="py-2 pr-3 text-right">Volatility</th>
                  <th className="py-2 pr-3 text-right">Div. Ratio</th>
                  <th className="py-2 text-right">Projected End</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3]">
                {comparisonList.map(({ portfolio, result }) => (
                  <tr
                    key={portfolio.id}
                    onClick={() => setSelectedId(portfolio.id)}
                    className={`cursor-pointer hover:bg-[#FAF8FF] ${
                      portfolio.id === activePortfolio.id ? 'bg-[#F5F0FF]/60' : ''
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-medium text-[#29243A]">{portfolio.name}</td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#6D4CC3]">
                      {formatPercent(result.expectedAnnualReturnPct)}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#29243A]">
                      {formatPercent(result.annualVolatilityPct)}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#2F6441]">
                      {result.diversificationRatio.toFixed(2)}×
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-medium text-[#29243A]">
                      {fmt(result.projectedFinalRebalanced, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <AssumptionNote>{analysis.assumptions}</AssumptionNote>
    </div>
  );
}
