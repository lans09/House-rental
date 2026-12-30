'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { UliLine } from '@/components/UliLine';
import { HouseOneStore, MemberRecord } from '@/lib/admin-store';
import { useAuth } from '@/context/AuthContext';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn } = useAuth();
  const redirectParam = searchParams.get('redirect');
  const resetSuccess = searchParams.get('reset') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showResetBox, setShowResetBox] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetSending, setResetSending] = useState(false);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetNotice(null);
    const targetEmail = (resetEmail || email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setResetNotice('Please enter a valid email address.');
      return;
    }
    setResetSending(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'forgot-password', email: targetEmail }),
      });
      const payload = await res.json();
      setResetNotice(
        payload.message ||
          'If an account matches this email, password reset instructions have been sent.'
      );
    } catch {
      setResetNotice('Unable to send reset request right now. Please try again.');
    }
    setResetSending(false);
  };

  const routeAfterSignIn = (member: MemberRecord) => {
    if (redirectParam) {
      router.push(redirectParam);
      return;
    }
    if (member.role === 'admin') {
      router.push('/admin');
    } else if (member.role === 'owner') {
      router.push('/list-property');
    } else {
      router.push('/properties');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMsg('Please enter your password (at least 6 characters).');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          email: normalizedEmail,
          password,
        }),
      });

      const payload = await res.json();

      if (res.ok && payload.success && payload.member) {
        const member: MemberRecord = payload.member;
        HouseOneStore.addOrUpdateMember(member);
        signIn(member);
        setSubmitting(false);
        routeAfterSignIn(member);
        return;
      }

      // Always reject failed sign-ins — never bypass password validation via localStorage cache
      setErrorMsg(payload.error || 'Invalid email or password. Please check your credentials.');
      setSubmitting(false);
    } catch {
      setErrorMsg('Unable to reach authentication service. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="container-x py-6 sm:py-16 lg:py-20">
      <div className="grid items-start gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
        {/* Left Editorial Column (Desktop above fold, Mobile cleanly beneath form) */}
        <div className="order-2 lg:order-1 space-y-5 lg:space-y-7">
          <div className="hidden lg:block">
            <h1 className="font-serif text-4xl leading-[1.06] tracking-[-0.02em] text-ink sm:text-5xl">
              Welcome back to{' '}
              <span className="italic underline decoration-amber-400 decoration-4 underline-offset-4">
                direct homes.
              </span>
            </h1>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-ink-600">
              Sign in with your registered email and password to manage property mandates, track viewing requests, or unlock verified landlord contacts.
            </p>
          </div>

          <div className="rounded-2xl lg:rounded-3xl bg-white/80 lg:bg-white border border-ink/10 p-5 sm:p-6 space-y-2 text-[13.5px] sm:text-[14px] text-ink-600">
            <p className="font-semibold text-ink">Zero viewing fees, always.</p>
            <p className="leading-relaxed">
              Every residence on MyRentNest lists direct owner rates alongside transparent service charge and legal fee breakdowns.
            </p>
          </div>
        </div>

        {/* Right Sign-In Card (First above fold on mobile) */}
        <div className="order-1 lg:order-2 rounded-[24px] sm:rounded-[28px] bg-white border border-ink/10 p-5 sm:p-10 lg:p-12 shadow-[0_20px_50px_-28px_rgba(22,20,15,0.16)]">
          <div className="border-b border-ink/10 pb-4 sm:pb-5">
            <p className="text-[11px] sm:text-[12px] font-mono uppercase tracking-wider text-forest-700 font-semibold">
              Sign in
            </p>
            <h2 className="mt-1 font-serif text-[26px] sm:text-3xl leading-[1.12] text-ink">
              Welcome back
            </h2>
            <p className="mt-1.5 text-[13px] text-ink-600 lg:hidden">
              Manage your listings, viewings, and saved homes.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 sm:mt-7 space-y-4 sm:space-y-5">
            {resetSuccess && (
              <div className="rounded-xl border border-forest-800/20 bg-forest-900/5 px-4 py-3 text-[13px] font-medium text-forest-900">
                Your password was updated. Sign in with your new password below.
              </div>
            )}
            <div>
              <label className="block text-[13px] font-semibold text-ink mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com"
                className="w-full px-4 py-3 bg-paper border border-ink/12 rounded-xl text-base sm:text-[15px] text-ink focus:outline-none focus:border-ink placeholder:text-ink-600/45"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[13px] font-semibold text-ink">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowResetBox((prev) => !prev);
                    if (!resetEmail && email) setResetEmail(email);
                  }}
                  className="text-[12px] font-semibold text-ink-600 hover:text-ink underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-4 py-3 bg-paper border border-ink/12 rounded-xl text-base sm:text-[15px] text-ink focus:outline-none focus:border-ink placeholder:text-ink-600/45"
              />
            </div>

            {showResetBox && (
              <div className="rounded-2xl bg-paper border border-ink/10 p-4 space-y-3">
                <p className="text-[12px] font-semibold text-ink">
                  Send password reset link
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="flex-1 px-3.5 py-2.5 bg-white border border-ink/15 rounded-xl text-[13px] text-ink focus:outline-none focus:border-ink"
                  />
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={resetSending}
                    className="px-4 py-2.5 rounded-xl bg-ink text-white text-[12px] font-semibold hover:bg-forest-900 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {resetSending ? 'Sending...' : 'Send reset email'}
                  </button>
                </div>
                {resetNotice && (
                  <p className="text-[12px] text-forest-800 font-medium">{resetNotice}</p>
                )}
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-[13px] text-ink">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-amber-400 px-6 py-4 text-[15px] font-semibold text-ink transition-colors hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign in →'}
            </button>
          </form>

          <UliLine
            id="uli-login-divider"
            className="my-7 block h-3 w-full text-ink/15"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-ink-600">
            <span>New to MyRentNest?</span>
            <Link
              href={`/register${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ''}`}
              className="font-semibold text-ink underline decoration-amber-400 decoration-2 underline-offset-4 hover:decoration-ink"
            >
              Create a free account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="bg-paper min-h-[85vh]">
      <Suspense
        fallback={
          <div className="container-x py-20 text-ink-600 font-serif text-lg">
            Loading sign in...
          </div>
        }
      >
        <LoginContent />
      </Suspense>
    </div>
  );
}
