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
                type="number"
                min="0"
                step="50"
                className={`${INPUT_CLS} font-mono`}
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(Math.max(0, Number(e.target.value) || 0))}
              />
            </Field>
            <Field label="Contribution Timing">
              <SegmentedControl
                value={timing}
                onChange={setTiming}
                options={[
                  { value: 'end', label: 'End of Month' },
                  { value: 'beginning', label: 'Start of Month' },
                ]}
              />
            </Field>

            <div className="pt-3 border-t border-[#EAE4F3] space-y-2 text-xs">
              <p className="font-semibold text-[#29243A]">Mathematical Formulas</p>
              <div className="font-mono text-[11px] bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg p-3 space-y-1 text-[#564D68]">
                <p>Simple: FV = P(1 + r·t)</p>
                <p>Compound: FV = P(1 + r/n)^(n·t)</p>
                <p>EAR = (1 + r/n)^n − 1</p>
                <p>Annuity: C·[(1+i)^N − 1]/i</p>
              </div>
            </div>
          </div>
        </Panel>

        <Panel
          className="xl:col-span-8"
          title="Compounding Frequency Curve Comparison"
          subtitle="Direct mathematical divergence between simple interest and annual, monthly, and daily compounding"
        >
          <LineAreaChart
            labels={dailyRes.yearlySchedule.map((p) => `Y${p.year}`)}
            series={[
              {
                id: 'daily',
                label: 'Daily Compounding (n=365)',
                color: '#7C3AED',
                values: dailyRes.yearlySchedule.map((p) => p.balance),
                fillArea: true,
              },
              {
                id: 'annual',
                label: 'Annual Compounding (n=1)',
                color: '#D946EF',
                values: results[1].yearlySchedule.map((p) => p.balance),
              },
              {
                id: 'simple',
                label: 'Simple Interest',
                color: '#F59E0B',
                values: simpleRes.yearlySchedule.map((p) => p.balance),
              },
              {
                id: 'principal',
                label: 'Total Contributed',
                color: '#10B981',
                values: dailyRes.yearlySchedule.map((p) => p.totalContributions),
                dashed: true,
              },
            ]}
            formatY={(v) => fmt(v, true)}
            formatTooltip={(v) => fmt(v)}
          />
        </Panel>
      </div>

      {/* Exact Formula Comparison Table */}
      <Panel
        title="Side-by-Side Frequency Breakdown"
        subtitle="Calculated using Decimal.js arbitrary-precision arithmetic with half-up currency rounding"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                <th className="py-2.5 pr-4">Mode</th>
                <th className="py-2.5 pr-4">Formula</th>
                <th className="py-2.5 pr-4 text-right">Effective Annual Rate</th>
                <th className="py-2.5 pr-4 text-right">Principal + Contribs</th>
                <th className="py-2.5 pr-4 text-right">Total Interest</th>
                <th className="py-2.5 text-right">Future Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4F3] text-xs">
              {results.map((r) => (
                <tr key={r.mode} className="hover:bg-[#FAF8FF]">
                  <td className="py-2.5 pr-4 font-medium text-[#29243A]">{MODE_LABELS[r.mode]}</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px] text-[#81798F]">{r.formulaLabel}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#29243A]">
                    {formatPercent(r.effectiveAnnualRatePct, 3)}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#29243A]">
                    {fmt(r.totalPrincipalAndContributions)}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#2F6441]">
                    {fmt(r.totalInterest)}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#6D4CC3]">
                    {fmt(r.futureValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <AssumptionNote>
        {monthlyRes.assumptions} When compounding frequency differs from monthly contributions, FinSim converts the nominal rate into the exact equivalent monthly rate i_m = (1 + r/n)^(n/12) − 1.
      </AssumptionNote>
    </div>
  );
}
