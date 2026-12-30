'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { UliLine } from '@/components/UliLine';
import { useAuth } from '@/context/AuthContext';
import { HouseOneStore } from '@/lib/admin-store';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const { user, signIn } = useAuth();

  const [status, setStatus] = useState<'verifying' | 'verified' | 'error' | 'idle'>(
    token ? 'verifying' : 'idle'
  );
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [resendEmail, setResendEmail] = useState(user?.email || '');
  const [resendSending, setResendSending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;

    fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify-email', token }),
    })
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok && data.success) {
          setStatus('verified');
          setVerifiedEmail(data.email || null);
          if (user && user.email.toLowerCase() === String(data.email || '').toLowerCase()) {
            const updated = { ...user, emailVerified: true };
            HouseOneStore.addOrUpdateMember(updated);
            signIn(updated);
          }
        } else {
          setStatus('error');
          setErrorMsg(
            data.error || 'This confirmation link is invalid or has expired.'
          );
        }
      })
      .catch(() => {
        if (!active) return;
        setStatus('error');
        setErrorMsg('Unable to verify your email right now. Please try again.');
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setResendNotice(null);
    const target = (resendEmail || user?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setResendNotice('Please enter a valid email address.');
      return;
    }
    setResendSending(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resend-verification',
          email: target,
          name: user?.firstName,
        }),
      });
      const payload = await res.json();
      setResendNotice(
        payload.message || 'Verification link sent. Please check your inbox.'
      );
    } catch {
      setResendNotice('Unable to resend link right now. Please try again.');
    }
    setResendSending(false);
  };

  return (
    <div className="container-x py-10 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-md space-y-6">
        <div className="space-y-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest-800">
            Email Verification
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl tracking-[-0.02em] text-ink">
            {status === 'verified'
              ? 'Email confirmed.'
              : status === 'verifying'
              ? 'Confirming your email…'
              : 'Confirm your email address.'}
          </h1>
          <p className="text-[14px] text-ink-600 leading-relaxed">
            {status === 'verified'
              ? verifiedEmail
                ? `${verifiedEmail} is now verified on MyRentNest.`
                : 'Your email address is now verified on MyRentNest.'
              : status === 'verifying'
              ? 'One moment while we validate your confirmation link.'
              : 'Request a fresh confirmation link below and check your inbox.'}
          </p>
        </div>

        <UliLine id="verify-email-line" />

        {status === 'verified' ? (
          <div className="space-y-3 pt-1">
            <Link
              href="/dashboard"
              className="inline-flex w-full items-center justify-center rounded-full bg-ink px-6 py-3.5 text-[14px] font-semibold text-white hover:bg-forest-900 transition-colors"
            >
              Open your dashboard →
            </Link>
            <Link
              href="/properties"
              className="inline-flex w-full items-center justify-center rounded-full border border-ink/15 bg-white px-6 py-3 text-[14px] font-semibold text-ink hover:bg-paper-100 transition-colors"
            >
              Explore verified homes
            </Link>
          </div>
        ) : status === 'verifying' ? (
          <div className="py-6 text-[14px] text-ink-600">
            Verifying your token…
          </div>
        ) : (
          <form onSubmit={handleResend} className="space-y-4 pt-1">
            {errorMsg && (
              <div className="rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-[13px] text-amber-950">
                {errorMsg}
              </div>
            )}
            {resendNotice && (
              <div className="rounded-2xl border border-forest-800/20 bg-forest-900/5 px-4 py-3 text-[13px] text-forest-900">
                {resendNotice}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="verify-email-input"
                className="block text-[13px] font-semibold text-ink"
              >
                Account email
              </label>
              <input
                id="verify-email-input"
                type="email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="name@email.com"
                required
                className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-[14px] text-ink placeholder:text-ink-400 focus:border-forest-800 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={resendSending}
              className="w-full rounded-full bg-ink px-6 py-3.5 text-[14px] font-semibold text-white hover:bg-forest-900 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {resendSending ? 'Sending link…' : 'Resend confirmation link →'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="container-x py-16 text-center text-[14px] text-ink-600">
          Loading email verification…
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
