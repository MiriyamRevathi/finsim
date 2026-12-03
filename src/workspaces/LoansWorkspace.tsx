import React, { useMemo, useState } from 'react';
import { Download, Save, Trash2 } from 'lucide-react';
import { BarComparisonChart, LineAreaChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
  PrimaryButton,
  SELECT_CLS,
  SecondaryButton,
} from '../components/ui/Primitives';
import { formatCurrency } from '../engine/core/decimal';
import { calculateLoanAmortization } from '../engine/loans';
import { useFinSimStore } from '../store/useFinSimStore';
import type { LoanType, RepaymentFrequency, SavedLoanModel } from '../types/finance';

export function LoansWorkspace() {
  const savedLoans = useFinSimStore((s) => s.loans);
  const saveLoanModel = useFinSimStore((s) => s.saveLoanModel);
  const deleteLoanModel = useFinSimStore((s) => s.deleteLoanModel);
  const prefs = useFinSimStore((s) => s.preferences);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const initialLoan: SavedLoanModel = savedLoans[0] ?? {
    id: '',
    name: '30-Year Fixed Home Mortgage',
    loanType: 'home',
    principal: 300000,
    annualRatePct: 6.25,
    termYears: 30,
    frequency: 'monthly',
    extraPeriodicPayment: 150,
    lumpSumPayment: 0,
    lumpSumPeriod: 12,
  };

  const [activeId, setActiveId] = useState<string>(initialLoan.id);
  const [name, setName] = useState(initialLoan.name);
  const [loanType, setLoanType] = useState<LoanType>(initialLoan.loanType);
  const [principal, setPrincipal] = useState(initialLoan.principal);
  const [annualRatePct, setAnnualRatePct] = useState(initialLoan.annualRatePct);
  const [termYears, setTermYears] = useState(initialLoan.termYears);
  const [frequency, setFrequency] = useState<RepaymentFrequency>(initialLoan.frequency);
  const [extraPeriodic, setExtraPeriodic] = useState(initialLoan.extraPeriodicPayment);
  const [lumpSum, setLumpSum] = useState(initialLoan.lumpSumPayment);
  const [lumpSumPeriod, setLumpSumPeriod] = useState(initialLoan.lumpSumPeriod);
  const [scheduleView, setScheduleView] = useState<'yearly' | 'periodic'>('yearly');

  const loadModel = (loan: SavedLoanModel) => {
    setActiveId(loan.id);
    setName(loan.name);
    setLoanType(loan.loanType);
    setPrincipal(loan.principal);
    setAnnualRatePct(loan.annualRatePct);
    setTermYears(loan.termYears);
    setFrequency(loan.frequency);
    setExtraPeriodic(loan.extraPeriodicPayment);
    setLumpSum(loan.lumpSumPayment);
    setLumpSumPeriod(loan.lumpSumPeriod);
  };

  const result = useMemo(
    () =>
      calculateLoanAmortization({
        principal: Math.max(0, principal),
        annualRatePct: Math.max(0, Math.min(50, annualRatePct)),
        termYears: Math.max(0.5, Math.min(50, termYears)),
        frequency,
        extraPeriodicPayment: Math.max(0, extraPeriodic),
        lumpSumPayment: Math.max(0, lumpSum),
        lumpSumPeriod: Math.max(1, lumpSumPeriod),
      }),
    [principal, annualRatePct, termYears, frequency, extraPeriodic, lumpSum, lumpSumPeriod]
  );

  // Aggregate schedule by year for clean annual chart & table view
  const yearlySummary = useMemo(() => {
    const map = new Map<
      number,
      { year: number; principal: number; interest: number; extra: number; endingBalance: number }
    >();
    for (const row of result.schedule) {
      const prev = map.get(row.year) ?? {
        year: row.year,
        principal: 0,
        interest: 0,
        extra: 0,
        endingBalance: row.endingBalance,
      };
      prev.principal += row.principalPaid;
      prev.interest += row.interestPaid;
      prev.extra += row.extraPayment;
      prev.endingBalance = row.endingBalance;
      map.set(row.year, prev);
    }
    return Array.from(map.values());
  }, [result.schedule]);

  const handleSaveLoan = () => {
    saveLoanModel({
      id: activeId || undefined,
      name: name.trim() || 'Custom Loan Model',
      loanType,
      principal,
      annualRatePct,
      termYears,
      frequency,
      extraPeriodicPayment: extraPeriodic,
      lumpSumPayment: lumpSum,
      lumpSumPeriod,
    });
  };

  const handleExportScheduleCsv = () => {
    const headers = [
      'period',
      'year',
      'beginningBalance',
      'totalPayment',
      'principalPaid',
      'interestPaid',
      'extraPayment',
      'endingBalance',
    ];
    const rows = result.schedule.map((r) =>
      [
        r.period,
        r.year,
        r.beginningBalance.toFixed(2),
        r.totalPayment.toFixed(2),
        r.principalPaid.toFixed(2),
        r.interestPaid.toFixed(2),
        r.extraPayment.toFixed(2),
        r.endingBalance.toFixed(2),
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finsim-amortization-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Saved Loan Models Bar */}
      {savedLoans.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {savedLoans.map((loan) => (
            <div key={loan.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => loadModel(loan)}
                className={`px-3 py-1.5 text-xs font-medium rounded-l-lg border transition-colors cursor-pointer ${
                  activeId === loan.id
                    ? 'bg-[#6D4CC3] text-white border-[#6D4CC3]'
                    : 'bg-white text-[#29243A] border-[#EAE4F3] hover:bg-[#F5F0FF]'
                }`}
              >
                {loan.name}
              </button>
              <button
                type="button"
                onClick={() => deleteLoanModel(loan.id)}
                aria-label={`Delete ${loan.name}`}
                className="px-2 py-1.5 bg-white border border-l-0 border-[#EAE4F3] rounded-r-lg text-[#81798F] hover:text-[#9E3B4F] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label={`Scheduled Installment (${frequency})`}
          value={fmt(result.periodicPayment)}
          subtext={extraPeriodic > 0 ? `With extra: ${fmt(result.periodicPayment + extraPeriodic)} / period` : result.formulaLabel}
          tone="accent"
        />
        <MetricTile
          label="Total Interest Paid"
          value={fmt(result.totalInterestActual)}
          subtext={`Baseline without extra: ${fmt(result.totalInterestScheduled)}`}
          tone="warning"
        />
        <MetricTile
          label="Total Repayment"
          value={fmt(result.totalRepaymentActual)}
          subtext={`${result.actualPeriods} payments (scheduled: ${result.scheduledPeriods})`}
        />
        <MetricTile
          label="Early Repayment Savings"
          value={fmt(result.interestSaved)}
          subtext={
            result.periodsSaved > 0
              ? `Saves ${result.periodsSaved} periods (${result.yearsSaved.toFixed(1)} years)`
              : 'Add extra periodic or lump-sum payment to model savings'
          }
          tone={result.interestSaved > 0 ? 'positive' : 'neutral'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Loan Inputs */}
        <Panel
          className="xl:col-span-4"
          title="Loan Specification"
          subtitle="Supports 0% interest loans, custom frequencies, and early principal prepayments"
          action={
            <SecondaryButton onClick={handleSaveLoan}>
              <Save className="w-3.5 h-3.5" /> Save Model
            </SecondaryButton>
          }
        >
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Loan Label">
                <input
                  type="text"
                  className={`${INPUT_CLS} text-xs`}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Loan Type">
                <select
                  className={`${SELECT_CLS} text-xs`}
                  value={loanType}
                  onChange={(e) => setLoanType(e.target.value as LoanType)}
                >
                  <option value="home">Home Loan</option>
                  <option value="car">Car Loan</option>
                  <option value="education">Education Loan</option>
                  <option value="personal">Personal Loan</option>
                  <option value="custom">Custom Loan</option>
                </select>
              </Field>
            </div>

            <Field label={`Loan Principal (${prefs.currencySymbol})`}>
              <input
                type="number"
                min="0"
                step="1000"
                className={`${INPUT_CLS} font-mono`}
                value={principal}
                onChange={(e) => setPrincipal(Math.max(0, Number(e.target.value) || 0))}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Annual Rate (% APR)">
                <input
                  type="number"
                  min="0"
                  max="45"
                  step="0.05"
                  className={`${INPUT_CLS} font-mono`}
                  value={annualRatePct}
                  onChange={(e) => setAnnualRatePct(Math.max(0, Number(e.target.value) || 0))}
                />
              </Field>
              <Field label="Term (Years)">
                <input
                  type="number"
                  min="0.5"
                  max="45"
                  step="0.5"
                  className={`${INPUT_CLS} font-mono`}
                  value={termYears}
                  onChange={(e) => setTermYears(Math.max(0.5, Number(e.target.value) || 1))}
                />
              </Field>
            </div>

            <Field label="Repayment Frequency">
              <select
                className={SELECT_CLS}
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RepaymentFrequency)}
              >
                <option value="monthly">Monthly (12 / year)</option>
                <option value="biweekly">Bi-Weekly (26 / year)</option>
                <option value="quarterly">Quarterly (4 / year)</option>
              </select>
            </Field>

            <div className="pt-3 border-t border-[#EAE4F3] space-y-3">
              <p className="text-xs font-semibold text-[#29243A]">Optional Extra Prepayments</p>
              <Field label={`Extra Per Payment (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="25"
                  className={`${INPUT_CLS} font-mono`}
                  value={extraPeriodic}
                  onChange={(e) => setExtraPeriodic(Math.max(0, Number(e.target.value) || 0))}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={`One-Time Lump Sum (${prefs.currencySymbol})`}>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    className={`${INPUT_CLS} font-mono`}
                    value={lumpSum}
                    onChange={(e) => setLumpSum(Math.max(0, Number(e.target.value) || 0))}
                  />
                </Field>
                <Field label="At Payment #">
                  <input
                    type="number"
                    min="1"
                    max={result.scheduledPeriods}
                    className={`${INPUT_CLS} font-mono`}
                    value={lumpSumPeriod}
                    onChange={(e) => setLumpSumPeriod(Math.max(1, Number(e.target.value) || 1))}
                  />
                </Field>
              </div>
            </div>
          </div>
        </Panel>

        {/* Principal vs Interest & Balance Charts */}
        <div className="xl:col-span-8 space-y-6">
          <Panel
            title="Annual Principal vs. Interest Breakdown"
            subtitle="Visualizes how payments shift from interest-heavy early years to principal-heavy later years"
          >
            <BarComparisonChart
              items={yearlySummary
                .filter((_, idx) => yearlySummary.length <= 15 || idx % Math.ceil(yearlySummary.length / 12) === 0 || idx === yearlySummary.length - 1)
                .map((y) => ({
                  label: `Y${y.year}`,
                  values: [
                    { name: 'Principal Paid', value: y.principal, color: '#7C3AED' },
                    { name: 'Interest Paid', value: y.interest, color: '#F43F5E' },
                  ],
                }))}
              formatY={(v) => fmt(v, true)}
            />
          </Panel>

          <Panel
            title="Remaining Principal Balance Curve"
            subtitle="Outstanding balance paydown across the loan lifecycle"
          >
            <LineAreaChart
              labels={['Y0', ...yearlySummary.map((y) => `Y${y.year}`)]}
              series={[
                {
                  id: 'bal',
                  label: 'Remaining Balance',
                  color: '#7C3AED',
                  values: [principal, ...yearlySummary.map((y) => y.endingBalance)],
                  fillArea: true,
                },
              ]}
              height={210}
              formatY={(v) => fmt(v, true)}
              formatTooltip={(v) => fmt(v)}
            />
          </Panel>
        </div>
      </div>

      {/* Amortization Schedule Table */}
      <Panel
        title="Amortization Schedule"
        subtitle={`${result.actualPeriods} total periods · Formula: ${result.formulaLabel}`}
        action={
          <div className="flex items-center gap-2">
            <SecondaryButton
              onClick={() => setScheduleView(scheduleView === 'yearly' ? 'periodic' : 'yearly')}
            >
              {scheduleView === 'yearly' ? 'Show Every Period' : 'Show Yearly Summary'}
            </SecondaryButton>
            <PrimaryButton onClick={handleExportScheduleCsv}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </PrimaryButton>
          </div>
        }
      >
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          {scheduleView === 'yearly' ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                  <th className="py-2 pr-3">Year</th>
                  <th className="py-2 pr-3 text-right">Principal Paid</th>
                  <th className="py-2 pr-3 text-right">Interest Paid</th>
                  <th className="py-2 pr-3 text-right">Extra Prepayments</th>
                  <th className="py-2 text-right">Ending Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3] font-mono tabular-nums">
                {yearlySummary.map((y) => (
                  <tr key={y.year} className="hover:bg-[#FAF8FF]">
                    <td className="py-2 pr-3 font-sans font-medium text-[#29243A]">Year {y.year}</td>
                    <td className="py-2 pr-3 text-right text-[#6D4CC3]">{fmt(y.principal)}</td>
                    <td className="py-2 pr-3 text-right text-[#9E3B4F]">{fmt(y.interest)}</td>
                    <td className="py-2 pr-3 text-right text-[#2F6441]">{fmt(y.extra)}</td>
                    <td className="py-2 text-right font-medium text-[#29243A]">{fmt(y.endingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3 text-right">Beginning Bal</th>
                  <th className="py-2 pr-3 text-right">Total Payment</th>
                  <th className="py-2 pr-3 text-right">Principal</th>
                  <th className="py-2 pr-3 text-right">Interest</th>
                  <th className="py-2 text-right">Ending Bal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3] font-mono tabular-nums">
                {result.schedule.map((row) => (
                  <tr key={row.period} className="hover:bg-[#FAF8FF]">
                    <td className="py-2 pr-3 text-[#81798F]">{row.period}</td>
                    <td className="py-2 pr-3 text-right">{fmt(row.beginningBalance)}</td>
                    <td className="py-2 pr-3 text-right font-medium">{fmt(row.totalPayment)}</td>
                    <td className="py-2 pr-3 text-right text-[#6D4CC3]">{fmt(row.principalPaid)}</td>
                    <td className="py-2 pr-3 text-right text-[#9E3B4F]">{fmt(row.interestPaid)}</td>
                    <td className="py-2 text-right font-medium">{fmt(row.endingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Panel>

      <AssumptionNote>
        Amortization assumes fixed periodic interest rate (annual rate divided by repayment periods per year) and standard rounding to 2 decimal places each period. Excludes lender origination fees, escrow, taxes, or prepayment penalties.
      </AssumptionNote>
    </div>
  );
}
