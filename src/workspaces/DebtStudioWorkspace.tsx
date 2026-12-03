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
                  values: chartMonths.map((m) => valAt(comparison.snowball.monthlyTimeline, m)),
                },
                {
                  id: 'avalanche',
                  label: 'Debt Avalanche',
                  color: '#7C3AED',
                  values: chartMonths.map((m) => valAt(comparison.avalanche.monthlyTimeline, m)),
                  fillArea: true,
                },
              ]}
              formatY={(v) => fmt(v, true)}
              formatTooltip={(v) => fmt(v)}
            />
          ) : (
            <EmptyState
              title="No active debts tracked"
              description="Add loans or credit balances below to compare Snowball and Avalanche payoff timelines."
            />
          )}
        </Panel>
      </div>

      {/* Payoff Sequence Table */}
      {activeResult.payoffOrder.length > 0 && (
        <Panel
          title={`Payoff Order — ${selectedStrategy === 'avalanche' ? 'Debt Avalanche (Highest APR First)' : 'Debt Snowball (Lowest Balance First)'}`}
          subtitle="Estimated account payoff milestones using rollover budget"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 pr-3">Account</th>
                  <th className="py-2 pr-3 text-right">Starting Balance</th>
                  <th className="py-2 pr-3 text-right">APR</th>
                  <th className="py-2 pr-3 text-right">Payoff Month</th>
                  <th className="py-2 pr-3 text-right">Estimated Date</th>
                  <th className="py-2 text-right">Interest Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3]">
                {activeResult.payoffOrder.map((item, idx) => (
                  <tr key={item.debtId} className="hover:bg-[#FAF8FF]">
                    <td className="py-2.5 pr-3 font-mono text-[#6D4CC3] font-semibold">#{idx + 1}</td>
                    <td className="py-2.5 pr-3 font-medium text-[#29243A]">{item.name}</td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {fmt(item.startingBalance)}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#81798F]">
                      {item.aprPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      Month {item.payoffMonth}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#2F6441]">
                      {formatDate(item.payoffDate, prefs.dateFormat)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#9E3B4F]">
                      {fmt(item.totalInterestPaid)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Manage Debts Table + Form */}
      <Panel title="Tracked Debts" subtitle="Edit balances, APR, or minimums inline to immediately recalculate strategies">
        <div className="divide-y divide-[#EAE4F3] mb-5">
          {debts.map((debt) => (
            <div key={debt.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-medium text-[#29243A]">{debt.name}</p>
                <p className="text-[#81798F]">{debt.category}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-[11px] text-[#81798F]">
                  Bal
                  <input
                    type="number"
                    min="0"
                    className="ml-1.5 w-24 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs text-[#29243A]"
                    value={debt.balance}
                    onChange={(e) =>
                      updateDebt(debt.id, { balance: Math.max(0, Number(e.target.value) || 0) })
                    }
                  />
                </label>
                <label className="text-[11px] text-[#81798F]">
                  APR%
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.1"
                    className="ml-1.5 w-16 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs text-[#29243A]"
                    value={debt.aprPct}
                    onChange={(e) =>
                      updateDebt(debt.id, { aprPct: Math.max(0, Number(e.target.value) || 0) })
                    }
                  />
                </label>
                <label className="text-[11px] text-[#81798F]">
                  Min/mo
                  <input
                    type="number"
                    min="1"
                    className="ml-1.5 w-20 text-right px-2 py-1 border border-[#EAE4F3] rounded-md font-mono text-xs text-[#29243A]"
                    value={debt.minimumPayment}
                    onChange={(e) =>
                      updateDebt(debt.id, {
                        minimumPayment: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  onClick={() => deleteDebt(debt.id)}
                  aria-label={`Delete ${debt.name}`}
                  className="p-1 text-[#81798F] hover:text-[#9E3B4F] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddDebt} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-4 border-t border-[#EAE4F3]">
          <input
            type="text"
            className={`${INPUT_CLS} text-xs`}
            placeholder="Debt name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="text"
            className={`${INPUT_CLS} text-xs`}
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <input
            type="number"
            min="1"
            step="10"
            className={`${INPUT_CLS} text-xs font-mono`}
            placeholder="Balance"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            required
          />
          <input
            type="number"
            min="0"
            max="60"
            step="0.1"
            className={`${INPUT_CLS} text-xs font-mono`}
            placeholder="APR %"
            value={aprPct}
            onChange={(e) => setAprPct(e.target.value)}
            required
          />
          <input
            type="number"
            min="1"
            step="5"
            className={`${INPUT_CLS} text-xs font-mono`}
            placeholder="Min payment"
            value={minPay}
            onChange={(e) => setMinPay(e.target.value)}
            required
          />
          <PrimaryButton type="submit">
            <Plus className="w-3.5 h-3.5" /> Add Debt
          </PrimaryButton>
        </form>
      </Panel>

      <AssumptionNote>
        Assumes monthly interest compounding at APR/12, fixed minimum payments, no new charges added to balances, and full payment rollover upon closing each debt.
      </AssumptionNote>
    </div>
  );
}
