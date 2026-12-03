import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  AssumptionNote,
  Panel,
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
} from '../components/ui/Primitives';
import { evaluateBudgets } from '../engine/budgeting';
import { formatCurrency, formatPercent, getMonthKey } from '../engine/core/decimal';
import { calculateLoanAmortization } from '../engine/loans';
import { computeNetWorth } from '../engine/net-worth';
import { analyzePortfolio } from '../engine/portfolio';
import { computeTransactionTotals, exportTransactionsToCsv } from '../engine/transactions';
import { useFinSimStore } from '../store/useFinSimStore';

type ReportTab = 'monthly' | 'annual' | 'budget' | 'net-worth' | 'portfolio' | 'loan';

export function ReportsWorkspace() {
  const store = useFinSimStore();
  const prefs = store.preferences;
  const fmt = (v: number) => formatCurrency(v, prefs);

  const [reportTab, setReportTab] = useState<ReportTab>('monthly');

  const latestMonth = useMemo(() => {
    if (store.transactions.length === 0) return '2026-11';
    const sorted = [...store.transactions].sort((a, b) => b.date.localeCompare(a.date));
    return getMonthKey(sorted[0].date);
  }, [store.transactions]);

  const activeYear = latestMonth.slice(0, 4);

  const monthTx = useMemo(
    () => store.transactions.filter((t) => getMonthKey(t.date) === latestMonth),
    [store.transactions, latestMonth]
  );
  const yearTx = useMemo(
    () => store.transactions.filter((t) => t.date.startsWith(activeYear)),
    [store.transactions, activeYear]
  );

  const monthTotals = useMemo(() => computeTransactionTotals(monthTx), [monthTx]);
  const yearTotals = useMemo(() => computeTransactionTotals(yearTx), [yearTx]);
  const budgetReport = useMemo(
    () => evaluateBudgets(store.budgets, store.transactions, 'monthly', latestMonth),
    [store.budgets, store.transactions, latestMonth]
  );
  const netWorth = useMemo(
    () => computeNetWorth(store.assets, store.liabilities),
    [store.assets, store.liabilities]
  );
  const portfolioReport = useMemo(
    () => (store.portfolios[0] ? analyzePortfolio(store.portfolios[0]) : null),
    [store.portfolios]
  );
  const loanReport = useMemo(
    () =>
      store.loans[0]
        ? calculateLoanAmortization({
            principal: store.loans[0].principal,
            annualRatePct: store.loans[0].annualRatePct,
            termYears: store.loans[0].termYears,
            frequency: store.loans[0].frequency,
            extraPeriodicPayment: store.loans[0].extraPeriodicPayment,
            lumpSumPayment: store.loans[0].lumpSumPayment,
            lumpSumPeriod: store.loans[0].lumpSumPeriod,
          })
        : null,
    [store.loans]
  );

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJsonBackup = () => {
    const snap = store.exportSnapshot();
    downloadFile(
      JSON.stringify(snap, null, 2),
      `finsim-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
  };

  const handleExportActiveCsv = () => {
    const dateTag = new Date().toISOString().slice(0, 10);
    if (reportTab === 'monthly') {
      downloadFile(exportTransactionsToCsv(monthTx), `finsim-monthly-${latestMonth}.csv`, 'text/csv');
    } else if (reportTab === 'annual') {
      downloadFile(exportTransactionsToCsv(yearTx), `finsim-annual-${activeYear}.csv`, 'text/csv');
    } else if (reportTab === 'budget') {
      const rows = [
        'category,type,limit,actual,remaining,utilizationPct,status',
        ...budgetReport.lines.map((l) =>
          [
            `"${l.budget.category}"`,
            l.budget.type,
            l.normalizedLimit.toFixed(2),
            l.actualAmount.toFixed(2),
            l.remaining.toFixed(2),
            l.utilizationPct.toFixed(1),
            l.status,
          ].join(',')
        ),
      ].join('\n');
      downloadFile(rows, `finsim-budget-report-${latestMonth}.csv`, 'text/csv');
    } else if (reportTab === 'net-worth') {
      const rows = [
        'side,name,category,amount,valuationSource,updatedAt',
        ...store.assets.map((a) =>
          ['asset', `"${a.name}"`, a.category, a.value.toFixed(2), a.valuationSource, a.updatedAt].join(',')
        ),
        ...store.liabilities.map((l) =>
          ['liability', `"${l.name}"`, l.category, l.balance.toFixed(2), l.valuationSource, l.updatedAt].join(',')
        ),
      ].join('\n');
      downloadFile(rows, `finsim-net-worth-${dateTag}.csv`, 'text/csv');
    } else if (reportTab === 'portfolio' && store.portfolios[0]) {
      const rows = [
        'symbol,name,assetClass,weightPct,expectedReturnPct,volatilityPct',
        ...store.portfolios[0].assets.map((a) =>
          [a.symbol, `"${a.name}"`, a.assetClass, a.weightPct, a.expectedReturnPct, a.volatilityPct].join(',')
        ),
      ].join('\n');
      downloadFile(rows, `finsim-portfolio-${dateTag}.csv`, 'text/csv');
    } else if (reportTab === 'loan' && loanReport) {
      const rows = [
        'period,year,beginningBalance,totalPayment,principalPaid,interestPaid,endingBalance',
        ...loanReport.schedule.map((r) =>
          [
            r.period,
            r.year,
            r.beginningBalance.toFixed(2),
            r.totalPayment.toFixed(2),
            r.principalPaid.toFixed(2),
            r.interestPaid.toFixed(2),
            r.endingBalance.toFixed(2),
          ].join(',')
        ),
      ].join('\n');
      downloadFile(rows, `finsim-loan-schedule-${dateTag}.csv`, 'text/csv');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Export Controls */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl
          value={reportTab}
          onChange={setReportTab}
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'annual', label: 'Annual' },
            { value: 'budget', label: 'Budget' },
            { value: 'net-worth', label: 'Net Worth' },
            { value: 'portfolio', label: 'Portfolio' },
            { value: 'loan', label: 'Loan Schedule' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <SecondaryButton onClick={handleExportActiveCsv}>
            <Download className="w-3.5 h-3.5" /> Export Report CSV
          </SecondaryButton>
          <SecondaryButton onClick={handleExportJsonBackup}>
            <Download className="w-3.5 h-3.5" /> Full JSON Snapshot
          </SecondaryButton>
          <PrimaryButton onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" /> Print Report
          </PrimaryButton>
        </div>
      </div>

      {/* Printable Report Sheet */}
      <Panel
        title={
          reportTab === 'monthly'
            ? `Monthly Financial Report — ${latestMonth}`
            : reportTab === 'annual'
            ? `Annual Cash Flow Report — ${activeYear}`
            : reportTab === 'budget'
            ? `Budget Variance Report — ${latestMonth}`
            : reportTab === 'net-worth'
            ? 'Personal Balance Sheet & Net Worth Statement'
            : reportTab === 'portfolio'
            ? `Hypothetical Portfolio Simulation Report — ${store.portfolios[0]?.name ?? ''}`
            : `Loan Amortization Report — ${store.loans[0]?.name ?? ''}`
        }
        subtitle={`Generated locally on ${new Date().toISOString().slice(0, 10)} · Currency: ${prefs.currencyCode}${
          prefs.isSampleDataActive ? ' · Contains clearly labeled sample dataset' : ''
        }`}
      >
        {(reportTab === 'monthly' || reportTab === 'annual') && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Total Income</p>
                <p className="font-mono text-base font-semibold text-[#2F6441] mt-1">
                  {fmt(reportTab === 'monthly' ? monthTotals.totalIncome : yearTotals.totalIncome)}
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Total Expenses</p>
                <p className="font-mono text-base font-semibold text-[#29243A] mt-1">
                  {fmt(reportTab === 'monthly' ? monthTotals.totalExpenses : yearTotals.totalExpenses)}
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Net Cash Flow</p>
                <p className="font-mono text-base font-semibold text-[#6D4CC3] mt-1">
                  {fmt(reportTab === 'monthly' ? monthTotals.netCashFlow : yearTotals.netCashFlow)}
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Savings Rate</p>
                <p className="font-mono text-base font-semibold text-[#29243A] mt-1">
                  {(reportTab === 'monthly' ? monthTotals.savingsRatePct : yearTotals.savingsRatePct).toFixed(1)}%
                </p>
              </div>
            </div>

