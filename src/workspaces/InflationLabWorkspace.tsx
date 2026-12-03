import React, { useMemo, useState } from 'react';
import { LineAreaChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
} from '../components/ui/Primitives';
import { formatCurrency, formatPercent } from '../engine/core/decimal';
import { analyzeInflation, HISTORICAL_SAMPLE_PRESETS } from '../engine/inflation';
import { useFinSimStore } from '../store/useFinSimStore';

export function InflationLabWorkspace() {
  const prefs = useFinSimStore((s) => s.preferences);
  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const [amountToday, setAmountToday] = useState(50000);
  const [annualInflationPct, setAnnualInflationPct] = useState(prefs.defaultInflationPct);
  const [nominalReturnPct, setNominalReturnPct] = useState(prefs.defaultExpectedReturnPct);
  const [years, setYears] = useState(20);

  const result = useMemo(
    () =>
      analyzeInflation({
        amountToday: Math.max(0, amountToday),
        annualInflationPct: Math.max(-5, Math.min(30, annualInflationPct)),
        nominalReturnPct: Math.max(-20, Math.min(40, nominalReturnPct)),
        years: Math.max(1, Math.min(60, years)),
      }),
    [amountToday, annualInflationPct, nominalReturnPct, years]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Exact Real Annual Return"
          value={formatPercent(result.realReturnPct)}
          subtext={`Rough approximation (r − i): ${formatPercent(result.approximateRealReturnPct)}`}
          tone={result.realReturnPct >= 0 ? 'positive' : 'negative'}
        />
        <MetricTile
          label={`Cash Purchasing Power (${years}y)`}
          value={fmt(result.purchasingPowerAtEnd)}
          subtext={`Loss of ${result.purchasingPowerLossPct.toFixed(1)}% real value if uninvested`}
          tone="negative"
        />
        <MetricTile
          label={`Future Equivalent Expense (${years}y)`}
          value={fmt(result.futureExpenseAtEnd)}
          subtext={`Needed to buy what ${fmt(amountToday)} buys today`}
          tone="warning"
        />
        <MetricTile
          label={`Invested Real Value (${years}y)`}
          value={fmt(result.realInvestmentEnd)}
          subtext={`Nominal ending balance: ${fmt(result.nominalInvestmentEnd)}`}
          tone="accent"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Panel
          className="xl:col-span-4"
          title="Inflation & Return Parameters"
          subtitle="Apply exact Fisher formula: (1 + r_nom) / (1 + i) − 1"
        >
          <div className="space-y-4">
            <Field label={`Baseline Amount Today (${prefs.currencySymbol})`}>
              <input
                type="number"
                min="0"
                step="1000"
                className={`${INPUT_CLS} font-mono`}
                value={amountToday}
                onChange={(e) => setAmountToday(Math.max(0, Number(e.target.value) || 0))}
              />
            </Field>
            <Field label="Annual Inflation Rate (%)" hint={`${annualInflationPct.toFixed(1)}%`}>
              <input
                type="range"
                min="0"
                max="12"
                step="0.1"
                className="w-full"
                value={annualInflationPct}
                onChange={(e) => setAnnualInflationPct(Number(e.target.value))}
              />
            </Field>
            <Field label="Nominal Investment Return (%)" hint={`${nominalReturnPct.toFixed(1)}%`}>
              <input
                type="range"
                min="0"
                max="15"
                step="0.2"
                className="w-full"
                value={nominalReturnPct}
                onChange={(e) => setNominalReturnPct(Number(e.target.value))}
              />
            </Field>
            <Field label="Horizon (Years)" hint={`${years} yrs`}>
              <input
                type="range"
                min="1"
                max="50"
                className="w-full"
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
              />
            </Field>

            <div className="pt-3 border-t border-[#EAE4F3]">
              <p className="text-xs font-semibold text-[#29243A] mb-2">
                Educational Historical Sample Regimes
              </p>
              <div className="space-y-2">
                {HISTORICAL_SAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAnnualInflationPct(preset.avgAnnualRatePct)}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                      Math.abs(annualInflationPct - preset.avgAnnualRatePct) < 0.05
                        ? 'bg-[#F3E8FF] border-[#7C3AED] text-[#1E1338]'
                        : 'bg-[#FAF7FF] border-[#E7DCFA] hover:bg-[#F4EEFF] text-[#564873]'
                    }`}
                  >
                    <div className="flex justify-between font-medium text-[#1E1338]">
                      <span>{preset.label}</span>
                      <span className="font-mono text-[#7C3AED]">{preset.avgAnnualRatePct.toFixed(1)}%</span>
                    </div>
                    <p className="text-[11px] text-[#6B5B8A] mt-0.5">{preset.note}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Panel>

        <div className="xl:col-span-8 space-y-6">
          <Panel
            title="Nominal vs. Real Savings Growth & Cash Erosion"
            subtitle="Illustrates divergence between nominal balances, real invested wealth, and uninvested cash purchasing power"
          >
            <LineAreaChart
              labels={result.yearlySchedule.map((p) => `Y${p.year}`)}
              series={[
                {
                  id: 'nom',
                  label: 'Nominal Invested Value',
                  color: '#7C3AED',
                  values: result.yearlySchedule.map((p) => p.nominalSavingsValue),
                  fillArea: true,
                },
                {
                  id: 'real',
                  label: 'Real Invested Value (Today’s $)',
                  color: '#10B981',
                  values: result.yearlySchedule.map((p) => p.realSavingsValue),
                },
                {
                  id: 'cash',
                  label: 'Uninvested Cash Purchasing Power',
                  color: '#F43F5E',
                  values: result.yearlySchedule.map((p) => p.purchasingPowerOfCash),
                  dashed: true,
                },
              ]}
              formatY={(v) => fmt(v, true)}
              formatTooltip={(v) => fmt(v)}
            />
          </Panel>

          <Panel
            title="Future Expense Escalation Schedule"
            subtitle={`How an annual or one-time cost of ${fmt(amountToday)} scales under ${annualInflationPct.toFixed(1)}% annual inflation`}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                    <th className="py-2 pr-3">Year</th>
                    <th className="py-2 pr-3 text-right">Cumulative Inflation</th>
                    <th className="py-2 pr-3 text-right">Future Expense Equivalent</th>
                    <th className="py-2 pr-3 text-right">Cash Real Value</th>
                    <th className="py-2 text-right">Invested Real Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4F3] font-mono tabular-nums">
                  {result.yearlySchedule
                    .filter((pt) => pt.year === 0 || pt.year % Math.max(1, Math.floor(years / 6)) === 0 || pt.year === years)
                    .map((pt) => (
                      <tr key={pt.year} className="hover:bg-[#FAF8FF]">
                        <td className="py-2 pr-3 font-sans font-medium text-[#29243A]">Year {pt.year}</td>
                        <td className="py-2 pr-3 text-right text-[#8A5A12]">
                          +{pt.cumulativeInflationPct.toFixed(1)}%
                        </td>
                        <td className="py-2 pr-3 text-right text-[#29243A]">
                          {fmt(pt.futureEquivalentExpense)}
                        </td>
                        <td className="py-2 pr-3 text-right text-[#9E3B4F]">
                          {fmt(pt.purchasingPowerOfCash)}
                        </td>
                        <td className="py-2 text-right font-medium text-[#2F6441]">
                          {fmt(pt.realSavingsValue)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>

      <AssumptionNote title="Historical Sample Notice">
        The historical inflation presets above are illustrative local educational benchmarks and are NOT live economic statistics or current CPI releases. Formula applied: {result.formulaLabel}.
      </AssumptionNote>
    </div>
  );
}
