import React, { useMemo } from 'react';
import {
  BarComparisonChart,
  DonutAllocationChart,
  LineAreaChart,
} from '../components/charts/Charts';
import {
  AssumptionNote,
  CHART_PALETTE,
  EmptyState,
  MetricTile,
  Panel,
} from '../components/ui/Primitives';
import { buildFinancialAnalytics } from '../engine/analytics';
import { formatCurrency } from '../engine/core/decimal';
import { compareDebtStrategies } from '../engine/debt';
import { simulateInvestment } from '../engine/investments';
import { useFinSimStore } from '../store/useFinSimStore';

export function AnalyticsWorkspace() {
  const transactions = useFinSimStore((s) => s.transactions);
  const budgets = useFinSimStore((s) => s.budgets);
  const assets = useFinSimStore((s) => s.assets);
  const liabilities = useFinSimStore((s) => s.liabilities);
  const netWorthHistory = useFinSimStore((s) => s.netWorthHistory);
  const debts = useFinSimStore((s) => s.debts);
  const savingsGoals = useFinSimStore((s) => s.savingsGoals);
  const investmentConfig = useFinSimStore((s) => s.investmentConfig);
  const prefs = useFinSimStore((s) => s.preferences);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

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

  const investmentProjection = useMemo(
    () => simulateInvestment(investmentConfig),
    [investmentConfig]
  );

  const debtComparison = useMemo(() => compareDebtStrategies(debts, 200), [debts]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Avg Monthly Savings Rate"
          value={`${analytics.avgSavingsRatePct.toFixed(1)}%`}
          subtext={`Avg Income ${fmt(analytics.avgMonthlyIncome)} · Avg Exp ${fmt(analytics.avgMonthlyExpenses)}`}
          tone={analytics.avgSavingsRatePct >= 20 ? 'positive' : 'warning'}
        />
        <MetricTile
          label={`Budget Adherence (${analytics.latestMonthKey})`}
          value={`${analytics.latestMonthBudgetAdherencePct.toFixed(0)}%`}
          subtext="Share of expense categories within budget limit"
          tone={analytics.latestMonthBudgetAdherencePct >= 80 ? 'positive' : 'warning'}
        />
        <MetricTile
          label="Tracked Debt Balance"
          value={fmt(analytics.totalDebtBalance)}
          subtext={`Weighted avg APR: ${analytics.weightedAverageDebtAprPct.toFixed(2)}%`}
          tone={analytics.totalDebtBalance > 0 ? 'neutral' : 'positive'}
        />
        <MetricTile
          label="Savings Goals Funded"
          value={`${analytics.goalsSummary.overallProgressPct.toFixed(1)}%`}
          subtext={`${fmt(analytics.goalsSummary.totalSaved, true)} / ${fmt(analytics.goalsSummary.totalTarget, true)}`}
          tone="accent"
        />
      </div>

      {/* Row 1: Income vs Expenses + Spending Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Panel
          className="xl:col-span-7"
          title="Income vs. Expenses by Month"
          subtitle="Aggregated strictly from stored local transaction records"
        >
          {analytics.monthlySeries.length > 0 ? (
            <BarComparisonChart
              items={analytics.monthlySeries.map((m) => ({
                label: m.monthKey,
                values: [
                  { name: 'Income', value: m.income, color: '#10B981' },
                  { name: 'Expenses', value: m.expenses, color: '#F43F5E' },
                ],
              }))}
              formatY={(v) => fmt(v, true)}
            />
          ) : (
            <EmptyState
              title="No transaction data"
              description="Log transactions to analyze monthly income, spending, and savings rates."
            />
          )}
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="Spending Distribution"
          subtitle="Cumulative outflow share by category across stored ledger"
        >
          <DonutAllocationChart
            slices={analytics.spendingDistribution.slice(0, 8).map((c, idx) => ({
              label: c.category,
              value: c.total,
              color: CHART_PALETTE[idx % CHART_PALETTE.length],
            }))}
            centerLabel="Top Categories"
            centerValue={fmt(
              analytics.spendingDistribution.reduce((acc, c) => acc + c.total, 0),
              true
            )}
            formatValue={(v) => fmt(v, true)}
          />
        </Panel>
      </div>

      {/* Row 2: Savings Rate Trend + Net Worth Trend */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel
          title="Monthly Savings Rate Trend (%)"
          subtitle="Percentage of monthly income retained after expenses"
        >
          {analytics.monthlySeries.length >= 2 ? (
            <LineAreaChart
              labels={analytics.monthlySeries.map((m) => m.monthKey)}
              series={[
                {
                  id: 'sr',
                  label: 'Savings Rate (%)',
                  color: '#D946EF',
                  values: analytics.monthlySeries.map((m) => m.savingsRatePct),
                  fillArea: true,
                },
              ]}
              height={230}
              formatY={(v) => `${v.toFixed(0)}%`}
              formatTooltip={(v) => `${v.toFixed(1)}%`}
            />
          ) : (
            <EmptyState
              title="Need at least two months of transactions"
              description="Log transactions across multiple months to chart savings rate momentum."
            />
          )}
        </Panel>

        <Panel
          title="Net Worth Trajectory"
          subtitle="Historical balance sheet snapshots"
        >
          {analytics.netWorthTrend.length >= 2 ? (
            <LineAreaChart
              labels={analytics.netWorthTrend.map((h) => h.date.slice(0, 7))}
              series={[
                {
                  id: 'nw',
                  label: 'Net Worth',
                  color: '#7C3AED',
                  values: analytics.netWorthTrend.map((h) => h.netWorth),
                  fillArea: true,
                },
              ]}
              height={230}
              formatY={(v) => fmt(v, true)}
              formatTooltip={(v) => fmt(v)}
            />
          ) : (
            <EmptyState
              title="Need at least two net worth snapshots"
              description="Record balance sheet snapshots in the Net Worth Tracker."
            />
          )}
        </Panel>
      </div>

      {/* Row 3: Investment Projection & Debt Reduction Trajectory */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel
          title="Active Investment Model Projection"
          subtitle={`Hypothetical ${investmentConfig.durationYears}-year model (${investmentConfig.expectedAnnualReturnPct}% gross, ${investmentConfig.inflationPct}% inflation)`}
        >
          <LineAreaChart
            labels={investmentProjection.yearlyBreakdown.map((p) => `Y${p.year}`)}
            series={[
              {
                id: 'nom',
                label: 'Nominal Projected Value',
                color: '#7C3AED',
                values: investmentProjection.yearlyBreakdown.map((p) => p.nominalValue),
                fillArea: true,
              },
              {
                id: 'real',
                label: 'Real Value (Today’s $)',
                color: '#10B981',
                values: investmentProjection.yearlyBreakdown.map((p) => p.realValue),
              },
            ]}
            height={220}
            formatY={(v) => fmt(v, true)}
            formatTooltip={(v) => fmt(v)}
          />
        </Panel>

        <Panel
          title="Debt Reduction Forecast (Avalanche +$200/mo)"
          subtitle={
            debts.length > 0
              ? `Projected debt-free in ${debtComparison.avalanche.totalMonths} months · Interest ${fmt(debtComparison.avalanche.totalInterestPaid)}`
              : 'No active debts recorded'
          }
        >
          {debts.length > 0 ? (
            <LineAreaChart
              labels={debtComparison.avalanche.monthlyTimeline
                .filter((_, idx, arr) => arr.length <= 24 || idx % Math.ceil(arr.length / 20) === 0 || idx === arr.length - 1)
                .map((p) => `M${p.month}`)}
              series={[
                {
                  id: 'debt',
                  label: 'Remaining Debt Balance',
                  color: '#F43F5E',
                  values: debtComparison.avalanche.monthlyTimeline
                    .filter((_, idx, arr) => arr.length <= 24 || idx % Math.ceil(arr.length / 20) === 0 || idx === arr.length - 1)
                    .map((p) => p.totalRemainingBalance),
                  fillArea: true,
                },
              ]}
              height={220}
              formatY={(v) => fmt(v, true)}
              formatTooltip={(v) => fmt(v)}
            />
          ) : (
            <EmptyState
              title="Debt-free ledger"
              description="Add debts in Debt Management Studio to project payoff curves here."
            />
          )}
        </Panel>
      </div>

      <AssumptionNote>
        Historical charts (Income, Expenses, Spending, Net Worth) derive exclusively from your local records. Forward-looking charts (Investment Projection and Debt Reduction) reflect your saved simulation parameters.
      </AssumptionNote>
    </div>
  );
}
