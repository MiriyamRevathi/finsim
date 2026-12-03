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
                      : line.status === 'approaching-limit'
                      ? 'bg-[#F59E0B]'
                      : 'bg-[#7C3AED]';
                  const statusLabel =
                    line.status === 'over-budget'
                      ? 'Over budget'
                      : line.status === 'approaching-limit'
                      ? 'Nearing limit'
                      : 'On track';
                  const statusTextCls =
                    line.status === 'over-budget'
                      ? 'text-[#BE123C]'
                      : line.status === 'approaching-limit'
                      ? 'text-[#B45309]'
                      : 'text-[#6B5B8A]';
                  return (
                    <div key={line.budget.id}>
                      <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium text-[#29243A] truncate">{line.budget.category}</span>
                          <span className={`text-[11px] ${statusTextCls}`}>· {statusLabel}</span>
                        </div>
                        <span className="font-mono tabular-nums text-[#29243A] shrink-0">
                          {fmt(line.actualAmount)} <span className="text-[#81798F]">/ {fmt(line.normalizedLimit)}</span>
                        </span>
                      </div>
                      <div className="h-2 bg-[#F5F0FF] rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pctClamped}%` }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            <EmptyState
              title="No expense budgets defined"
              description="Create monthly or annual category limits in the Budget Manager to monitor utilization."
              actionLabel="Create Budget"
              onAction={() => setActiveWorkspace('budgets')}
            />
          )}
        </Panel>

        <Panel
          title="Financial Goal Progress"
          subtitle={`${analytics.goalsSummary.onTrackCount} of ${analytics.goalsSummary.totalCount} goals on pace for deadline`}
          action={
            <SecondaryButton onClick={() => setActiveWorkspace('savings')}>
              Savings Goals <ArrowRight className="w-3.5 h-3.5" />
            </SecondaryButton>
          }
        >
          {goalEvals.length > 0 ? (
            <div className="space-y-4">
              {goalEvals.slice(0, 4).map((ev) => (
                <div key={ev.goal.id}>
                  <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                    <div className="min-w-0">
                      <span className="font-medium text-[#29243A]">{ev.goal.name}</span>
                      <span className="text-[#81798F] ml-2">
                        · Target {formatDate(ev.goal.deadline, prefs.dateFormat)}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-[#29243A] shrink-0">
                      {ev.progressPct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 bg-[#F4EEFF] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${ev.onTrackForDeadline ? 'bg-[#10B981]' : 'bg-[#F59E0B]'}`}
                      style={{ width: `${ev.progressPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#81798F] mt-1 font-mono tabular-nums">
                    <span>
                      {fmt(ev.goal.currentAmount)} of {fmt(ev.goal.targetAmount)}
                    </span>
                    <span className={ev.onTrackForDeadline ? 'text-[#2F6441]' : 'text-[#8A5A12]'}>
                      {ev.onTrackForDeadline ? 'On track' : `Need ${fmt(ev.requiredMonthlyForDeadline)}/mo`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No savings goals added"
              description="Define emergency, travel, education, or home goals to project completion timelines."
              actionLabel="Add Savings Goal"
              onAction={() => setActiveWorkspace('savings')}
            />
          )}
        </Panel>
      </div>

      {/* Upcoming Bills & Recent Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Panel
          className="xl:col-span-5"
          title="Upcoming Recurring Bills"
          subtitle="Scheduled obligations from Budget Manager"
        >
          {upcomingBills.length > 0 ? (
            <div className="divide-y divide-[#EAE4F3]">
              {upcomingBills.map((bill) => (
                <div key={bill.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#29243A] truncate">{bill.name}</p>
                    <p className="text-xs text-[#81798F]">
                      {bill.category} · Due {formatDate(bill.nextDueDate, prefs.dateFormat)} · {bill.frequency}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono tabular-nums text-sm font-medium text-[#29243A]">
                      {fmt(bill.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => logRecurringAsTransaction(bill.id)}
                      className="text-xs font-medium text-[#6D4CC3] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Log Paid
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No upcoming bills scheduled"
              description="Add recurring bills inside the Budget Manager to track upcoming due dates."
              actionLabel="Open Budget Manager"
              onAction={() => setActiveWorkspace('budgets')}
            />
          )}
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="Recent Transactions"
          subtitle="Latest recorded income and expense activity"
          action={
            <SecondaryButton onClick={() => setActiveWorkspace('transactions')}>
              View Ledger <ArrowRight className="w-3.5 h-3.5" />
            </SecondaryButton>
          }
        >
          {recentTx.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Category & Notes</th>
                    <th className="py-2 pr-3">Method</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4F3] text-xs">
                  {recentTx.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-[#81798F] whitespace-nowrap">
                        {formatDate(tx.date, prefs.dateFormat)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="font-medium text-[#29243A]">{tx.category}</span>
                        {tx.notes && <span className="text-[#81798F]"> · {tx.notes}</span>}
                      </td>
                      <td className="py-2.5 pr-3 text-[#81798F] whitespace-nowrap">{tx.paymentMethod}</td>
                      <td
                        className={`py-2.5 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          tx.type === 'income' ? 'text-[#2F6441]' : 'text-[#29243A]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '−'}
                        {fmt(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No transactions recorded"
              description="Add transactions manually or import a CSV ledger to populate your home dashboard."
              actionLabel="Log Transaction"
              onAction={() => setQuickTransactionOpen(true)}
            />
          )}
        </Panel>
      </div>

      <AssumptionNote title="Data Transparency">
        All figures on this dashboard are calculated locally from your stored browser IndexedDB records (or the clearly labeled sample dataset when active). No external market feeds or bank links are connected.
      </AssumptionNote>
    </div>
  );
}
