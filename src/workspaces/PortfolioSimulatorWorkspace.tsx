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

