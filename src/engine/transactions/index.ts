import type { Transaction, TransactionType } from '../../types/finance';
import { d, generateId, getMonthKey, roundMoney } from '../core/decimal';

export interface TransactionTotals {
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  savingsRatePct: number;
  count: number;
}

export interface TransactionFilter {
  search?: string;
  type?: 'all' | TransactionType;
  category?: string;
  paymentMethod?: string;
  monthKey?: string; // YYYY-MM or 'all'
  startDate?: string;
  endDate?: string;
}

export function validateTransactionInput(input: Omit<Transaction, 'id'>): string[] {
  const errors: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.push('Date must be in YYYY-MM-DD format.');
  }
  if (input.type !== 'income' && input.type !== 'expense') {
    errors.push('Transaction type must be income or expense.');
  }
  if (!input.category.trim()) {
    errors.push('Category is required.');
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    errors.push('Amount must be greater than zero.');
  }
  return errors;
}

export function filterTransactions(
  transactions: Transaction[],
  filter: TransactionFilter
): Transaction[] {
  const q = (filter.search ?? '').trim().toLowerCase();
  return transactions
    .filter((tx) => {
      if (filter.type && filter.type !== 'all' && tx.type !== filter.type) return false;
      if (filter.category && filter.category !== 'all' && tx.category !== filter.category) return false;
      if (filter.paymentMethod && filter.paymentMethod !== 'all' && tx.paymentMethod !== filter.paymentMethod) {
        return false;
      }
      if (filter.monthKey && filter.monthKey !== 'all' && getMonthKey(tx.date) !== filter.monthKey) {
        return false;
      }
      if (filter.startDate && tx.date < filter.startDate) return false;
      if (filter.endDate && tx.date > filter.endDate) return false;
      if (q) {
        const hay = `${tx.category} ${tx.notes} ${tx.paymentMethod} ${tx.tags.join(' ')} ${tx.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function computeTransactionTotals(transactions: Transaction[]): TransactionTotals {
  let income = d(0);
  let expenses = d(0);

  for (const tx of transactions) {
    const amt = d(Math.abs(tx.amount));
    if (tx.type === 'income') {
      income = income.plus(amt);
    } else {
      expenses = expenses.plus(amt);
    }
  }

  const net = income.minus(expenses);
  const savingsRatePct = income.gt(0)
    ? roundMoney(net.div(income).times(100), 2)
    : 0;

  return {
    totalIncome: roundMoney(income),
    totalExpenses: roundMoney(expenses),
    netCashFlow: roundMoney(net),
    savingsRatePct,
    count: transactions.length,
  };
}

export function groupSpendingByCategory(transactions: Transaction[]): Array<{
  category: string;
  total: number;
  sharePct: number;
  count: number;
}> {
  const map = new Map<string, { total: ReturnType<typeof d>; count: number }>();
  let grandTotal = d(0);

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    const amt = d(Math.abs(tx.amount));
    grandTotal = grandTotal.plus(amt);
    const prev = map.get(tx.category) ?? { total: d(0), count: 0 };
    map.set(tx.category, { total: prev.total.plus(amt), count: prev.count + 1 });
  }

  return Array.from(map.entries())
    .map(([category, info]) => ({
      category,
      total: roundMoney(info.total),
      sharePct: grandTotal.gt(0) ? roundMoney(info.total.div(grandTotal).times(100), 2) : 0,
      count: info.count,
    }))
    .sort((a, b) => b.total - a.total);
