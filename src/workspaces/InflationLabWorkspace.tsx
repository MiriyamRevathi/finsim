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

