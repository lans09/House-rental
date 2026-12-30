'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { UliLine } from '@/components/UliLine';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetDone, setResetDone] = useState(false);
  const [updatedEmail, setUpdatedEmail] = useState<string | null>(null);

  // Fallback request-new-link state when token is missing or expired
  const [requestEmail, setRequestEmail] = useState('');
  const [requestSending, setRequestSending] = useState(false);
  const [requestNotice, setRequestNotice] = useState<string | null>(null);

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please check both fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset-password',
          token,
          newPassword,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.success) {
        setErrorMsg(
          payload.error || 'This reset link is invalid or expired. Please request a new one.'
        );
        setSubmitting(false);
        return;
      }
      setUpdatedEmail(payload.email || null);
      setResetDone(true);
    } catch {
      setErrorMsg('Unable to update password right now. Please try again.');
    }
    setSubmitting(false);
  };

  const handleRequestNewLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestNotice(null);
    const cleaned = requestEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setRequestNotice('Please enter a valid email address.');
      return;
    }
    setRequestSending(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'forgot-password', email: cleaned }),
      });
      const payload = await res.json();
      setRequestNotice(
        payload.message ||
          'If an account matches this email, password reset instructions have been sent.'
      );
    } catch {
      setRequestNotice('Unable to send reset link right now. Please try again.');
    }
    setRequestSending(false);
  };

  return (
    <div className="container-x py-10 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-md space-y-6">
        <div className="space-y-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest-800">
            Account Security
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl tracking-[-0.02em] text-ink">
            {resetDone
              ? 'Password updated.'
              : token
              ? 'Choose a new password.'
              : 'Reset your password.'}
          </h1>
          <p className="text-[14px] text-ink-600 leading-relaxed">
            {resetDone
              ? updatedEmail
                ? `Your password for ${updatedEmail} has been updated. You can sign in right away.`
                : 'Your password has been updated. You can sign in right away.'
              : token
              ? 'Enter a new password of at least 6 characters for your MyRentNest account.'
              : 'Enter the email address associated with your account and we will send a 1-hour reset link.'}
          </p>
        </div>

        <UliLine id="reset-password-line" />

        {resetDone ? (
          <div className="space-y-4 pt-2">
            <div className="rounded-2xl border border-forest-800/20 bg-forest-900/5 px-4 py-3.5 text-[13.5px] text-forest-900">
              A confirmation notice has been sent to your email address.
            </div>
            <Link
              href="/login?reset=1"
              className="inline-flex w-full items-center justify-center rounded-full bg-ink px-6 py-3.5 text-[14px] font-semibold text-white hover:bg-forest-900 transition-colors"
            >
              Sign in with new password →
            </Link>
          </div>
        ) : token ? (
          <form onSubmit={handleSetNewPassword} className="space-y-4 pt-1">
            {errorMsg && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800">
                {errorMsg}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="block text-[13px] font-semibold text-ink"
              >
                New password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 pr-16 text-[14px] text-ink placeholder:text-ink-400 focus:border-forest-800 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-ink-600 hover:text-ink cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-password"
                className="block text-[13px] font-semibold text-ink"
              >
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                required
                minLength={6}
                autoComplete="new-password"
                className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-[14px] text-ink placeholder:text-ink-400 focus:border-forest-800 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-ink px-6 py-3.5 text-[14px] font-semibold text-white hover:bg-forest-900 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? 'Updating password…' : 'Update password →'}
            </button>

            <div className="pt-2 text-center">
              <Link
                href="/reset-password"
                className="text-[13px] font-medium text-ink-600 hover:text-ink underline"
              >
                Need a fresh reset link?
              </Link>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRequestNewLink} className="space-y-4 pt-1">
            {requestNotice && (
              <div className="rounded-2xl border border-forest-800/20 bg-forest-900/5 px-4 py-3 text-[13px] text-forest-900">
                {requestNotice}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="reset-request-email"
                className="block text-[13px] font-semibold text-ink"
              >
                Account email
              </label>
              <input
                id="reset-request-email"
                type="email"
                value={requestEmail}
                onChange={(e) => setRequestEmail(e.target.value)}
                placeholder="name@email.com"
                required
                autoComplete="email"
                className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-[14px] text-ink placeholder:text-ink-400 focus:border-forest-800 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={requestSending}
              className="w-full rounded-full bg-ink px-6 py-3.5 text-[14px] font-semibold text-white hover:bg-forest-900 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {requestSending ? 'Sending link…' : 'Send reset link →'}
            </button>

            <div className="pt-2 text-center">
              <Link
                href="/login"
                className="text-[13px] font-medium text-ink-600 hover:text-ink underline"
              >
                ← Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="container-x py-16 text-center text-[14px] text-ink-600">
          Loading password reset…
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
