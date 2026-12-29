import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Headphones,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  LogOut,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { FIREBASE_PROJECT_ID } from '../firebase';

export type PortalSurface = 'employee' | 'it';

export type AuthScreenState =
  | { kind: 'auth' }
  | { kind: 'verify-email'; user: User }
  | { kind: 'unregistered'; user: User }
  | { kind: 'disabled'; user: User }
  | { kind: 'it-restricted'; user: User };

interface EmailAuthScreenProps {
  portal: PortalSurface;
  state: AuthScreenState;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onCheckVerification: () => Promise<void>;
  onSwitchPortal: (target: PortalSurface) => void;
  onSignOut: () => Promise<void>;
}

type AuthTab = 'signin' | 'signup';

function getFriendlyAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid work email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/operation-not-allowed':
      return `Email/Password sign-in isn't enabled yet in Firebase Console for project "${FIREBASE_PROJECT_ID}". Enable it under Authentication → Sign-in method, or use Continue with Google.`;
    default:
      return error instanceof Error
        ? error.message
        : 'Authentication failed. Please try again.';
  }
}

export function EmailAuthScreen({
  portal,
  state,
  onEmailSignIn,
  onEmailSignUp,
  onGoogleSignIn,
  onPasswordReset,
  onResendVerification,
  onCheckVerification,
  onSwitchPortal,
  onSignOut,
}: EmailAuthScreenProps) {
  const isITPortal = portal === 'it';
  const [tab, setTab] = useState<AuthTab>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(
      () => setResendCooldown((prev) => prev - 1),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (tab === 'signup' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    setBusy(true);
    try {
      if (tab === 'signin') {
        await onEmailSignIn(trimmedEmail, password);
      } else {
        await onEmailSignUp(name.trim(), trimmedEmail, password);
      }
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async () => {
    setError('');
    setNotice('');
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter your work email above first to receive a reset link.');
      return;
    }
    setBusy(true);
    try {
      await onPasswordReset(trimmedEmail);
      setNotice(`Password reset link sent to ${trimmedEmail}.`);
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await onResendVerification();
      setNotice('A new verification link has been sent to your email inbox.');
      setResendCooldown(30);
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheck = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await onCheckVerification();
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {/* Brand header — visually distinct for Employee Portal vs IT Console */}
        <div
          className={
            isITPortal
              ? 'bg-slate-900 px-6 py-6 text-white'
              : 'border-b border-slate-100 bg-white px-6 py-6 text-slate-900'
          }
        >
          <div className="flex items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs ${
                isITPortal ? 'bg-indigo-500' : 'bg-indigo-600'
              }`}
            >
              {isITPortal ? (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Headphones className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h1
                className={`font-display text-lg font-bold tracking-tight ${
                  isITPortal ? 'text-white' : 'text-slate-900'
                }`}
              >
                {isITPortal ? 'IT Support Console' : 'HelpDesk Lite'}
              </h1>
              <p
                className={`text-xs ${
                  isITPortal ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {isITPortal
                  ? 'Authorized IT staff backend only'
                  : 'Employee Support Portal'}
              </p>
            </div>
          </div>
        </div>

        {/* Inbox Verification Required */}
        {state.kind === 'verify-email' && (
          <div className="space-y-4 p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Check your email inbox
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  We sent a verification link directly to{' '}
                  <strong className="font-semibold text-slate-900">
                    {state.user.email}
                  </strong>
                  . Click the link in your email to verify your identity before
                  entering the portal.
                </p>
              </div>
            </div>

            {notice && (
              <p className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                {notice}
              </p>
            )}
            {error && (
              <p
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                role="alert"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleCheck}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              I&apos;ve Verified My Email
            </button>

            <div className="flex items-center justify-between gap-2 pt-1 text-xs">
              <button
                type="button"
                disabled={busy || resendCooldown > 0}
                onClick={handleResend}
                className="font-medium text-indigo-600 hover:text-indigo-800 disabled:text-slate-400"
              >
                {resendCooldown > 0
                  ? `Resend link in ${resendCooldown}s`
                  : 'Resend verification email'}
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Use another email
              </button>
            </div>
          </div>
        )}

        {/* Unregistered or Disabled Directory Status */}
        {(state.kind === 'unregistered' || state.kind === 'disabled') && (
          <div className="space-y-4 p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {state.kind === 'disabled'
                    ? 'Access disabled'
                    : 'Not registered in directory'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Your email{' '}
                  <strong className="font-semibold text-slate-900">
                    {state.user.email}
                  </strong>{' '}
                  is verified,{' '}
                  {state.kind === 'disabled'
                    ? 'but your profile has been disabled by IT Support.'
                    : isITPortal
                      ? 'but it is not authorized as an IT Support agent.'
                      : 'but it has not been added to the company support directory yet. Please contact IT Support.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={handleCheck}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Check Again
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </button>
            </div>
            {isITPortal && (
              <div className="border-t border-slate-100 pt-3 text-center">
                <button
                  type="button"
                  onClick={() => onSwitchPortal('employee')}
                  className="text-xs font-medium text-slate-500 hover:text-indigo-600"
                >
                  ← Open Employee Portal instead
                </button>
              </div>
            )}
          </div>
        )}

        {/* IT Backend Access Restricted for Employees */}
        {state.kind === 'it-restricted' && (
          <div className="space-y-4 p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  IT Staff Access Only
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Your account{' '}
                  <strong className="font-semibold text-slate-900">
                    {state.user.email}
                  </strong>{' '}
                  is registered as an employee. Employees cannot access the IT
                  Support backend — please use the Employee Support Portal to
                  create tickets and track your own requests.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onSwitchPortal('employee')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Go to Employee Portal
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>
        )}

        {/* Sign In / Create Account */}
        {state.kind === 'auth' && (
          <div className="p-6">
            {/* Portal selector (unauthenticated screen only) */}
            <div className="mb-4">
              <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Choose portal
              </p>
              <div
                className="grid grid-cols-2 gap-2"
                role="group"
                aria-label="Choose portal"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSwitchPortal('employee');
                    setError('');
                    setNotice('');
                  }}
                  aria-pressed={!isITPortal}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    !isITPortal
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Headphones className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Employee Portal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSwitchPortal('it');
                    setError('');
                    setNotice('');
                  }}
                  aria-pressed={isITPortal}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isITPortal
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  IT Support
                </button>
              </div>
            </div>

            <div
              className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
              role="tablist"
              aria-label="Account access"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signin'}
                onClick={() => {
                  setTab('signin');
                  setError('');
                  setNotice('');
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  tab === 'signin'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signup'}
                onClick={() => {
                  setTab('signup');
                  setError('');
                  setNotice('');
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  tab === 'signup'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>

            <p className="mb-4 text-xs leading-relaxed text-slate-500">
              {tab === 'signin'
                ? isITPortal
                  ? 'Sign in with your authorized IT staff email to manage support tickets and directories.'
                  : 'Sign in with your work email to submit a support request and check updates on your own tickets.'
                : 'Register with your work email. A verification link will be sent directly to your inbox.'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              {tab === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="e.g. Hannah Patel"
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Work Email <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="name@company.com"
                    className="w-full rounded-lg border border-slate-200 py-2 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="text-xs font-medium text-slate-700"
                  >
                    Password <span className="text-red-500">*</span>
                  </label>
                  {tab === 'signin' && (
                    <button
                      type="button"
                      onClick={handleForgot}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={
                      tab === 'signin' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="At least 6 characters"
                    className="w-full rounded-lg border border-slate-200 py-2 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              {notice && (
                <p className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  {notice}
                </p>
              )}

              {error && (
                <p
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                  role="alert"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60"
              >
                {tab === 'signin'
                  ? 'Sign In'
                  : 'Create Account & Send Verification'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              <span>or</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              <ShieldCheck
                className="h-4 w-4 text-indigo-600"
                aria-hidden="true"
              />
              Continue with Google
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
