import React, { useMemo, useState } from 'react';
import { LineAreaChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
  SegmentedControl,
} from '../components/ui/Primitives';
import {
  compareAllCompoundingModes,
  type CompoundingMode,
  type ContributionTiming,
} from '../engine/compound-interest';
import { formatCurrency, formatPercent } from '../engine/core/decimal';
import { useFinSimStore } from '../store/useFinSimStore';

const MODE_LABELS: Record<CompoundingMode, string> = {
  simple: 'Simple Interest',
  annually: 'Annual (n=1)',
  quarterly: 'Quarterly (n=4)',
  monthly: 'Monthly (n=12)',
  daily: 'Daily (n=365)',
};

export function CompoundInterestWorkspace() {
  const prefs = useFinSimStore((s) => s.preferences);
  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const [principal, setPrincipal] = useState(10000);
  const [annualRatePct, setAnnualRatePct] = useState(8.0);
  const [years, setYears] = useState(20);
  const [monthlyContribution, setMonthlyContribution] = useState(250);
  const [timing, setTiming] = useState<ContributionTiming>('end');

  const results = useMemo(
    () =>
      compareAllCompoundingModes(
        Math.max(0, principal),
        Math.max(0, Math.min(50, annualRatePct)),
        Math.max(1, Math.min(60, years)),
        Math.max(0, monthlyContribution),
        timing
      ),
    [principal, annualRatePct, years, monthlyContribution, timing]
  );

  const simpleRes = results[0];
  const monthlyRes = results[3];
  const dailyRes = results[4];
  const compoundBonus = dailyRes.futureValue - simpleRes.futureValue;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Simple Interest Ending"
          value={fmt(simpleRes.futureValue)}
          subtext={`Interest earned: ${fmt(simpleRes.totalInterest)}`}
        />
        <MetricTile
          label="Monthly Compounding Ending"
          value={fmt(monthlyRes.futureValue)}
          subtext={`EAR: ${formatPercent(monthlyRes.effectiveAnnualRatePct, 3)}`}
          tone="accent"
        />
        <MetricTile
          label="Daily Compounding Ending"
          value={fmt(dailyRes.futureValue)}
          subtext={`EAR: ${formatPercent(dailyRes.effectiveAnnualRatePct, 3)}`}
          tone="positive"
        />
        <MetricTile
          label="Compounding Advantage (Daily vs Simple)"
          value={`+${fmt(compoundBonus)}`}
          subtext={`On ${fmt(monthlyRes.totalPrincipalAndContributions)} total contributed`}
          tone="positive"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Panel
          className="xl:col-span-4"
          title="Experiment Controls"
          subtitle="Adjust principal, rate, horizon, and contribution timing"
        >
          <div className="space-y-4">
            <Field label={`Initial Principal (${prefs.currencySymbol})`}>
              <input
                type="number"
                min="0"
                step="500"
                className={`${INPUT_CLS} font-mono`}
                value={principal}
                onChange={(e) => setPrincipal(Math.max(0, Number(e.target.value) || 0))}
              />
            </Field>
            <Field label="Nominal Annual Interest Rate (%)" hint={`${annualRatePct.toFixed(2)}%`}>
              <input
                type="range"
                min="0"
                max="18"
                step="0.25"
                className="w-full"
                value={annualRatePct}
                onChange={(e) => setAnnualRatePct(Number(e.target.value))}
              />
            </Field>
            <Field label="Duration (Years)" hint={`${years} yrs`}>
              <input
                type="range"
                min="1"
                max="50"
                step="1"
                className="w-full"
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
              />
            </Field>
            <Field label={`Monthly Contribution (${prefs.currencySymbol})`}>
              <input
