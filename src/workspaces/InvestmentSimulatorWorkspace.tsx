import React, { useMemo } from 'react';
import { LineAreaChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
  SELECT_CLS,
} from '../components/ui/Primitives';
import { formatCurrency, formatPercent } from '../engine/core/decimal';
import { simulateInvestment } from '../engine/investments';
import { useFinSimStore } from '../store/useFinSimStore';
import type { InvestmentConfig } from '../types/finance';

export function InvestmentSimulatorWorkspace() {
  const config = useFinSimStore((s) => s.investmentConfig);
  const updateConfig = useFinSimStore((s) => s.updateInvestmentConfig);
  const prefs = useFinSimStore((s) => s.preferences);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const result = useMemo(() => simulateInvestment(config), [config]);

  const scenarioComparison = useMemo(() => {
    const conservative = simulateInvestment({
      ...config,
      expectedAnnualReturnPct: Math.max(0.5, config.expectedAnnualReturnPct - 2.0),
    });
    const optimistic = simulateInvestment({
      ...config,
      expectedAnnualReturnPct: config.expectedAnnualReturnPct + 2.0,
    });
    const higherFee = simulateInvestment({
      ...config,
      annualFeePct: Math.min(3.0, config.annualFeePct + 0.85),
    });
    return [
      { label: `Conservative (${Math.max(0.5, config.expectedAnnualReturnPct - 2).toFixed(1)}% return)`, res: conservative },
      { label: `Base Assumption (${config.expectedAnnualReturnPct.toFixed(1)}% return)`, res: result },
      { label: `Optimistic (${(config.expectedAnnualReturnPct + 2).toFixed(1)}% return)`, res: optimistic },
      { label: `Higher Fee Drag (${Math.min(3, config.annualFeePct + 0.85).toFixed(2)}% annual fee)`, res: higherFee },
    ];
  }, [config, result]);

  const setNum = (key: keyof InvestmentConfig, value: string, min = 0, max = 1e9) => {
    const num = Number(value);
    if (Number.isFinite(num)) {
      updateConfig({ [key]: Math.max(min, Math.min(max, num)) } as Partial<InvestmentConfig>);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Projected Nominal Value"
          value={fmt(result.futureValueNominal)}
          subtext={`Effective net annual return: ${formatPercent(result.effectiveAnnualReturnPct)}`}
          tone="accent"
        />
        <MetricTile
          label="Inflation-Adjusted Real Value"
          value={fmt(result.futureValueReal)}
          subtext={`Real annual return: ${formatPercent(result.realAnnualReturnPct)}`}
          tone="positive"
        />
        <MetricTile
          label="Total Contributions"
          value={fmt(result.totalContributions)}
          subtext={`Estimated nominal growth: ${fmt(result.estimatedEarningsNominal)}`}
        />
        <MetricTile
          label="Estimated Fee Drag"
          value={fmt(result.estimatedFeeDrag)}
          subtext={`Cumulative opportunity cost of ${config.annualFeePct}% annual fee`}
          tone={result.estimatedFeeDrag > 0 ? 'warning' : 'neutral'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Controls */}
        <Panel
          className="xl:col-span-4"
          title="Model Parameters"
          subtitle="Adjust inputs to explore hypothetical compounding, fees, and inflation"
        >
          <div className="space-y-4">
            <Field label={`Initial Investment (${prefs.currencySymbol})`}>
              <input
                type="number"
                min="0"
                step="1000"
                className={`${INPUT_CLS} font-mono`}
                value={config.initialInvestment}
                onChange={(e) => setNum('initialInvestment', e.target.value, 0, 1e11)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label={`Contribution (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="50"
                  className={`${INPUT_CLS} font-mono`}
                  value={config.contributionAmount}
                  onChange={(e) => setNum('contributionAmount', e.target.value, 0, 1e8)}
                />
              </Field>
              <Field label="Contribution Cadence">
                <select
                  className={SELECT_CLS}
                  value={config.contributionFrequency}
                  onChange={(e) =>
                    updateConfig({
                      contributionFrequency: e.target.value as InvestmentConfig['contributionFrequency'],
                    })
                  }
                >
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="annually">Annually</option>
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Duration (Years)" hint={`${config.durationYears} yrs`}>
                <input
                  type="range"
                  min="1"
                  max="50"
                  className="w-full"
                  value={config.durationYears}
                  onChange={(e) => setNum('durationYears', e.target.value, 1, 50)}
                />
              </Field>
              <Field label="Compounding">
                <select
                  className={SELECT_CLS}
                  value={config.compoundingFrequency}
                  onChange={(e) =>
                    updateConfig({
                      compoundingFrequency: e.target.value as InvestmentConfig['compoundingFrequency'],
                    })
                  }
                >
                  <option value="monthly">Monthly (12/yr)</option>
                  <option value="quarterly">Quarterly (4/yr)</option>
                  <option value="annually">Annually (1/yr)</option>
                  <option value="daily">Daily (365/yr)</option>
                </select>
              </Field>
            </div>

            <Field
              label="Hypothetical Gross Return (% / yr)"
              hint={`${config.expectedAnnualReturnPct.toFixed(1)}%`}
            >
              <input
                type="range"
                min="0"
                max="15"
                step="0.2"
                className="w-full"
                value={config.expectedAnnualReturnPct}
                onChange={(e) => setNum('expectedAnnualReturnPct', e.target.value, 0, 40)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Annual Fee / Expense (%)">
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.05"
                  className={`${INPUT_CLS} font-mono`}
                  value={config.annualFeePct}
                  onChange={(e) => setNum('annualFeePct', e.target.value, 0, 5)}
                />
              </Field>
              <Field label="Inflation Assumption (%)">
                <input
                  type="number"
                  min="0"
                  max="15"
                  step="0.1"
                  className={`${INPUT_CLS} font-mono`}
                  value={config.inflationPct}
                  onChange={(e) => setNum('inflationPct', e.target.value, 0, 20)}
                />
              </Field>
            </div>
          </div>
        </Panel>

        {/* Growth Chart */}
        <Panel
          className="xl:col-span-8"
          title="Nominal vs. Inflation-Adjusted Trajectory"
          subtitle="Hypothetical compounding path compared against cumulative cash contributed"
        >
          <LineAreaChart
            labels={result.yearlyBreakdown.map((pt) => `Y${pt.year}`)}
            series={[
              {
                id: 'nominal',
                label: 'Nominal Value',
                color: '#7C3AED',
                values: result.yearlyBreakdown.map((pt) => pt.nominalValue),
                fillArea: true,
              },
              {
                id: 'real',
                label: 'Real Purchasing Power',
                color: '#10B981',
                values: result.yearlyBreakdown.map((pt) => pt.realValue),
              },
              {
                id: 'contrib',
                label: 'Total Contributions',
                color: '#D946EF',
                values: result.yearlyBreakdown.map((pt) => pt.totalContributions),
                dashed: true,
              },
            ]}
            formatY={(v) => fmt(v, true)}
            formatTooltip={(v) => fmt(v)}
          />
        </Panel>
      </div>

      {/* Scenario Comparison Table */}
      <Panel
        title="Sensitivity & Scenario Comparison"
        subtitle="How return variations and annual fee drag alter ending wealth over the same horizon"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                <th className="py-2.5 pr-4">Scenario</th>
                <th className="py-2.5 pr-4 text-right">Net EAR</th>
                <th className="py-2.5 pr-4 text-right">Contributions</th>
                <th className="py-2.5 pr-4 text-right">Nominal Ending</th>
                <th className="py-2.5 pr-4 text-right">Real Ending</th>
                <th className="py-2.5 text-right">Fee Drag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4F3] text-xs">
              {scenarioComparison.map((row) => (
                <tr key={row.label} className="hover:bg-[#FAF8FF]">
                  <td className="py-2.5 pr-4 font-medium text-[#29243A]">{row.label}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#81798F]">
                    {formatPercent(row.res.effectiveAnnualReturnPct)}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#29243A]">
                    {fmt(row.res.totalContributions)}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums font-medium text-[#6D4CC3]">
                    {fmt(row.res.futureValueNominal)}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#2F6441]">
                    {fmt(row.res.futureValueReal)}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-[#8A5A12]">
                    {fmt(row.res.estimatedFeeDrag)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <AssumptionNote>{result.assumptions} Hypothetical projections do not guarantee future investment performance.</AssumptionNote>
    </div>
  );
}
