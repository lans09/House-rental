'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export function EmailVerificationPill({ className = '' }: { className?: string }) {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  if (!user || user.role === 'admin' || user.emailVerified !== false) {
    return null;
  }

  const handleResend = async () => {
    setSending(true);
    try {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resend-verification',
          email: user.email,
          name: user.firstName,
        }),
      });
      setSent(true);
    } catch {
      // ignore network flake
    }
    setSending(false);
  };

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2 rounded-full border border-amber-500/35 bg-amber-50/90 px-3.5 py-1.5 text-[12px] text-ink ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
      <span className="font-medium">
        {sent
          ? `Confirmation link sent to ${user.email}`
          : `Confirm your email (${user.email})`}
      </span>
      {!sent && (
        <button
          type="button"
          onClick={handleResend}
          disabled={sending}
          className="font-semibold text-forest-900 underline hover:text-ink disabled:opacity-50 cursor-pointer"
        >
          {sending ? 'Sending…' : 'Resend link →'}
        </button>
      )}
    </div>
  );
}
