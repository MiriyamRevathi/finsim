import React, { useMemo, useRef, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import {
  EmptyState,
  Field,
  INPUT_CLS,
  MetricTile,
  Modal,
  Panel,
  PrimaryButton,
  SELECT_CLS,
  SecondaryButton,
} from '../components/ui/Primitives';
import { DEFAULT_CATEGORIES } from '../data/sampleData';
import { formatCurrency, formatDate, getMonthKey } from '../engine/core/decimal';
import {
  computeTransactionTotals,
  exportTransactionsToCsv,
  filterTransactions,
  parseTransactionsCsv,
  validateTransactionInput,
} from '../engine/transactions';
import { useFinSimStore } from '../store/useFinSimStore';
import type { Transaction, TransactionType } from '../types/finance';

export function TransactionsWorkspace() {
  const transactions = useFinSimStore((s) => s.transactions);
  const prefs = useFinSimStore((s) => s.preferences);
  const addTransaction = useFinSimStore((s) => s.addTransaction);
  const addTransactionsBulk = useFinSimStore((s) => s.addTransactionsBulk);
  const updateTransaction = useFinSimStore((s) => s.updateTransaction);
  const deleteTransaction = useFinSimStore((s) => s.deleteTransaction);

  const fmt = (v: number) => formatCurrency(v, prefs);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [formDate, setFormDate] = useState('2026-11-26');
  const [formType, setFormType] = useState<TransactionType>('expense');
  const [formCategory, setFormCategory] = useState('Groceries');
  const [formAmount, setFormAmount] = useState('');
  const [formMethod, setFormMethod] = useState('Debit Card');
  const [formTags, setFormTags] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');

  // CSV import feedback
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const uniqueCategories = useMemo(
    () =>
      Array.from(
        new Set([
          ...DEFAULT_CATEGORIES.income,
          ...DEFAULT_CATEGORIES.expense,
          ...prefs.customCategories,
          ...transactions.map((t) => t.category),
        ])
      ).sort(),
    [transactions, prefs.customCategories]
  );

  const uniqueMethods = useMemo(
    () => Array.from(new Set(transactions.map((t) => t.paymentMethod))).sort(),
    [transactions]
  );

  const uniqueMonths = useMemo(
    () => Array.from(new Set(transactions.map((t) => getMonthKey(t.date)))).sort((a, b) => b.localeCompare(a)),
    [transactions]
  );

  const filtered = useMemo(
    () =>
      filterTransactions(transactions, {
        search,
        type: typeFilter,
        category: categoryFilter,
        paymentMethod: methodFilter,
        monthKey: monthFilter,
      }),
    [transactions, search, typeFilter, categoryFilter, methodFilter, monthFilter]
  );

  const totals = useMemo(() => computeTransactionTotals(filtered), [filtered]);

  const openAddModal = () => {
    setEditingTx(null);
    setFormDate('2026-11-26');
    setFormType('expense');
    setFormCategory('Groceries');
    setFormAmount('');
    setFormMethod('Debit Card');
    setFormTags('');
    setFormNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setFormDate(tx.date);
    setFormType(tx.type);
    setFormCategory(tx.category);
    setFormAmount(String(tx.amount));
    setFormMethod(tx.paymentMethod);
    setFormTags(tx.tags.join(', '));
    setFormNotes(tx.notes);
    setFormError('');
    setModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Omit<Transaction, 'id'> = {
      date: formDate,
      type: formType,
      category: formCategory,
      amount: Number(formAmount),
      paymentMethod: formMethod,
      tags: formTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      notes: formNotes.trim(),
    };

    const errs = validateTransactionInput(payload);
    if (errs.length > 0) {
      setFormError(errs.join(' '));
      return;
    }

    if (editingTx) {
      updateTransaction(editingTx.id, payload);
    } else {
      addTransaction(payload);
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const csv = exportTransactionsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finsim-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = parseTransactionsCsv(text);
    if (res.valid.length > 0) {
      addTransactionsBulk(res.valid);
    }
    setImportFeedback(
      `Imported ${res.valid.length} valid transaction(s)${
        res.errors.length > 0 ? ` · Skipped ${res.errors.length} invalid row(s) (first error row ${res.errors[0].row}: ${res.errors[0].reason})` : '.'
      }`
    );
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Filtered KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile label="Filtered Income" value={fmt(totals.totalIncome)} tone="positive" />
        <MetricTile label="Filtered Expenses" value={fmt(totals.totalExpenses)} tone="neutral" />
        <MetricTile
          label="Net Cash Flow"
          value={fmt(totals.netCashFlow)}
          subtext={`Savings rate: ${totals.savingsRatePct.toFixed(1)}%`}
          tone={totals.netCashFlow >= 0 ? 'accent' : 'negative'}
        />
        <MetricTile
          label="Matching Entries"
          value={`${totals.count}`}
          subtext={`Out of ${transactions.length} total stored records`}
        />
      </div>

      {/* Filter & Actions Bar */}
      <Panel
        title="Transaction Ledger"
        subtitle="Full local transaction history with search, multi-facet filtering, CSV import and CSV export"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => void handleImportCsvFile(e)}
            />
            <SecondaryButton onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-3.5 h-3.5" /> Import CSV
            </SecondaryButton>
            <SecondaryButton onClick={handleExportCsv} disabled={filtered.length === 0}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </SecondaryButton>
            <PrimaryButton onClick={openAddModal}>
              <Plus className="w-3.5 h-3.5" /> Add Entry
            </PrimaryButton>
          </div>
        }
      >
        {importFeedback && (
          <div className="mb-4 px-3.5 py-2.5 bg-[#F5F0FF] border border-[#EAE4F3] rounded-lg text-xs text-[#29243A] flex items-center justify-between gap-4">
            <span>{importFeedback}</span>
            <button
              type="button"
              onClick={() => setImportFeedback(null)}
              className="text-[#6D4CC3] font-medium hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#81798F] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              className={`${INPUT_CLS} pl-8 text-xs`}
              placeholder="Search notes, tags, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter by type"
            className={`${SELECT_CLS} text-xs`}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
          >
            <option value="all">All Types</option>
            <option value="income">Income Only</option>
            <option value="expense">Expenses Only</option>
          </select>
          <select
            aria-label="Filter by category"
            className={`${SELECT_CLS} text-xs`}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {uniqueCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by payment method"
            className={`${SELECT_CLS} text-xs`}
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
          >
            <option value="all">All Payment Methods</option>
            {uniqueMethods.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by month"
            className={`${SELECT_CLS} text-xs font-mono`}
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
          >
            <option value="all">All Months</option>
            {uniqueMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Ledger Table */}
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAE4F3] text-[11px] font-medium text-[#81798F]">
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Type</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3">Notes & Tags</th>
                  <th className="py-2.5 pr-3">Payment Method</th>
                  <th className="py-2.5 pr-3 text-right">Amount</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4F3] text-xs">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-[#81798F] whitespace-nowrap">
                      {formatDate(tx.date, prefs.dateFormat)}
                    </td>
                    <td className="py-2.5 pr-3 capitalize whitespace-nowrap">
                      <span className={tx.type === 'income' ? 'text-[#2F6441] font-medium' : 'text-[#81798F]'}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-[#29243A] whitespace-nowrap">{tx.category}</td>
                    <td className="py-2.5 pr-3 text-[#564D68]">
                      <span>{tx.notes || '—'}</span>
                      {tx.tags.length > 0 && (
                        <span className="text-[#81798F] ml-2">· {tx.tags.join(' / ')}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-[#81798F] whitespace-nowrap">{tx.paymentMethod}</td>
                    <td
                      className={`py-2.5 pr-3 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                        tx.type === 'income' ? 'text-[#2F6441]' : 'text-[#29243A]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '−'}
                      {fmt(tx.amount)}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(tx)}
                        aria-label="Edit transaction"
                        className="p-1 text-[#81798F] hover:text-[#6D4CC3] cursor-pointer mr-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        aria-label="Delete transaction"
                        className="p-1 text-[#81798F] hover:text-[#9E3B4F] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No matching transactions"
            description="Adjust your filters or add a new income/expense entry. CSV imports accept columns: date, type, category, amount, paymentMethod, tags, notes."
            actionLabel="Add Transaction"
            onAction={openAddModal}
          />
        )}
      </Panel>

      {/* Add / Edit Transaction Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTx ? 'Edit Transaction' : 'New Transaction'}
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <select
                className={SELECT_CLS}
                value={formType}
                onChange={(e) => {
                  const next = e.target.value as TransactionType;
                  setFormType(next);
                  setFormCategory(next === 'income' ? DEFAULT_CATEGORIES.income[0] : DEFAULT_CATEGORIES.expense[0]);
                }}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </Field>
            <Field label="Date">
              <input
                type="date"
                className={`${INPUT_CLS} font-mono`}
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select
                className={SELECT_CLS}
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
              >
                {uniqueCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`Amount (${prefs.currencySymbol})`}>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className={`${INPUT_CLS} font-mono tabular-nums`}
                value={formAmount}
                onChange={(e) => setFormAmount(e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Payment Method">
              <input
                type="text"
                className={INPUT_CLS}
                value={formMethod}
                onChange={(e) => setFormMethod(e.target.value)}
              />
            </Field>
            <Field label="Tags (comma-separated)">
              <input
                type="text"
                className={INPUT_CLS}
                value={formTags}
                onChange={(e) => setFormTags(e.target.value)}
                placeholder="fixed, travel"
              />
            </Field>
          </div>

          <Field label="Notes">
            <input
              type="text"
              className={INPUT_CLS}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
            />
          </Field>

          {formError && <p className="text-xs text-[#9E3B4F]">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">{editingTx ? 'Save Changes' : 'Add Transaction'}</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
