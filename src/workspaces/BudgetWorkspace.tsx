import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { BarComparisonChart, DonutAllocationChart } from '../components/charts/Charts';
import {
  CHART_PALETTE,
  EmptyState,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
  PrimaryButton,
  SELECT_CLS,
  SegmentedControl,
} from '../components/ui/Primitives';
import { DEFAULT_CATEGORIES } from '../data/sampleData';
import { evaluateBudgets } from '../engine/budgeting';
import { formatCurrency, formatDate, getMonthKey } from '../engine/core/decimal';
import { useFinSimStore } from '../store/useFinSimStore';
import type { BudgetPeriod, TransactionType } from '../types/finance';

export function BudgetWorkspace() {
  const budgets = useFinSimStore((s) => s.budgets);
  const transactions = useFinSimStore((s) => s.transactions);
  const recurring = useFinSimStore((s) => s.recurring);
  const prefs = useFinSimStore((s) => s.preferences);
  const addBudget = useFinSimStore((s) => s.addBudget);
  const updateBudget = useFinSimStore((s) => s.updateBudget);
  const deleteBudget = useFinSimStore((s) => s.deleteBudget);
  const addRecurring = useFinSimStore((s) => s.addRecurring);
  const toggleRecurring = useFinSimStore((s) => s.toggleRecurring);
  const deleteRecurring = useFinSimStore((s) => s.deleteRecurring);
  const logRecurringAsTransaction = useFinSimStore((s) => s.logRecurringAsTransaction);
  const addCustomCategory = useFinSimStore((s) => s.addCustomCategory);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const availableMonths = useMemo(() => {
    const set = new Set<string>(['2026-11', '2026-10', '2026-09', '2026-08']);
    transactions.forEach((t) => set.add(getMonthKey(t.date)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const [viewPeriod, setViewPeriod] = useState<BudgetPeriod>('monthly');
  const [selectedMonth, setSelectedMonth] = useState(availableMonths[0] ?? '2026-11');
  const [selectedYear, setSelectedYear] = useState('2026');

  // New budget form
  const [bType, setBType] = useState<TransactionType>('expense');
  const [bCategory, setBCategory] = useState('Groceries');
  const [bCustomCat, setBCustomCat] = useState('');
  const [bLimit, setBLimit] = useState('300');
  const [bPeriod, setBPeriod] = useState<BudgetPeriod>('monthly');
  const [bAlertPct, setBAlertPct] = useState('85');

  // New recurring form
  const [rName, setRName] = useState('');
  const [rType, setRType] = useState<TransactionType>('expense');
  const [rCategory, setRCategory] = useState('Subscriptions');
  const [rAmount, setRAmount] = useState('');
  const [rFreq, setRFreq] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [rDueDate, setRDueDate] = useState('2026-12-15');
  const [rMethod, setRMethod] = useState('Auto-Pay');

  const periodKey = viewPeriod === 'monthly' ? selectedMonth : selectedYear;
  const evaluation = useMemo(
    () => evaluateBudgets(budgets, transactions, viewPeriod, periodKey),
    [budgets, transactions, viewPeriod, periodKey]
  );

  const expenseLines = evaluation.lines.filter((l) => l.budget.type === 'expense');
  const incomeLines = evaluation.lines.filter((l) => l.budget.type === 'income');

  const handleAddBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const finalCat = bCustomCat.trim() || bCategory;
    const lim = Number(bLimit);
    if (!finalCat || !Number.isFinite(lim) || lim <= 0) return;
    if (bCustomCat.trim()) addCustomCategory(bCustomCat.trim());
    addBudget({
      category: finalCat,
      type: bType,
      limit: lim,
      period: bPeriod,
      alertThresholdPct: Math.max(50, Math.min(100, Number(bAlertPct) || 85)),
    });
    setBCustomCat('');
    setBLimit('250');
  };

  const handleAddRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(rAmount);
    if (!rName.trim() || !Number.isFinite(amt) || amt <= 0) return;
    addRecurring({
      name: rName.trim(),
      type: rType,
      category: rCategory,
      amount: amt,
      frequency: rFreq,
      nextDueDate: rDueDate,
      paymentMethod: rMethod,
      active: true,
    });
    setRName('');
    setRAmount('');
  };

  const allCategories = [
    ...(bType === 'income' ? DEFAULT_CATEGORIES.income : DEFAULT_CATEGORIES.expense),
    ...prefs.customCategories,
  ];

  const plannedSavingsRate =
    evaluation.plannedIncome > 0
      ? ((evaluation.plannedSavings / evaluation.plannedIncome) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      {/* Period Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl
          value={viewPeriod}
          onChange={setViewPeriod}
          options={[
            { value: 'monthly', label: 'Monthly View' },
            { value: 'yearly', label: 'Yearly View' },
          ]}
        />
        <div className="flex items-center gap-3">
          {viewPeriod === 'monthly' ? (
            <select
              aria-label="Select budget month"
              className={`${SELECT_CLS} w-40 font-mono text-xs`}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          ) : (
            <select
              aria-label="Select budget year"
              className={`${SELECT_CLS} w-32 font-mono text-xs`}
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2027">2027</option>
            </select>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label={`Planned vs Actual Income (${periodKey})`}
          value={fmt(evaluation.actualIncome)}
          subtext={`Planned: ${fmt(evaluation.plannedIncome)}`}
          tone="positive"
        />
        <MetricTile
          label={`Planned vs Actual Expenses (${periodKey})`}
          value={fmt(evaluation.actualExpenses)}
          subtext={`Limit: ${fmt(evaluation.plannedExpenses)} (${evaluation.overallExpenseUtilizationPct.toFixed(1)}%)`}
          tone={evaluation.actualExpenses > evaluation.plannedExpenses ? 'negative' : 'neutral'}
        />
        <MetricTile
          label="Savings Allocation"
          value={fmt(evaluation.actualSavings)}
          subtext={`Planned surplus: ${fmt(evaluation.plannedSavings)} (${plannedSavingsRate}%)`}
          tone={evaluation.actualSavings >= 0 ? 'accent' : 'negative'}
        />
        <MetricTile
          label="Budget Alerts"
          value={`${evaluation.alertsCount}`}
          subtext={evaluation.alertsCount > 0 ? 'Categories at or above alert threshold' : 'All expense categories within threshold'}
          tone={evaluation.alertsCount > 0 ? 'warning' : 'positive'}
        />
      </div>

      {/* Charts: Budget vs Actual Comparison + Category Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Panel
          className="xl:col-span-7"
          title="Budget vs. Actual Spending"
          subtitle={`Comparing normalized ${viewPeriod} limits against recorded transactions for ${periodKey}`}
        >
          {expenseLines.length > 0 ? (
            <BarComparisonChart
              items={expenseLines.slice(0, 8).map((l) => ({
                label: l.budget.category.slice(0, 10),
                values: [
                  { name: 'Budget Limit', value: l.normalizedLimit, color: '#C4B5FD' },
                  {
                    name: 'Actual Spent',
                    value: l.actualAmount,
                    color: l.status === 'over-budget' ? '#F43F5E' : '#7C3AED',
                  },
                ],
              }))}
              formatY={(v) => fmt(v, true)}
            />
          ) : (
            <EmptyState
              title="No expense budgets to compare"
              description="Add expense categories below to visualize budget-versus-actual spending."
            />
          )}
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="Planned Expense Allocation"
          subtitle="Share of budgeted outflows by category"
        >
          <DonutAllocationChart
            slices={expenseLines.map((l, i) => ({
              label: l.budget.category,
              value: l.normalizedLimit,
              color: CHART_PALETTE[i % CHART_PALETTE.length],
            }))}
            centerLabel="Total Limit"
            centerValue={fmt(evaluation.plannedExpenses, true)}
            formatValue={(v) => fmt(v, true)}
          />
        </Panel>
      </div>

      {/* Category Table & Inline Limit Editing */}
      <Panel
        title="Budget Categories & Spending Limits"
        subtitle="Adjust spending limits or alert thresholds directly; changes autosave locally"
      >
        {evaluation.lines.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3">Type · Cadence</th>
                  <th className="py-2.5 pr-3 text-right">Limit ({viewPeriod})</th>
                  <th className="py-2.5 pr-3 text-right">Actual</th>
                  <th className="py-2.5 pr-3 text-right">Remaining</th>
                  <th className="py-2.5 pr-3 text-right">Utilization</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3] text-xs">
                {[...incomeLines, ...expenseLines].map((line) => {
                  const statusText =
                    line.budget.type === 'income'
                      ? line.actualAmount >= line.normalizedLimit
                        ? 'Target met'
                        : 'Pending'
                      : line.status === 'over-budget'
                      ? 'Over budget'
                      : line.status === 'approaching-limit'
                      ? `Alert (≥${line.budget.alertThresholdPct}%)`
                      : 'On track';

                  const statusCls =
                    line.budget.type === 'income'
                      ? 'text-[#2F6441]'
                      : line.status === 'over-budget'
                      ? 'text-[#9E3B4F] font-medium'
                      : line.status === 'approaching-limit'
                      ? 'text-[#8A5A12] font-medium'
                      : 'text-[#81798F]';

                  return (
                    <tr key={line.budget.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-2.5 pr-3 font-medium text-[#29243A]">{line.budget.category}</td>
                      <td className="py-2.5 pr-3 text-[#81798F] capitalize">
                        {line.budget.type} · {line.budget.period}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                        <input
                          type="number"
                          min="0"
                          step="10"
                          aria-label={`Limit for ${line.budget.category}`}
                          className="w-24 text-right px-2 py-1 border border-[#EAE4F3] rounded-md bg-white text-xs font-mono"
                          value={line.budget.limit}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val) && val >= 0) {
                              updateBudget(line.budget.id, { limit: val });
                            }
                          }}
                        />
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#29243A]">
                        {fmt(line.actualAmount)}
                      </td>
                      <td
                        className={`py-2.5 pr-3 text-right font-mono tabular-nums ${
                          line.remaining < 0 && line.budget.type === 'expense'
                            ? 'text-[#9E3B4F]'
                            : 'text-[#29243A]'
                        }`}
                      >
                        {fmt(line.remaining)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#29243A]">
                        {line.utilizationPct.toFixed(1)}%
                      </td>
                      <td className={`py-2.5 pr-3 whitespace-nowrap ${statusCls}`}>{statusText}</td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteBudget(line.budget.id)}
                          aria-label={`Delete ${line.budget.category} budget`}
                          className="p-1 text-[#81798F] hover:text-[#9E3B4F] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No budget categories created"
            description="Use the form below to create income and expense categories with custom spending limits."
          />
        )}
      </Panel>

      {/* Create Budget Category & Recurring Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel title="Add Budget Category" subtitle="Supports built-in or custom user-defined categories">
          <form onSubmit={handleAddBudget} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">
                <select
                  className={SELECT_CLS}
                  value={bType}
                  onChange={(e) => {
                    const next = e.target.value as TransactionType;
                    setBType(next);
                    setBCategory(next === 'income' ? DEFAULT_CATEGORIES.income[0] : DEFAULT_CATEGORIES.expense[0]);
                  }}
                >
                  <option value="expense">Expense Limit</option>
                  <option value="income">Income Target</option>
                </select>
              </Field>
              <Field label="Period">
                <select
                  className={SELECT_CLS}
                  value={bPeriod}
                  onChange={(e) => setBPeriod(e.target.value as BudgetPeriod)}
                >
                  <option value="monthly">Monthly</option>
