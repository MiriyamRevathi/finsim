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
