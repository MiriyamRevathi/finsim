import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Calculator,
  Compass,
  CreditCard,
  FileSpreadsheet,
  GitCompare,
  Landmark,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  Plus,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../../data/sampleData';
import { validateTransactionInput } from '../../engine/transactions';
import { useFinSimStore } from '../../store/useFinSimStore';
import type { TransactionType, WorkspaceId } from '../../types/finance';
import { Field, INPUT_CLS, Modal, PrimaryButton, SELECT_CLS, SecondaryButton } from '../ui/Primitives';

interface NavItem {
  id: WorkspaceId;
  label: string;
  section: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  // Core Finance
  { id: 'dashboard', label: 'Home Dashboard', section: 'Core Finance', icon: LayoutDashboard },
  { id: 'budgets', label: 'Budget Manager', section: 'Core Finance', icon: Wallet },
  { id: 'transactions', label: 'Transactions', section: 'Core Finance', icon: ArrowLeftRight },
  { id: 'net-worth', label: 'Net Worth Tracker', section: 'Core Finance', icon: Landmark },
  { id: 'savings', label: 'Savings Goals', section: 'Core Finance', icon: Target },

  // Simulation Labs
  { id: 'investments', label: 'Investment Simulator', section: 'Simulation Labs', icon: TrendingUp },
  { id: 'compound-interest', label: 'Compound Interest Lab', section: 'Simulation Labs', icon: Calculator },
  { id: 'portfolio', label: 'Portfolio Simulator', section: 'Simulation Labs', icon: PieChart },
  { id: 'monte-carlo', label: 'Monte Carlo Lab', section: 'Simulation Labs', icon: Layers },

  // Credit & Long-Term Planning
  { id: 'loans', label: 'Loan & EMI Calculator', section: 'Planning & Debt', icon: Scale },
  { id: 'debt', label: 'Debt Studio', section: 'Planning & Debt', icon: CreditCard },
  { id: 'retirement', label: 'Retirement Lab', section: 'Planning & Debt', icon: Compass },
  { id: 'scenarios', label: 'Scenario Builder', section: 'Planning & Debt', icon: GitCompare },
  { id: 'inflation', label: 'Inflation Lab', section: 'Planning & Debt', icon: ShieldCheck },

  // Insights & Utilities
  { id: 'analytics', label: 'Financial Analytics', section: 'Reports & Lab', icon: BarChart3 },
  { id: 'education', label: 'Education Lab', section: 'Reports & Lab', icon: BookOpen },
  { id: 'reports', label: 'Reports & Export', section: 'Reports & Lab', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings & Data', section: 'Reports & Lab', icon: Settings },
];

const NAV_SECTIONS = ['Core Finance', 'Simulation Labs', 'Planning & Debt', 'Reports & Lab'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const activeWorkspace = useFinSimStore((s) => s.activeWorkspace);
  const currentUser = useFinSimStore((s) => s.currentUser);
  const signOut = useFinSimStore((s) => s.signOut);
  const setActiveWorkspace = useFinSimStore((s) => s.setActiveWorkspace);
  const preferences = useFinSimStore((s) => s.preferences);
  const quickTransactionOpen = useFinSimStore((s) => s.quickTransactionOpen);
  const setQuickTransactionOpen = useFinSimStore((s) => s.setQuickTransactionOpen);
  const addTransaction = useFinSimStore((s) => s.addTransaction);
  const resetToBlankWorkspace = useFinSimStore((s) => s.resetToBlankWorkspace);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Quick transaction modal state
  const [txDate, setTxDate] = useState('2026-11-26');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txCategory, setTxCategory] = useState('Groceries');
  const [txAmount, setTxAmount] = useState('');
  const [txMethod, setTxMethod] = useState('Debit Card');
  const [txNotes, setTxNotes] = useState('');
  const [txTags, setTxTags] = useState('');
  const [txError, setTxError] = useState('');

  const activeNav = NAV_ITEMS.find((n) => n.id === activeWorkspace) ?? NAV_ITEMS[0];
  const categoryOptions = [
    ...(txType === 'income' ? DEFAULT_CATEGORIES.income : DEFAULT_CATEGORIES.expense),
    ...preferences.customCategories,
  ];

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = {
      date: txDate,
      type: txType,
      category: txCategory,
      amount: Number(txAmount),
      paymentMethod: txMethod,
      notes: txNotes.trim(),
      tags: txTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };
    const errs = validateTransactionInput(candidate);
    if (errs.length > 0) {
      setTxError(errs.join(' '));
      return;
    }
    addTransaction(candidate);
    setTxAmount('');
    setTxNotes('');
    setTxTags('');
    setTxError('');
    setQuickTransactionOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-[#E7DCFA] flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setActiveWorkspace('dashboard');
            setMobileMenuOpen(false);
          }}
          className="font-display text-lg font-bold tracking-tight text-[#7C3AED] whitespace-nowrap cursor-pointer"
        >
          FinSim
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-[#6B5B8A] hover:text-[#1E1338]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary workspaces">
        {NAV_SECTIONS.map((section) => {
          const items = NAV_ITEMS.filter((i) => i.section === section);
          return (
            <div key={section}>
              <p className="px-2.5 mb-1.5 text-[11px] font-semibold text-[#6B5B8A] tracking-wide">
                {section}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = item.id === activeWorkspace;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveWorkspace(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors text-left whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-[#564873] hover:bg-[#F4EEFF] hover:text-[#1E1338]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#8B5CF6]'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="px-4 py-3.5 border-t border-[#E7DCFA] space-y-2.5">
        {currentUser && (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1E1338] truncate">{currentUser.name}</p>
              <p className="text-[11px] text-[#6B5B8A] truncate">{currentUser.email}</p>
            </div>
            <button
              type="button"
              onClick={signOut}
              title="Sign out to Landing Page"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#BE123C] bg-[#FFF1F2] hover:bg-[#FFE4E6] rounded-md transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-3 h-3" /> Sign Out
            </button>
          </div>
        )}
        <p className="text-[11px] text-[#6B5B8A] leading-relaxed">
          Local-first modeling lab · Educational estimates only.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF8FF] text-[#29243A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-[#EAE4F3] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#29243A]/40 flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white h-full border-r border-[#EAE4F3]"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean SaaS Top Bar: Breadcrumb on left, 1 primary CTA on right */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#EAE4F3] px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 rounded-lg text-[#29243A] hover:bg-[#F5F0FF]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-[#81798F] hidden sm:inline whitespace-nowrap">{activeNav.section}</span>
              <span className="text-[#CFC6DE] hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-[#29243A] truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <PrimaryButton onClick={() => setQuickTransactionOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Log Transaction
          </PrimaryButton>
        </header>

        {/* Transparent Sample Dataset Notice (only shown when sample dataset is active) */}
        {preferences.isSampleDataActive && (
          <div className="no-print bg-[#F5F0FF] border-b border-[#EAE4F3] px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#564D68]">
              <Sparkles className="w-3.5 h-3.5 text-[#6D4CC3] shrink-0" />
              <span>
                <strong className="font-semibold text-[#29243A]">Labeled Sample Dataset Active:</strong> Figures shown are illustrative local sample data (not live market quotes). Edit any entry or switch to a blank workspace.
              </span>
            </div>
            <button
              type="button"
              onClick={() => void resetToBlankWorkspace()}
              className="text-xs font-medium text-[#6D4CC3] hover:underline whitespace-nowrap cursor-pointer"
            >
              Start Blank Workspace
            </button>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Quick Log Transaction Modal */}
      <Modal
        open={quickTransactionOpen}
        onClose={() => setQuickTransactionOpen(false)}
        title="Log Income or Expense"
      >
        <form onSubmit={handleQuickSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <select
                className={SELECT_CLS}
                value={txType}
                onChange={(e) => {
                  const next = e.target.value as TransactionType;
                  setTxType(next);
                  setTxCategory(next === 'income' ? DEFAULT_CATEGORIES.income[0] : DEFAULT_CATEGORIES.expense[0]);
                }}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </Field>
            <Field label="Date">
              <input
                type="date"
                className={INPUT_CLS}
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select
                className={SELECT_CLS}
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
              >
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`Amount (${preferences.currencySymbol})`}>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className={`${INPUT_CLS} font-mono tabular-nums`}
                placeholder="0.00"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Payment Method">
              <select
                className={SELECT_CLS}
                value={txMethod}
                onChange={(e) => setTxMethod(e.target.value)}
              >
                <option value="Debit Card">Debit Card</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Direct Deposit">Direct Deposit</option>
                <option value="Auto-Pay">Auto-Pay</option>
                <option value="Cash">Cash</option>
              </select>
            </Field>
            <Field label="Tags (comma-separated)">
              <input
                type="text"
                className={INPUT_CLS}
                placeholder="fixed, food"
                value={txTags}
                onChange={(e) => setTxTags(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Notes">
            <input
              type="text"
              className={INPUT_CLS}
              placeholder="Optional description"
              value={txNotes}
              onChange={(e) => setTxNotes(e.target.value)}
            />
          </Field>

          {txError && <p className="text-xs text-[#9E3B4F]">{txError}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setQuickTransactionOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">Save Transaction</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
