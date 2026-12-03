import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import {
  hasAnyLocalAccount,
  loginLocalAccount,
  registerLocalAccount,
  type AuthUser,
} from '../../storage/localAuth';
import { Field, INPUT_CLS, PrimaryButton, SegmentedControl } from '../ui/Primitives';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
  destinationLabel?: string;
}

export function AuthModal({
  open,
  onClose,
  onAuthenticated,
  destinationLabel,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    void hasAnyLocalAccount().then((exists) => {
      // If no local account has been registered on this browser yet, default cleanly to Create Account
      setMode(exists ? 'login' : 'register');
    });
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res =
        mode === 'register'
          ? await registerLocalAccount({ name, email, password })
          : await loginLocalAccount({ email, password });

      if (!res.ok || !res.user) {
        setError(res.error ?? 'Authentication failed.');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      onAuthenticated(res.user);
    } catch {
      setError('Unable to access local browser storage for sign-in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1338]/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to enter FinSim"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#E7DCFA] rounded-2xl p-6 sm:p-7 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#E7DCFA]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED] mb-1">
              <Lock className="w-3.5 h-3.5" />
              Sign in required to enter lab
            </div>
            <h2 className="font-display text-lg font-bold text-[#1E1338] tracking-tight">
              {mode === 'login' ? 'Sign in to FinSim' : 'Create your local FinSim profile'}
            </h2>
            {destinationLabel && (
              <p className="text-xs text-[#6B5B8A] mt-1">
                Continue to <span className="font-medium text-[#1E1338]">{destinationLabel}</span> after signing in.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="p-1.5 rounded-lg text-[#6B5B8A] hover:text-[#1E1338] hover:bg-[#F4EEFF] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-5">
          <SegmentedControl
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError('');
            }}
            options={[
              { value: 'login', label: 'Sign In' },
              { value: 'register', label: 'Create Account' },
            ]}
          />
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {mode === 'register' && (
            <Field label="Full Name">
              <input
                type="text"
                autoComplete="name"
                className={INPUT_CLS}
                placeholder="Alex Rivera"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
          )}

          <Field label="Email Address">
            <input
              type="email"
              autoComplete="email"
              className={INPUT_CLS}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>

          <Field label="Password" hint={mode === 'register' ? 'Min 8 characters' : undefined}>
            <input
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              className={INPUT_CLS}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={mode === 'register' ? 8 : 1}
              required
            />
          </Field>

          {mode === 'register' && (
            <Field label="Confirm Password">
              <input
                type="password"
                autoComplete="new-password"
                className={INPUT_CLS}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
              />
            </Field>
          )}

          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs text-[#BE123C]">
              {error}
            </div>
          )}

          <PrimaryButton type="submit" disabled={submitting} className="w-full py-2.5">
            {submitting
              ? 'Verifying...'
              : mode === 'login'
              ? 'Sign In & Enter FinSim'
              : 'Create Profile & Enter FinSim'}
          </PrimaryButton>
        </form>

        <div className="mt-5 pt-4 border-t border-[#E7DCFA] flex items-start gap-2 text-[11px] text-[#6B5B8A] leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
          <span>
            100% local privacy: credentials are salted and hashed with PBKDF2-SHA256 inside your browser’s IndexedDB. No cloud server or external account is used.
          </span>
        </div>
      </div>
    </div>
  );
}
