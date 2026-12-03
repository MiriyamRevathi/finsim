import Decimal from 'decimal.js';
import type { DateFormatOption, UserPreferences } from '../../types/finance';

// Configure global Decimal precision and rounding rule (banker-friendly half-up for money)
Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

export { Decimal };

/**
 * Safely converts a numeric input to a Decimal instance.
 * Throws or clamps on NaN / Infinity depending on strictness.
 */
export function d(value: Decimal.Value): Decimal {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new RangeError(`Invalid non-finite numeric value: ${value}`);
  }
  return new Decimal(value);
}

/**
 * Rounds a Decimal to standard currency precision (2 decimal places, ROUND_HALF_UP)
 * and returns a clean JS number for display/storage.
 */
export function roundMoney(value: Decimal.Value, decimals = 2): number {
  return d(value).toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP).toNumber();
}

/**
 * Rounds a percentage or ratio to specified decimal places.
 */
export function roundRate(value: Decimal.Value, decimals = 4): number {
  return d(value).toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP).toNumber();
}

/**
 * Validates that a numeric parameter is finite and within [min, max].
 */
export function assertRange(
  name: string,
  value: number,
  min: number,
  max: number
): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be a finite number.`);
  }
  if (value < min || value > max) {
    throw new RangeError(`${name} must be between ${min} and ${max} (received ${value}).`);
  }
}

export function formatCurrency(
  amount: number,
  prefs: Pick<UserPreferences, 'currencyCode' | 'currencySymbol' | 'locale'>,
  options?: { compact?: boolean; decimals?: number }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const decimals = options?.decimals ?? 2;
  const absVal = Math.abs(safeAmount);
  const sign = safeAmount < 0 ? '-' : '';

  if (options?.compact) {
    if (absVal >= 1_000_000_000) {
      return `${sign}${prefs.currencySymbol}${(absVal / 1_000_000_000).toFixed(2)}B`;
    }
    if (absVal >= 1_000_000) {
      return `${sign}${prefs.currencySymbol}${(absVal / 1_000_000).toFixed(2)}M`;
    }
    if (absVal >= 10_000) {
      return `${sign}${prefs.currencySymbol}${(absVal / 1_000).toFixed(1)}k`;
    }
  }

  try {
    const formatted = new Intl.NumberFormat(prefs.locale || 'en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(absVal);
    return `${sign}${prefs.currencySymbol}${formatted}`;
  } catch {
    return `${sign}${prefs.currencySymbol}${absVal.toFixed(decimals)}`;
  }
}

export function formatPercent(valuePct: number, decimals = 2): string {
  if (!Number.isFinite(valuePct)) return '0.00%';
  return `${valuePct.toFixed(decimals)}%`;
}

export function formatDate(isoDate: string, format: DateFormatOption): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, day] = parts;
  if (format === 'MM/DD/YYYY') return `${m}/${day}/${y}`;
  if (format === 'DD/MM/YYYY') return `${day}/${m}/${y}`;
  return `${y}-${m}-${day}`;
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function addMonthsToIso(isoDate: string, months: number): string {
  const parts = isoDate.split('-').map(Number);
  const year = parts[0] || 2026;
  const month = (parts[1] || 1) - 1;
  const day = parts[2] || 1;
  const target = new Date(Date.UTC(year, month + months, Math.min(day, 28)));
  const y = target.getUTCFullYear();
  const m = String(target.getUTCMonth() + 1).padStart(2, '0');
  const dy = String(target.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${dy}`;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 10)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
