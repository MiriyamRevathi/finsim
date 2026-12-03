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

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3">Notes</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4F3]">
                  {(reportTab === 'monthly' ? monthTx : yearTx).map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2 pr-3 font-mono text-[#81798F]">{tx.date}</td>
                      <td className="py-2 pr-3 font-medium text-[#29243A]">{tx.category}</td>
                      <td className="py-2 pr-3 text-[#564D68]">{tx.notes || '—'}</td>
                      <td
                        className={`py-2 text-right font-mono tabular-nums ${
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
          </div>
        )}

        {reportTab === 'budget' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3 text-right">Limit</th>
                  <th className="py-2 pr-3 text-right">Actual</th>
                  <th className="py-2 pr-3 text-right">Variance</th>
                  <th className="py-2 text-right">Utilization</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3] font-mono tabular-nums">
                {budgetReport.lines.map((l) => (
                  <tr key={l.budget.id}>
                    <td className="py-2 pr-3 font-sans font-medium text-[#29243A]">{l.budget.category}</td>
                    <td className="py-2 pr-3 font-sans capitalize text-[#81798F]">{l.budget.type}</td>
                    <td className="py-2 pr-3 text-right">{fmt(l.normalizedLimit)}</td>
                    <td className="py-2 pr-3 text-right">{fmt(l.actualAmount)}</td>
                    <td className="py-2 pr-3 text-right">{fmt(l.remaining)}</td>
                    <td className="py-2 text-right">{l.utilizationPct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportTab === 'net-worth' && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Total Assets</p>
                <p className="font-mono text-base font-semibold text-[#2F6441] mt-1">{fmt(netWorth.totalAssets)}</p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Total Liabilities</p>
                <p className="font-mono text-base font-semibold text-[#9E3B4F] mt-1">{fmt(netWorth.totalLiabilities)}</p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Estimated Net Worth</p>
                <p className="font-mono text-base font-semibold text-[#6D4CC3] mt-1">{fmt(netWorth.netWorth)}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div>
                <h3 className="font-display font-semibold text-[#29243A] mb-2">Assets</h3>
                <div className="divide-y divide-[#EAE4F3]">
                  {store.assets.map((a) => (
                    <div key={a.id} className="py-2 flex justify-between">
                      <span>{a.name} · <span className="text-[#81798F]">{a.valuationSource}</span></span>
                      <span className="font-mono">{fmt(a.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-display font-semibold text-[#29243A] mb-2">Liabilities</h3>
                <div className="divide-y divide-[#EAE4F3]">
                  {store.liabilities.map((l) => (
                    <div key={l.id} className="py-2 flex justify-between">
                      <span>{l.name} · <span className="text-[#81798F]">{l.interestRatePct}% APR</span></span>
                      <span className="font-mono">{fmt(l.balance)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {reportTab === 'portfolio' && store.portfolios[0] && portfolioReport && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Expected Return</p>
                <p className="font-mono text-base font-semibold text-[#6D4CC3] mt-1">
                  {formatPercent(portfolioReport.expectedAnnualReturnPct)}
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Annual Volatility</p>
                <p className="font-mono text-base font-semibold text-[#29243A] mt-1">
                  {formatPercent(portfolioReport.annualVolatilityPct)}
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Diversification Ratio</p>
                <p className="font-mono text-base font-semibold text-[#2F6441] mt-1">
                  {portfolioReport.diversificationRatio.toFixed(2)}×
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Projected ({store.portfolios[0].horizonYears}y)</p>
                <p className="font-mono text-base font-semibold text-[#29243A] mt-1">
                  {fmt(portfolioReport.projectedFinalRebalanced)}
                </p>
              </div>
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                  <th className="py-2 pr-3">Symbol</th>
                  <th className="py-2 pr-3">Asset</th>
                  <th className="py-2 pr-3 text-right">Weight</th>
                  <th className="py-2 pr-3 text-right">Assumed Return</th>
                  <th className="py-2 text-right">Volatility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3] font-mono tabular-nums">
                {store.portfolios[0].assets.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2 pr-3 font-semibold text-[#6D4CC3]">{a.symbol}</td>
                    <td className="py-2 pr-3 font-sans text-[#29243A]">{a.name}</td>
                    <td className="py-2 pr-3 text-right">{a.weightPct.toFixed(1)}%</td>
                    <td className="py-2 pr-3 text-right">{a.expectedReturnPct.toFixed(2)}%</td>
                    <td className="py-2 text-right">{a.volatilityPct.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportTab === 'loan' && store.loans[0] && loanReport && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Principal</p>
                <p className="font-mono text-base font-semibold text-[#29243A] mt-1">
                  {fmt(store.loans[0].principal)}
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Periodic EMI</p>
                <p className="font-mono text-base font-semibold text-[#6D4CC3] mt-1">
                  {fmt(loanReport.periodicPayment)}
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Total Interest</p>
                <p className="font-mono text-base font-semibold text-[#9E3B4F] mt-1">
                  {fmt(loanReport.totalInterestActual)}
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8FF] border border-[#EAE4F3] rounded-lg">
                <p className="text-[#81798F]">Interest Saved</p>
                <p className="font-mono text-base font-semibold text-[#2F6441] mt-1">
                  {fmt(loanReport.interestSaved)}
                </p>
              </div>
            </div>
            <p className="text-[#81798F]">
              Showing first 24 scheduled periods below. Click "Export Report CSV" above to download the full {loanReport.actualPeriods}-period schedule.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-[#EAE4F3] text-[11px] font-sans font-medium text-[#81798F]">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3 text-right">Payment</th>
                    <th className="py-2 pr-3 text-right">Principal</th>
                    <th className="py-2 pr-3 text-right">Interest</th>
                    <th className="py-2 text-right">Ending Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4F3]">
                  {loanReport.schedule.slice(0, 24).map((r) => (
                    <tr key={r.period}>
                      <td className="py-1.5 pr-3 text-[#81798F]">{r.period}</td>
                      <td className="py-1.5 pr-3 text-right">{fmt(r.totalPayment)}</td>
                      <td className="py-1.5 pr-3 text-right text-[#6D4CC3]">{fmt(r.principalPaid)}</td>
                      <td className="py-1.5 pr-3 text-right text-[#9E3B4F]">{fmt(r.interestPaid)}</td>
                      <td className="py-1.5 text-right">{fmt(r.endingBalance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Panel>

      <AssumptionNote title="Report Export">
        Reports are generated locally in your browser. Use Print Report for a clean printable layout or Full JSON Snapshot for a complete restorable backup of all IndexedDB workspaces.
      </AssumptionNote>
    </div>
  );
}
