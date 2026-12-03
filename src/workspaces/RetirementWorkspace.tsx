import React, { useMemo } from 'react';
import { LineAreaChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
} from '../components/ui/Primitives';
import { formatCurrency } from '../engine/core/decimal';
import { calculateRetirementPlan } from '../engine/retirement';
import { useFinSimStore } from '../store/useFinSimStore';
import type { RetirementConfig } from '../types/finance';

export function RetirementWorkspace() {
  const config = useFinSimStore((s) => s.retirementConfig);
  const updateConfig = useFinSimStore((s) => s.updateRetirementConfig);
  const prefs = useFinSimStore((s) => s.preferences);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const result = useMemo(() => calculateRetirementPlan(config), [config]);

  const setNum = (key: keyof RetirementConfig, raw: string, min: number, max: number) => {
    const val = Number(raw);
    if (!Number.isFinite(val)) return;
    const clamped = Math.max(min, Math.min(max, val));
    if (key === 'currentAge' && clamped >= config.targetRetirementAge) {
      updateConfig({ currentAge: clamped, targetRetirementAge: clamped + 1 });
      return;
    }
    if (key === 'targetRetirementAge' && clamped <= config.currentAge) {
      updateConfig({ targetRetirementAge: config.currentAge + 1 });
      return;
    }
    updateConfig({ [key]: clamped } as Partial<RetirementConfig>);
  };

  const hasSurplus = result.surplusOrShortfallNominal >= 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label={`Projected Corpus at Age ${config.targetRetirementAge}`}
          value={fmt(result.projectedCorpusNominal, true)}
          subtext={`In today’s purchasing power: ${fmt(result.projectedCorpusReal, true)}`}
          tone="accent"
        />
        <MetricTile
          label="Estimated Required Corpus"
          value={fmt(result.requiredCorpusNominal, true)}
          subtext={`Today’s dollars: ${fmt(result.requiredCorpusReal, true)} · Yr 1 expense ${fmt(result.firstYearRetirementExpenseNominal, true)}`}
        />
        <MetricTile
          label={hasSurplus ? 'Projected Surplus' : 'Projected Shortfall'}
          value={`${hasSurplus ? '+' : '−'}${fmt(Math.abs(result.surplusOrShortfallNominal), true)}`}
          subtext={`Funds last through age ${result.fundsLastUntilAge}`}
          tone={hasSurplus ? 'positive' : 'negative'}
        />
        <MetricTile
          label="Required Monthly Contribution"
          value={fmt(result.requiredMonthlyContribution)}
          subtext={`Current monthly contribution: ${fmt(config.monthlyContribution)}`}
          tone={config.monthlyContribution >= result.requiredMonthlyContribution ? 'positive' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Parameters */}
        <Panel
          className="xl:col-span-4"
          title="Retirement Assumptions"
          subtitle="Model both accumulation and inflation-indexed drawdown phases"
        >
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Current Age">
                <input
                  type="number"
                  min="18"
                  max="80"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.currentAge}
                  onChange={(e) => setNum('currentAge', e.target.value, 18, 80)}
                />
              </Field>
              <Field label="Target Retirement Age">
                <input
                  type="number"
                  min={config.currentAge + 1}
                  max="85"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.targetRetirementAge}
                  onChange={(e) => setNum('targetRetirementAge', e.target.value, config.currentAge + 1, 85)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label={`Current Savings (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="5000"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.currentSavings}
                  onChange={(e) => setNum('currentSavings', e.target.value, 0, 1e10)}
                />
              </Field>
              <Field label={`Monthly Contrib (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="100"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.monthlyContribution}
                  onChange={(e) => setNum('monthlyContribution', e.target.value, 0, 1e7)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Pre-Ret Return (%)">
                <input
                  type="number"
                  min="0"
                  max="20"
                  step="0.2"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.preRetirementReturnPct}
                  onChange={(e) => setNum('preRetirementReturnPct', e.target.value, 0, 20)}
                />
              </Field>
              <Field label="Post-Ret Return (%)">
                <input
                  type="number"
                  min="0"
                  max="15"
                  step="0.2"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.postRetirementReturnPct}
                  onChange={(e) => setNum('postRetirementReturnPct', e.target.value, 0, 15)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label={`Monthly Expense Today (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="100"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.monthlyExpensesToday}
                  onChange={(e) => setNum('monthlyExpensesToday', e.target.value, 0, 1e6)}
                />
              </Field>
              <Field label="Inflation Assumption (%)">
                <input
                  type="number"
                  min="0"
                  max="12"
                  step="0.1"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.inflationPct}
                  onChange={(e) => setNum('inflationPct', e.target.value, 0, 12)}
                />
              </Field>
            </div>

            <Field
              label="Retirement Duration (Years)"
              hint={`${config.retirementDurationYears} yrs (to age ${config.targetRetirementAge + config.retirementDurationYears})`}
            >
              <input
                type="range"
                min="10"
                max="45"
                className="w-full"
                value={config.retirementDurationYears}
                onChange={(e) => setNum('retirementDurationYears', e.target.value, 10, 45)}
              />
            </Field>
          </div>
        </Panel>

        {/* Lifecycle Chart */}
        <Panel
          className="xl:col-span-8"
          title="Accumulation & Retirement Drawdown Trajectory"
          subtitle={`Nominal balance vs. today’s purchasing power from age ${config.currentAge} to age ${config.targetRetirementAge + config.retirementDurationYears}`}
        >
          <LineAreaChart
            labels={result.timeline.map((pt) => `Age ${pt.age}`)}
            series={[
              {
                id: 'nom',
                label: 'Nominal Portfolio Balance',
                color: '#7C3AED',
                values: result.timeline.map((pt) => pt.nominalBalance),
                fillArea: true,
              },
              {
                id: 'real',
                label: 'Real Purchasing Power (Today’s $)',
                color: '#10B981',
                values: result.timeline.map((pt) => pt.realBalanceToday),
              },
            ]}
            formatY={(v) => fmt(v, true)}
            formatTooltip={(v) => fmt(v)}
          />
        </Panel>
      </div>

      {/* Alternative Retirement Scenarios */}
      <Panel
        title="Alternative Retirement Scenarios"
        subtitle="Sensitivity of retirement readiness to return assumptions and retirement timing"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                <th className="py-2.5 pr-4">Alternative Scenario</th>
                <th className="py-2.5 pr-4 text-right">Retire Age</th>
                <th className="py-2.5 pr-4 text-right">Pre-Ret Return</th>
                <th className="py-2.5 pr-4 text-right">Projected (Nominal)</th>
                <th className="py-2.5 pr-4 text-right">Projected (Real)</th>
                <th className="py-2.5 pr-4 text-right">Required Corpus</th>
                <th className="py-2.5 text-right">Surplus / Shortfall</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4F3]">
              {result.alternatives.map((alt) => (
                <tr key={alt.label} className="hover:bg-[#FAF8FF]">
                  <td className="py-2.5 pr-4 font-medium text-[#29243A]">{alt.label}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{alt.retirementAge}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{alt.returnPct.toFixed(1)}%</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#6D4CC3]">
                    {fmt(alt.projectedCorpusNominal, true)}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#29243A]">
                    {fmt(alt.projectedCorpusReal, true)}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#81798F]">
                    {fmt(alt.requiredCorpusNominal, true)}
                  </td>
                  <td
                    className={`py-2.5 text-right font-mono tabular-nums font-medium ${
                      alt.surplusOrShortfallNominal >= 0 ? 'text-[#2F6441]' : 'text-[#9E3B4F]'
                    }`}
                  >
                    {alt.surplusOrShortfallNominal >= 0 ? '+' : '−'}
                    {fmt(Math.abs(alt.surplusOrShortfallNominal), true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <AssumptionNote>{result.assumptions}</AssumptionNote>
    </div>
  );
}
