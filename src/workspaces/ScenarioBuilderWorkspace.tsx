import React, { useMemo, useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { LineAreaChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  CHART_PALETTE,
  EmptyState,
  Field,
  INPUT_CLS,
  Panel,
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
} from '../components/ui/Primitives';
import { formatCurrency } from '../engine/core/decimal';
import { evaluateScenario } from '../engine/scenarios';
import { useFinSimStore } from '../store/useFinSimStore';

export function ScenarioBuilderWorkspace() {
  const scenarios = useFinSimStore((s) => s.scenarios);
  const addScenario = useFinSimStore((s) => s.addScenario);
  const updateScenario = useFinSimStore((s) => s.updateScenario);
  const deleteScenario = useFinSimStore((s) => s.deleteScenario);
  const prefs = useFinSimStore((s) => s.preferences);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const [chartBasis, setChartBasis] = useState<'nominal' | 'real'>('real');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIncome, setNewIncome] = useState('7000');
  const [newExpenses, setNewExpenses] = useState('3700');
  const [newContrib, setNewContrib] = useState('1800');
  const [newReturn, setNewReturn] = useState('7.0');
  const [newInflation, setNewInflation] = useState(String(prefs.defaultInflationPct));
  const [newHorizon, setNewHorizon] = useState('25');

  const evaluations = useMemo(
    () => scenarios.map((sc) => evaluateScenario(sc)),
    [scenarios]
  );

  const maxHorizon = Math.max(10, ...scenarios.map((s) => s.horizonYears));
  const labels = Array.from({ length: maxHorizon + 1 }, (_, i) => `Y${i}`);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addScenario({
      name: newName.trim(),
      description: newDesc.trim() || 'Custom hypothetical scenario',
      monthlyIncome: Math.max(0, Number(newIncome) || 0),
      monthlyExpenses: Math.max(0, Number(newExpenses) || 0),
      initialInvestments: scenarios[0]?.initialInvestments ?? 50000,
      monthlyContribution: Math.max(0, Number(newContrib) || 0),
      expectedReturnPct: Number(newReturn) || 7,
      inflationPct: Math.max(0, Number(newInflation) || 2.8),
      horizonYears: Math.max(5, Math.min(50, Number(newHorizon) || 25)),
      currentAge: scenarios[0]?.currentAge ?? 32,
      retirementAge: 62,
    });
    setNewName('');
    setNewDesc('');
  };

  const applyPresetTemplate = (preset: 'cut-expenses' | 'boost-contrib' | 'high-inflation') => {
    const base = scenarios[0] ?? {
      monthlyIncome: 6500,
      monthlyExpenses: 3900,
      initialInvestments: 50000,
      monthlyContribution: 1200,
      expectedReturnPct: 7.0,
      inflationPct: 2.8,
      horizonYears: 25,
      currentAge: 32,
      retirementAge: 62,
    };

    if (preset === 'cut-expenses') {
      const cut = Math.round(base.monthlyExpenses * 0.15);
      addScenario({
        ...base,
        name: `Reduce Expenses 15% (−${fmt(cut)}/mo)`,
        description: 'Redirects 15% expense reduction directly into monthly long-term contributions.',
        monthlyExpenses: base.monthlyExpenses - cut,
        monthlyContribution: base.monthlyContribution + cut,
      });
    } else if (preset === 'boost-contrib') {
      addScenario({
        ...base,
        name: `Boost Contributions (+${fmt(500)}/mo)`,
        description: 'Models an additional $500/month invested over the same horizon.',
        monthlyContribution: base.monthlyContribution + 500,
      });
    } else {
      addScenario({
        ...base,
        name: 'Persistent 4.5% Inflation Stress',
        description: 'Tests purchasing power erosion under elevated long-term inflation.',
        inflationPct: 4.5,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Comparison Chart */}
      <Panel
        title="Side-by-Side Scenario Wealth Curves"
        subtitle="Compare multiple hypothetical savings, return, and inflation trajectories simultaneously"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              value={chartBasis}
              onChange={setChartBasis}
              options={[
                { value: 'real', label: 'Real (Today’s $)' },
                { value: 'nominal', label: 'Nominal $' },
              ]}
            />
          </div>
        }
      >
        {evaluations.length > 0 ? (
          <LineAreaChart
            labels={labels}
            series={evaluations.map((ev, idx) => ({
              id: ev.scenario.id,
              label: ev.scenario.name,
              color: CHART_PALETTE[idx % CHART_PALETTE.length],
              values: labels.map((_, yr) => {
                const pt = ev.yearlyCurve[Math.min(yr, ev.yearlyCurve.length - 1)];
                return chartBasis === 'real' ? pt.realWealth : pt.nominalWealth;
              }),
              fillArea: idx === 0,
            }))}
            formatY={(v) => fmt(v, true)}
            formatTooltip={(v) => fmt(v)}
          />
        ) : (
          <EmptyState
            title="No financial scenarios saved yet"
            description="Create a baseline scenario below or add one of the quick comparison templates."
          />
        )}
      </Panel>

      {/* Quick Scenario Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#81798F] mr-1">Quick scenario templates:</span>
        <SecondaryButton onClick={() => applyPresetTemplate('cut-expenses')}>
          + Reduce Expenses 15%
        </SecondaryButton>
        <SecondaryButton onClick={() => applyPresetTemplate('boost-contrib')}>
          + Increase Contributions
        </SecondaryButton>
        <SecondaryButton onClick={() => applyPresetTemplate('high-inflation')}>
          + 4.5% Inflation Stress
        </SecondaryButton>
      </div>

      {/* Editable Scenario Comparison Matrix */}
      {evaluations.length > 0 && (
        <Panel
          title="Scenario Comparison Matrix"
          subtitle="Edit key levers inline to compare real wealth, savings rate, and retirement corpus"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                  <th className="py-2 pr-3">Scenario</th>
                  <th className="py-2 pr-3 text-right">Monthly Contrib</th>
                  <th className="py-2 pr-3 text-right">Return %</th>
                  <th className="py-2 pr-3 text-right">Inflation %</th>
                  <th className="py-2 pr-3 text-right">Savings Rate</th>
                  <th className="py-2 pr-3 text-right">Final Nominal</th>
                  <th className="py-2 pr-3 text-right">Final Real</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3]">
                {evaluations.map((ev) => (
                  <tr key={ev.scenario.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-[#29243A]">{ev.scenario.name}</p>
                      <p className="text-[11px] text-[#81798F]">{ev.scenario.description}</p>
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <input
                        type="number"
                        min="0"
                        step="100"
                        aria-label={`Monthly contribution for ${ev.scenario.name}`}
                        className="w-24 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs"
                        value={ev.scenario.monthlyContribution}
                        onChange={(e) =>
                          updateScenario(ev.scenario.id, {
                            monthlyContribution: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <input
                        type="number"
                        step="0.2"
                        aria-label={`Return for ${ev.scenario.name}`}
                        className="w-16 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs"
                        value={ev.scenario.expectedReturnPct}
                        onChange={(e) =>
                          updateScenario(ev.scenario.id, {
                            expectedReturnPct: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <input
                        type="number"
                        step="0.1"
                        aria-label={`Inflation for ${ev.scenario.name}`}
                        className="w-16 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs"
                        value={ev.scenario.inflationPct}
                        onChange={(e) =>
                          updateScenario(ev.scenario.id, {
                            inflationPct: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#29243A]">
                      {ev.savingsRatePct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-medium text-[#6D4CC3]">
                      {fmt(ev.finalNominalWealth, true)}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-medium text-[#2F6441]">
                      {fmt(ev.finalRealWealth, true)}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          addScenario({
                            ...ev.scenario,
                            name: `${ev.scenario.name} (Copy)`,
                          })
                        }
                        aria-label={`Duplicate ${ev.scenario.name}`}
                        className="p-1 text-[#81798F] hover:text-[#6D4CC3] cursor-pointer mr-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteScenario(ev.scenario.id)}
                        aria-label={`Delete ${ev.scenario.name}`}
                        className="p-1 text-[#81798F] hover:text-[#9E3B4F] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Add Custom Scenario */}
      <Panel title="Create Custom Scenario" subtitle="Save a new hypothetical plan for side-by-side comparison">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Scenario Name">
            <input
              type="text"
              className={INPUT_CLS}
              placeholder="e.g., Career Sabbatical Plan"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <input
              type="text"
              className={INPUT_CLS}
              placeholder="Short summary of assumption"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </Field>
          <Field label={`Monthly Income (${prefs.currencySymbol})`}>
            <input
              type="number"
              className={`${INPUT_CLS} font-mono`}
              value={newIncome}
              onChange={(e) => setNewIncome(e.target.value)}
            />
          </Field>
          <Field label={`Monthly Expenses (${prefs.currencySymbol})`}>
            <input
              type="number"
              className={`${INPUT_CLS} font-mono`}
              value={newExpenses}
              onChange={(e) => setNewExpenses(e.target.value)}
            />
          </Field>
          <Field label={`Monthly Contrib (${prefs.currencySymbol})`}>
            <input
              type="number"
              className={`${INPUT_CLS} font-mono`}
              value={newContrib}
              onChange={(e) => setNewContrib(e.target.value)}
            />
          </Field>
          <Field label="Assumed Return (%)">
            <input
              type="number"
              step="0.2"
              className={`${INPUT_CLS} font-mono`}
              value={newReturn}
              onChange={(e) => setNewReturn(e.target.value)}
            />
          </Field>
          <Field label="Inflation (%) / Horizon (Yrs)">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.1"
                aria-label="Inflation percentage"
                className={`${INPUT_CLS} font-mono`}
                value={newInflation}
                onChange={(e) => setNewInflation(e.target.value)}
              />
              <input
                type="number"
                min="5"
                max="50"
                aria-label="Horizon years"
                className={`${INPUT_CLS} font-mono`}
                value={newHorizon}
                onChange={(e) => setNewHorizon(e.target.value)}
              />
            </div>
          </Field>
          <div className="flex items-end">
            <PrimaryButton type="submit" className="w-full">
              <Plus className="w-3.5 h-3.5" /> Save Scenario
            </PrimaryButton>
          </div>
        </form>
      </Panel>

      <AssumptionNote>
        Scenario comparisons apply monthly compounding at each scenario’s hypothetical constant return and deflate nominal balances by (1 + inflation)^t to display real purchasing power.
      </AssumptionNote>
    </div>
  );
}
