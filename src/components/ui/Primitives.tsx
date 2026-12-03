import React from 'react';
import { X } from 'lucide-react';

export const CHART_PALETTE = [
  '#7C3AED', // Electric violet
  '#D946EF', // Vibrant magenta
  '#10B981', // Vivid emerald
  '#F43F5E', // Coral rose
  '#F59E0B', // Marigold amber
  '#9333EA', // Royal purple
  '#EC4899', // Hot pink
  '#8B5CF6', // Bright iris
  '#FB7185', // Warm rose
];

export function Panel({
  children,
  className = '',
  title,
  subtitle,
  action,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <section className={`bg-white border border-[#E7DCFA] rounded-xl p-5 sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 mb-5 border-b border-[#E7DCFA]">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-base font-semibold text-[#1E1338] tracking-tight">
                {title}
              </h2>
            )}
            {subtitle && <p className="text-xs text-[#6B5B8A] mt-1">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function MetricTile({
  label,
  value,
  subtext,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  subtext?: string;
  tone?: 'neutral' | 'positive' | 'negative' | 'warning' | 'accent';
}) {
  const valueToneClass =
    tone === 'positive'
      ? 'text-[#047857]'
      : tone === 'negative'
      ? 'text-[#BE123C]'
      : tone === 'warning'
      ? 'text-[#B45309]'
      : tone === 'accent'
      ? 'text-[#7C3AED]'
      : 'text-[#1E1338]';

  return (
    <div className="bg-white border border-[#E7DCFA] rounded-xl p-4 sm:p-5">
      <p className="text-xs font-medium text-[#6B5B8A]">{label}</p>
      <p className={`font-mono tabular-nums text-xl sm:text-2xl font-semibold mt-1.5 tracking-tight ${valueToneClass}`}>
        {value}
      </p>
      {subtext && <p className="text-xs text-[#6B5B8A] mt-1.5 leading-relaxed">{subtext}</p>}
    </div>
  );
}

export function AssumptionNote({
  title = 'Model Assumptions & Scope',
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-[#F4EEFF] border border-[#E7DCFA] rounded-xl px-4 py-3.5 text-xs text-[#1E1338] leading-relaxed">
      <span className="font-semibold text-[#7C3AED]">{title}: </span>
      <span className="text-[#564873]">{children}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="py-10 px-6 text-center bg-[#FAF7FF] border border-dashed border-[#C4B5FD] rounded-xl">
      <p className="font-display text-sm font-semibold text-[#1E1338]">{title}</p>
      <p className="text-xs text-[#6B5B8A] mt-1.5 max-w-md mx-auto leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#7C3AED] hover:bg-[#6D28D9] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1E1338] bg-white hover:bg-[#F4EEFF] border border-[#E7DCFA] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
    >
      {children}
    </button>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="inline-flex items-center p-1 bg-[#F4EEFF] border border-[#E7DCFA] rounded-lg">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'bg-[#7C3AED] text-white'
                : 'text-[#6B5B8A] hover:text-[#1E1338]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <span className="text-xs font-medium text-[#1E1338]">{label}</span>
        {hint && <span className="text-[11px] font-mono tabular-nums text-[#6B5B8A]">{hint}</span>}
      </div>
      {children}
    </label>
  );
}

export const INPUT_CLS =
  'w-full px-3 py-2 text-sm bg-white border border-[#E7DCFA] rounded-lg text-[#1E1338] placeholder:text-[#9C8CB8] focus:border-[#7C3AED] focus:outline-none transition-colors';

export const SELECT_CLS =
  'w-full px-3 py-2 text-sm bg-white border border-[#E7DCFA] rounded-lg text-[#1E1338] focus:border-[#7C3AED] focus:outline-none transition-colors';

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29243A]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-[#EAE4F3] rounded-xl p-6 shadow-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-[#EAE4F3]">
          <h3 className="font-display text-base font-semibold text-[#29243A]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#81798F] hover:text-[#29243A] hover:bg-[#F5F0FF] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
