import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  Field,
  INPUT_CLS,
  Modal,
  Panel,
  PrimaryButton,
  SELECT_CLS,
  SecondaryButton,
} from '../components/ui/Primitives';
import { CURRENCY_PRESETS } from '../data/sampleData';
import { useFinSimStore } from '../store/useFinSimStore';
import type { DateFormatOption } from '../types/finance';

export function SettingsWorkspace() {
  const prefs = useFinSimStore((s) => s.preferences);
  const lastSavedAt = useFinSimStore((s) => s.lastSavedAt);
  const updatePreferences = useFinSimStore((s) => s.updatePreferences);
  const addCustomCategory = useFinSimStore((s) => s.addCustomCategory);
  const exportSnapshot = useFinSimStore((s) => s.exportSnapshot);
  const importSnapshot = useFinSimStore((s) => s.importSnapshot);
  const loadSampleDataset = useFinSimStore((s) => s.loadSampleDataset);
  const resetToBlankWorkspace = useFinSimStore((s) => s.resetToBlankWorkspace);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [customCatInput, setCustomCatInput] = useState('');
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; message: string } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleCurrencyPreset = (code: string) => {
    const preset = CURRENCY_PRESETS.find((c) => c.code === code);
    if (preset) {
      updatePreferences({
        currencyCode: preset.code,
        currencySymbol: preset.symbol,
        locale: preset.locale,
      });
    }
  };

  const handleManualBackup = () => {
    const snap = exportSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finsim-local-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importSnapshot(parsed);
      if (res.ok) {
        setImportStatus({
          type: 'ok',
          message:
            res.warnings.length > 0
              ? `Backup imported with recovery notices: ${res.warnings.join(' ')}`
              : 'Backup JSON validated and restored successfully to local IndexedDB.',
        });
      } else {
        setImportStatus({ type: 'err', message: res.error ?? 'Invalid FinSim JSON structure.' });
      }
    } catch {
      setImportStatus({ type: 'err', message: 'Could not parse JSON file. Ensure it is a valid FinSim backup.' });
    }
    e.target.value = '';
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCatInput.trim()) return;
    addCustomCategory(customCatInput.trim());
    setCustomCatInput('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Currency & Formatting */}
        <Panel
          title="Currency, Date & Formatting"
          subtitle="Select a common currency preset or define custom currency symbols and locales"
        >
          <div className="space-y-4">
            <Field label="Currency Preset">
              <select
                className={SELECT_CLS}
                value={
                  CURRENCY_PRESETS.some((c) => c.code === prefs.currencyCode)
                    ? prefs.currencyCode
                    : 'CUSTOM'
                }
                onChange={(e) => {
                  if (e.target.value !== 'CUSTOM') handleCurrencyPreset(e.target.value);
                }}
              >
                {CURRENCY_PRESETS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol.trim()}) — {c.name}
                  </option>
                ))}
                <option value="CUSTOM">Custom Currency</option>
              </select>
            </Field>

            <div className="grid grid-cols-3 gap-3">
              <Field label="Currency Code">
                <input
                  type="text"
                  maxLength={6}
                  className={`${INPUT_CLS} font-mono uppercase`}
                  value={prefs.currencyCode}
                  onChange={(e) => updatePreferences({ currencyCode: e.target.value.toUpperCase() })}
                />
              </Field>
              <Field label="Symbol">
                <input
                  type="text"
                  maxLength={6}
                  className={`${INPUT_CLS} font-mono`}
                  value={prefs.currencySymbol}
                  onChange={(e) => updatePreferences({ currencySymbol: e.target.value })}
                />
              </Field>
              <Field label="Number Locale">
                <select
                  className={SELECT_CLS}
                  value={prefs.locale}
                  onChange={(e) => updatePreferences({ locale: e.target.value })}
                >
                  <option value="en-US">en-US (1,234.56)</option>
                  <option value="en-GB">en-GB (1,234.56)</option>
                  <option value="de-DE">de-DE (1.234,56)</option>
                  <option value="en-IN">en-IN (1,23,456.78)</option>
                  <option value="ja-JP">ja-JP (1,234)</option>
                </select>
              </Field>
            </div>

            <Field label="Date Display Format">
              <select
                className={SELECT_CLS}
                value={prefs.dateFormat}
                onChange={(e) => updatePreferences({ dateFormat: e.target.value as DateFormatOption })}
              >
                <option value="YYYY-MM-DD">ISO 8601 (2026-11-26)</option>
                <option value="MM/DD/YYYY">US Format (11/26/2026)</option>
                <option value="DD/MM/YYYY">International (26/11/2026)</option>
              </select>
            </Field>
          </div>
        </Panel>

        {/* Financial Defaults & Custom Categories */}
        <Panel
          title="Modeling Defaults & Custom Categories"
          subtitle="Default inflation, return assumptions, and personal transaction categories"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Default Inflation Assumption (%)">
                <input
                  type="number"
                  min="0"
                  max="20"
                  step="0.1"
                  className={`${INPUT_CLS} font-mono`}
                  value={prefs.defaultInflationPct}
                  onChange={(e) =>
                    updatePreferences({
                      defaultInflationPct: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </Field>
              <Field label="Default Expected Return (%)">
                <input
                  type="number"
                  min="0"
                  max="25"
                  step="0.2"
                  className={`${INPUT_CLS} font-mono`}
                  value={prefs.defaultExpectedReturnPct}
                  onChange={(e) =>
                    updatePreferences({
                      defaultExpectedReturnPct: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </Field>
            </div>

            <form onSubmit={handleAddCategory} className="pt-3 border-t border-[#EAE4F3]">
              <Field label="Add Custom Budget / Transaction Category">
                <div className="flex gap-2">
                  <input
                    type="text"
                    className={INPUT_CLS}
                    placeholder="e.g., Research Hardware, Childcare"
                    value={customCatInput}
                    onChange={(e) => setCustomCatInput(e.target.value)}
                  />
                  <PrimaryButton type="submit">Add</PrimaryButton>
                </div>
              </Field>
            </form>

            {prefs.customCategories.length > 0 && (
              <div className="text-xs text-[#564D68]">
                <span className="text-[#81798F]">Custom categories: </span>
                {prefs.customCategories.join(' · ')}
              </div>
            )}
          </div>
        </Panel>
      </div>

      {/* Local Storage, Backups & Reset */}
      <Panel
        title="Local IndexedDB Storage & Backups"
        subtitle={
          lastSavedAt
            ? `Autosaved locally in IndexedDB · Last write: ${lastSavedAt.replace('T', ' ').slice(0, 19)} UTC`
            : 'All personal financial data remains exclusively inside your browser.'
        }
      >
        <div className="space-y-4">
          {importStatus && (
            <div
              className={`px-4 py-3 rounded-lg border text-xs ${
                importStatus.type === 'ok'
                  ? 'bg-[#EDF7F0] border-[#86B995] text-[#2F6441]'
                  : 'bg-[#FCE7F3] border-[#DE8999] text-[#9E3B4F]'
              }`}
            >
              {importStatus.message}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton onClick={handleManualBackup}>
              <Download className="w-3.5 h-3.5" /> Download JSON Backup
            </PrimaryButton>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void handleImportFile(e)}
            />
            <SecondaryButton onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-3.5 h-3.5" /> Restore from JSON Backup
            </SecondaryButton>

            <SecondaryButton onClick={() => void loadSampleDataset()}>
              <RotateCcw className="w-3.5 h-3.5" /> Reload Sample Dataset
            </SecondaryButton>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#9E3B4F] bg-[#FCE7F3]/60 hover:bg-[#FCE7F3] border border-[#DE8999] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" /> Reset All Local Data
            </button>
          </div>
        </div>
      </Panel>

      {/* Confirmed Reset Modal */}
      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Confirm Local Data Reset"
      >
        <p className="text-sm text-[#564D68] leading-relaxed">
          This will permanently erase all locally saved transactions, budgets, assets, liabilities, goals, loans, portfolios, and scenarios from IndexedDB and switch to a blank workspace. Export a JSON backup first if you wish to keep a copy.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <SecondaryButton onClick={() => setConfirmResetOpen(false)}>Cancel</SecondaryButton>
          <button
            type="button"
            onClick={() => {
              void resetToBlankWorkspace();
              setConfirmResetOpen(false);
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-[#9E3B4F] hover:bg-[#822E3F] rounded-lg transition-colors cursor-pointer"
          >
            Yes, Erase & Start Blank
          </button>
        </div>
      </Modal>
    </div>
  );
}
