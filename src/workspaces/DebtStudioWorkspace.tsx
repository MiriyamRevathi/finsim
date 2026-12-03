import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { LineAreaChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  EmptyState,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
  PrimaryButton,
  SegmentedControl,
} from '../components/ui/Primitives';
import { formatCurrency, formatDate } from '../engine/core/decimal';
import { compareDebtStrategies, type DebtStrategy } from '../engine/debt';
import { useFinSimStore } from '../store/useFinSimStore';

export function DebtStudioWorkspace() {
  const debts = useFinSimStore((s) => s.debts);
  const prefs = useFinSimStore((s) => s.preferences);
  const addDebt = useFinSimStore((s) => s.addDebt);
  const updateDebt = useFinSimStore((s) => s.updateDebt);
  const deleteDebt = useFinSimStore((s) => s.deleteDebt);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const [extraMonthly, setExtraMonthly] = useState(300);
  const [selectedStrategy, setSelectedStrategy] = useState<DebtStrategy>('avalanche');

  // New debt form
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Credit Card');
  const [balance, setBalance] = useState('');
  const [aprPct, setAprPct] = useState('14.5');
  const [minPay, setMinPay] = useState('');

  const comparison = useMemo(
    () => compareDebtStrategies(debts, Math.max(0, extraMonthly)),
    [debts, extraMonthly]
  );

  const activeResult =
    selectedStrategy === 'avalanche' ? comparison.avalanche : comparison.snowball;

  const totalMinimums = debts.reduce((acc, d) => acc + d.minimumPayment, 0);

  const handleAddDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const bal = Number(balance);
    const minP = Number(minPay);
    if (!name.trim() || !Number.isFinite(bal) || bal <= 0 || !Number.isFinite(minP) || minP <= 0) {
      return;
    }
    addDebt({
      name: name.trim(),
      category: category.trim() || 'Loan',
      balance: bal,
      aprPct: Math.max(0, Number(aprPct) || 0),
      minimumPayment: minP,
    });
    setName('');
    setBalance('');
    setMinPay('');
  };

  // Align chart x-axis to longest timeline
  const maxMonths = Math.max(
    comparison.minimumOnly.totalMonths,
    comparison.snowball.totalMonths,
    comparison.avalanche.totalMonths,
    1
  );
  const step = Math.max(1, Math.ceil(maxMonths / 30));
  const chartMonths: number[] = [];
  for (let m = 0; m <= maxMonths; m += step) chartMonths.push(m);
  if (chartMonths[chartMonths.length - 1] !== maxMonths) chartMonths.push(maxMonths);

  const valAt = (timeline: typeof comparison.avalanche.monthlyTimeline, m: number) => {
    if (m < timeline.length) return timeline[m].totalRemainingBalance;
    return 0;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Total Debt Balance"
          value={fmt(comparison.avalanche.totalStartingDebt)}
          subtext={`Combined minimums: ${fmt(totalMinimums)}/mo`}
          tone="accent"
        />
        <MetricTile
          label="Avalanche Debt-Free Date"
          value={formatDate(comparison.avalanche.debtFreeDate, prefs.dateFormat)}
          subtext={`${comparison.avalanche.totalMonths} months · Interest: ${fmt(comparison.avalanche.totalInterestPaid)}`}
          tone="positive"
        />
        <MetricTile
          label="Snowball Debt-Free Date"
          value={formatDate(comparison.snowball.debtFreeDate, prefs.dateFormat)}
          subtext={`${comparison.snowball.totalMonths} months · Interest: ${fmt(comparison.snowball.totalInterestPaid)}`}
        />
        <MetricTile
          label="Interest Saved vs. Minimums"
          value={fmt(comparison.extraPaymentInterestSavings)}
          subtext={`Avalanche beats Snowball by ${fmt(comparison.avalancheInterestSavingsVsSnowball)} · ${comparison.monthsSavedWithExtra} mo faster`}
          tone="positive"
        />
      </div>

      {/* Strategy Control & Balance Trajectory */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Panel
          className="xl:col-span-4"
          title="Repayment Plan Controls"
          subtitle="Freed minimums from paid-off accounts automatically roll over into the next target debt"
        >
          <div className="space-y-5">
            <Field
              label="Extra Monthly Payment Budget"
              hint={`${fmt(extraMonthly)} / mo`}
            >
              <input
                type="range"
                min="0"
                max="2000"
                step="25"
                className="w-full"
                value={extraMonthly}
                onChange={(e) => setExtraMonthly(Number(e.target.value))}
              />
              <input
                type="number"
                min="0"
                step="25"
                className={`${INPUT_CLS} font-mono text-xs mt-2`}
                value={extraMonthly}
                onChange={(e) => setExtraMonthly(Math.max(0, Number(e.target.value) || 0))}
              />
            </Field>

            <div className="pt-3 border-t border-[#EAE4F3] text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#81798F]">Total Monthly Debt Budget</span>
                <span className="font-mono font-semibold text-[#6D4CC3]">
                  {fmt(totalMinimums + extraMonthly)}/mo
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#81798F]">Minimum-Only Interest</span>
                <span className="font-mono text-[#9E3B4F]">
                  {fmt(comparison.minimumOnly.totalInterestPaid)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#81798F]">Minimum-Only Payoff</span>
                <span className="font-mono text-[#29243A]">
                  {comparison.minimumOnly.totalMonths} months
                </span>
              </div>
            </div>

            {activeResult.nonAmortizingWarning && (
              <div className="p-3 bg-[#FCE7F3] border border-[#DE8999] rounded-lg text-xs text-[#9E3B4F]">
                Warning: Current monthly payments do not exceed monthly interest accrual on at least one debt. Increase minimum or extra monthly payment.
              </div>
            )}

            <div className="pt-3 border-t border-[#EAE4F3]">
              <p className="text-xs font-medium text-[#29243A] mb-2">Inspect Payoff Order</p>
              <SegmentedControl
                value={selectedStrategy}
                onChange={setSelectedStrategy}
                options={[
                  { value: 'avalanche', label: 'Avalanche (Highest APR)' },
                  { value: 'snowball', label: 'Snowball (Smallest Bal)' },
                ]}
              />
            </div>
          </div>
        </Panel>

        <Panel
          className="xl:col-span-8"
          title="Remaining Debt Balance Trajectory"
          subtitle="Compares Debt Avalanche, Debt Snowball, and Minimum-Payment-Only baselines"
        >
          {debts.length > 0 ? (
            <LineAreaChart
              labels={chartMonths.map((m) => `M${m}`)}
              series={[
                {
                  id: 'min',
                  label: 'Minimum Payments Only',
                  color: '#F43F5E',
                  values: chartMonths.map((m) => valAt(comparison.minimumOnly.monthlyTimeline, m)),
                  dashed: true,
                },
                {
                  id: 'snowball',
                  label: 'Debt Snowball',
                  color: '#D946EF',
