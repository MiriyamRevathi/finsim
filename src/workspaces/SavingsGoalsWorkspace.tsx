import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  EmptyState,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
  PrimaryButton,
  SELECT_CLS,
} from '../components/ui/Primitives';
import { formatCurrency, formatDate } from '../engine/core/decimal';
import { evaluateSavingsGoal } from '../engine/savings';
import { useFinSimStore } from '../store/useFinSimStore';
import type { SavingsGoalCategory } from '../types/finance';

const GOAL_CAT_LABEL: Record<SavingsGoalCategory, string> = {
  emergency: 'Emergency Fund',
  travel: 'Travel',
  education: 'Education',
  home: 'Home Purchase',
  custom: 'Custom Goal',
};

export function SavingsGoalsWorkspace() {
  const savingsGoals = useFinSimStore((s) => s.savingsGoals);
  const prefs = useFinSimStore((s) => s.preferences);
  const addSavingsGoal = useFinSimStore((s) => s.addSavingsGoal);
  const updateSavingsGoal = useFinSimStore((s) => s.updateSavingsGoal);
  const deleteSavingsGoal = useFinSimStore((s) => s.deleteSavingsGoal);

  const fmt = (v: number) => formatCurrency(v, prefs);

  const evaluations = useMemo(
    () => savingsGoals.map((g) => evaluateSavingsGoal(g)),
    [savingsGoals]
  );

  const totalTarget = savingsGoals.reduce((acc, g) => acc + g.targetAmount, 0);
  const totalSaved = savingsGoals.reduce((acc, g) => acc + g.currentAmount, 0);
  const totalMonthly = savingsGoals.reduce((acc, g) => acc + g.monthlyContribution, 0);
  const onTrackCount = evaluations.filter((e) => e.onTrackForDeadline).length;

  const [name, setName] = useState('');
  const [category, setCategory] = useState<SavingsGoalCategory>('emergency');
  const [targetAmount, setTargetAmount] = useState('15000');
  const [currentAmount, setCurrentAmount] = useState('2500');
  const [monthlyContribution, setMonthlyContribution] = useState('400');
  const [yieldPct, setYieldPct] = useState('4.0');
  const [deadline, setDeadline] = useState('2028-12-01');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const tgt = Number(targetAmount);
    const cur = Number(currentAmount);
    const mon = Number(monthlyContribution);
    if (!name.trim() || !Number.isFinite(tgt) || tgt <= 0) return;
    addSavingsGoal({
      name: name.trim(),
      category,
      targetAmount: tgt,
      currentAmount: Math.max(0, cur || 0),
      monthlyContribution: Math.max(0, mon || 0),
      expectedAnnualYieldPct: Math.max(0, Number(yieldPct) || 0),
      deadline,
    });
    setName('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Total Goal Funding"
          value={fmt(totalSaved)}
          subtext={`Of ${fmt(totalTarget)} combined target`}
          tone="accent"
        />
        <MetricTile
          label="Overall Progress"
          value={`${totalTarget > 0 ? ((totalSaved / totalTarget) * 100).toFixed(1) : '0.0'}%`}
          subtext={`${fmt(Math.max(0, totalTarget - totalSaved))} remaining`}
          tone="positive"
        />
        <MetricTile
          label="Monthly Goal Contributions"
          value={fmt(totalMonthly)}
          subtext="Combined across active goals"
        />
        <MetricTile
          label="Deadline Pace"
          value={`${onTrackCount} / ${savingsGoals.length}`}
          subtext="Goals projected to finish on or before target date"
          tone={onTrackCount === savingsGoals.length ? 'positive' : 'warning'}
        />
      </div>

      {/* Goal Cards */}
      {evaluations.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {evaluations.map((ev) => (
            <Panel
              key={ev.goal.id}
              title={ev.goal.name}
              subtitle={`${GOAL_CAT_LABEL[ev.goal.category]} · Target date ${formatDate(ev.goal.deadline, prefs.dateFormat)} · ${ev.goal.expectedAnnualYieldPct}% assumed yield`}
              action={
                <button
                  type="button"
                  onClick={() => deleteSavingsGoal(ev.goal.id)}
                  aria-label={`Delete ${ev.goal.name}`}
                  className="p-1.5 text-[#81798F] hover:text-[#9E3B4F] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              }
            >
              <div className="space-y-4">
                <div>
                  <div className="flex items-baseline justify-between text-xs mb-1.5">
                    <span className="font-mono tabular-nums font-semibold text-[#29243A]">
                      {fmt(ev.goal.currentAmount)}{' '}
                      <span className="font-normal text-[#81798F]">/ {fmt(ev.goal.targetAmount)}</span>
                    </span>
                    <span
                      className={`font-medium ${
                        ev.onTrackForDeadline ? 'text-[#2F6441]' : 'text-[#8A5A12]'
                      }`}
                    >
                      {ev.progressPct.toFixed(1)}% · {ev.onTrackForDeadline ? 'On track' : 'Behind pace'}
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#F4EEFF] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${ev.onTrackForDeadline ? 'bg-[#7C3AED]' : 'bg-[#F59E0B]'}`}
                      style={{ width: `${ev.progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Interactive Contribution & Saved Balance Adjustments */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Field label={`Current Saved (${prefs.currencySymbol})`}>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      className={`${INPUT_CLS} font-mono text-xs`}
                      value={ev.goal.currentAmount}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v >= 0) {
                          updateSavingsGoal(ev.goal.id, { currentAmount: v });
                        }
                      }}
                    />
                  </Field>
                  <Field label={`Monthly Contrib (${prefs.currencySymbol})`}>
                    <input
                      type="number"
                      min="0"
                      step="25"
                      className={`${INPUT_CLS} font-mono text-xs`}
                      value={ev.goal.monthlyContribution}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v >= 0) {
                          updateSavingsGoal(ev.goal.id, { monthlyContribution: v });
                        }
                      }}
                    />
                  </Field>
                </div>

                {/* Projection Breakdown */}
                <div className="pt-3 border-t border-[#EAE4F3] grid grid-cols-2 gap-y-2 text-xs">
                  <span className="text-[#81798F]">Projected completion</span>
                  <span className="text-right font-mono tabular-nums text-[#29243A]">
                    {ev.projectedCompletionDate
                      ? `${formatDate(ev.projectedCompletionDate, prefs.dateFormat)} (${ev.projectedMonthsToComplete} mo)`
                      : 'Add contribution to reach'}
                  </span>
                  <span className="text-[#81798F]">Required monthly for deadline</span>
                  <span className="text-right font-mono tabular-nums font-medium text-[#6D4CC3]">
                    {fmt(ev.requiredMonthlyForDeadline)}/mo
                  </span>
                  <span className="text-[#81798F]">
                    What-if (+{fmt(ev.whatIfBoostMonthly.extraAmount)}/mo)
                  </span>
                  <span className="text-right font-mono tabular-nums text-[#2F6441]">
                    {ev.whatIfBoostMonthly.monthsSaved > 0
                      ? `Finishes ${ev.whatIfBoostMonthly.monthsSaved} mo earlier`
                      : 'Already on shortest timeline'}
                  </span>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No savings goals created yet"
          description="Add emergency fund, travel, education, home purchase, or custom goals below."
        />
      )}

      {/* Create New Savings Goal */}
      <Panel title="Create Savings Goal" subtitle="Model completion dates with optional savings yield assumptions">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Goal Name">
            <input
              type="text"
              className={INPUT_CLS}
              placeholder="e.g., Emergency Reserve"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Field>
          <Field label="Category">
            <select
              className={SELECT_CLS}
              value={category}
              onChange={(e) => setCategory(e.target.value as SavingsGoalCategory)}
            >
              <option value="emergency">Emergency Fund</option>
              <option value="travel">Travel</option>
              <option value="education">Education</option>
              <option value="home">Home Purchase</option>
              <option value="custom">Custom</option>
            </select>
          </Field>
          <Field label={`Target Amount (${prefs.currencySymbol})`}>
            <input
              type="number"
              min="1"
              step="100"
              className={`${INPUT_CLS} font-mono`}
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              required
            />
          </Field>
          <Field label={`Current Saved (${prefs.currencySymbol})`}>
            <input
              type="number"
              min="0"
              step="100"
              className={`${INPUT_CLS} font-mono`}
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
            />
          </Field>
          <Field label={`Monthly Contribution (${prefs.currencySymbol})`}>
            <input
              type="number"
              min="0"
              step="25"
              className={`${INPUT_CLS} font-mono`}
              value={monthlyContribution}
              onChange={(e) => setMonthlyContribution(e.target.value)}
            />
          </Field>
          <Field label="Assumed Annual Yield (%)">
            <input
              type="number"
              min="0"
              max="20"
              step="0.1"
              className={`${INPUT_CLS} font-mono`}
              value={yieldPct}
              onChange={(e) => setYieldPct(e.target.value)}
            />
          </Field>
          <Field label="Target Deadline">
            <input
              type="date"
              className={`${INPUT_CLS} font-mono`}
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              required
            />
          </Field>
          <div className="flex items-end">
            <PrimaryButton type="submit" className="w-full">
              <Plus className="w-3.5 h-3.5" /> Add Savings Goal
            </PrimaryButton>
          </div>
        </form>
      </Panel>
    </div>
  );
}
