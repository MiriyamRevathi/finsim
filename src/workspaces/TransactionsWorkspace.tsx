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
