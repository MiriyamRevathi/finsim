import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { BarComparisonChart, DonutAllocationChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  CHART_PALETTE,
  EmptyState,
  MetricTile,
  Panel,
  SecondaryButton,
} from '../components/ui/Primitives';
import { buildFinancialAnalytics } from '../engine/analytics';
import { evaluateBudgets } from '../engine/budgeting';
import { formatCurrency, formatDate, getMonthKey } from '../engine/core/decimal';
import { computeNetWorth } from '../engine/net-worth';
import { evaluateSavingsGoal } from '../engine/savings';
import { computeTransactionTotals } from '../engine/transactions';
import { useFinSimStore } from '../store/useFinSimStore';

export function DashboardWorkspace() {
  const transactions = useFinSimStore((s) => s.transactions);
  const recurring = useFinSimStore((s) => s.recurring);
  const budgets = useFinSimStore((s) => s.budgets);
  const assets = useFinSimStore((s) => s.assets);
  const liabilities = useFinSimStore((s) => s.liabilities);
  const netWorthHistory = useFinSimStore((s) => s.netWorthHistory);
  const savingsGoals = useFinSimStore((s) => s.savingsGoals);
  const portfolios = useFinSimStore((s) => s.portfolios);
  const debts = useFinSimStore((s) => s.debts);
  const prefs = useFinSimStore((s) => s.preferences);
  const setActiveWorkspace = useFinSimStore((s) => s.setActiveWorkspace);
  const setQuickTransactionOpen = useFinSimStore((s) => s.setQuickTransactionOpen);
  const logRecurringAsTransaction = useFinSimStore((s) => s.logRecurringAsTransaction);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const latestMonthKey = useMemo(() => {
    if (transactions.length === 0) return '2026-11';
    const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
    return getMonthKey(sorted[0].date);
  }, [transactions]);

  const monthTransactions = useMemo(
    () => transactions.filter((t) => getMonthKey(t.date) === latestMonthKey),
    [transactions, latestMonthKey]
  );

  const monthTotals = useMemo(
    () => computeTransactionTotals(monthTransactions),
    [monthTransactions]
  );

  const netWorth = useMemo(() => computeNetWorth(assets, liabilities), [assets, liabilities]);

  const budgetSummary = useMemo(
    () => evaluateBudgets(budgets, transactions, 'monthly', latestMonthKey),
    [budgets, transactions, latestMonthKey]
  );

  const analytics = useMemo(
    () =>
      buildFinancialAnalytics({
        transactions,
        budgets,
        assets,
        liabilities,
        netWorthHistory,
        debts,
        savingsGoals,
      }),
    [transactions, budgets, assets, liabilities, netWorthHistory, debts, savingsGoals]
  );

  const goalEvals = useMemo(
    () => savingsGoals.map((g) => evaluateSavingsGoal(g)),
    [savingsGoals]
  );

  const primaryPortfolio = portfolios[0];
  const portfolioSlices = useMemo(() => {
    if (primaryPortfolio && primaryPortfolio.assets.length > 0) {
      return primaryPortfolio.assets.map((a, i) => ({
        label: `${a.symbol} · ${a.assetClass}`,
        value: (primaryPortfolio.initialCapital * a.weightPct) / 100,
        color: CHART_PALETTE[i % CHART_PALETTE.length],
      }));
    }
    return netWorth.assetAllocation.map((s, i) => ({
      label: s.label,
      value: s.amount,
      color: CHART_PALETTE[i % CHART_PALETTE.length],
    }));
  }, [primaryPortfolio, netWorth.assetAllocation]);

  const upcomingBills = useMemo(
    () =>
      recurring
        .filter((r) => r.active && r.type === 'expense')
        .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [recurring]
  );

  const recentTx = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7),
    [transactions]
  );

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Estimated Net Worth"
          value={fmt(netWorth.netWorth)}
          subtext={`Assets ${fmt(netWorth.totalAssets, true)} · Liabilities ${fmt(netWorth.totalLiabilities, true)}`}
          tone="accent"
        />
        <MetricTile
          label={`Monthly Income (${latestMonthKey})`}
          value={fmt(monthTotals.totalIncome)}
          subtext={`${monthTransactions.filter((t) => t.type === 'income').length} income entries logged`}
          tone="positive"
        />
        <MetricTile
          label={`Monthly Expenses (${latestMonthKey})`}
          value={fmt(monthTotals.totalExpenses)}
          subtext={`Budget utilization: ${budgetSummary.overallExpenseUtilizationPct.toFixed(1)}%`}
          tone={budgetSummary.overallExpenseUtilizationPct > 100 ? 'negative' : 'neutral'}
        />
        <MetricTile
          label={`Monthly Savings (${latestMonthKey})`}
          value={fmt(monthTotals.netCashFlow)}
          subtext={`Savings rate: ${monthTotals.savingsRatePct.toFixed(1)}%`}
          tone={monthTotals.netCashFlow >= 0 ? 'positive' : 'negative'}
        />
      </div>

      {/* Main 2-Column Overview: Cash Flow & Portfolio Allocation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Panel
          className="xl:col-span-7"
          title="Monthly Cash Flow Trend"
          subtitle="Derived directly from logged local income and expense transactions"
          action={
            <SecondaryButton onClick={() => setActiveWorkspace('analytics')}>
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </SecondaryButton>
          }
        >
          {analytics.monthlySeries.length > 0 ? (
            <BarComparisonChart
              items={analytics.monthlySeries.slice(-6).map((m) => ({
                label: m.monthKey,
                values: [
                  { name: 'Income', value: m.income, color: '#10B981' },
                  { name: 'Expenses', value: m.expenses, color: '#F43F5E' },
                  { name: 'Net Savings', value: Math.max(0, m.savings), color: '#7C3AED' },
                ],
              }))}
              formatY={(v) => fmt(v, true)}
            />
          ) : (
            <EmptyState
              title="No cash flow history yet"
              description="Log your first income or expense transaction to generate monthly income vs. expense comparisons."
              actionLabel="Log First Transaction"
              onAction={() => setQuickTransactionOpen(true)}
            />
          )}
        </Panel>

        <Panel
          className="xl:col-span-5"
          title={primaryPortfolio ? `Portfolio Model: ${primaryPortfolio.name}` : 'Asset Allocation'}
          subtitle="Hypothetical allocation weights and user-entered balances"
          action={
            <SecondaryButton onClick={() => setActiveWorkspace('portfolio')}>
              Portfolio Lab <ArrowRight className="w-3.5 h-3.5" />
            </SecondaryButton>
          }
        >
          <DonutAllocationChart
            slices={portfolioSlices}
            centerLabel={primaryPortfolio ? 'Model Capital' : 'Total Assets'}
            centerValue={fmt(primaryPortfolio ? primaryPortfolio.initialCapital : netWorth.totalAssets, true)}
            formatValue={(v) => fmt(v, true)}
          />
        </Panel>
      </div>

      {/* Budget Utilization & Financial Goal Progress */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel
          title={`Budget Utilization (${latestMonthKey})`}
          subtitle={`${budgetSummary.alertsCount} categories nearing or exceeding spending limit`}
          action={
            <SecondaryButton onClick={() => setActiveWorkspace('budgets')}>
              Manage Budgets <ArrowRight className="w-3.5 h-3.5" />
            </SecondaryButton>
          }
        >
          {budgetSummary.lines.filter((l) => l.budget.type === 'expense').length > 0 ? (
            <div className="space-y-3.5">
              {budgetSummary.lines
                .filter((l) => l.budget.type === 'expense')
                .slice(0, 6)
                .map((line) => {
                  const pctClamped = Math.min(100, line.utilizationPct);
                  const barColor =
                    line.status === 'over-budget'
                      ? 'bg-[#F43F5E]'
