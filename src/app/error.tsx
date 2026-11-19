'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // In production, log error to an error reporting service
    console.error('MyRentNest App Runtime Error:', error);
  }, [error]);

  return (
    <div className="bg-paper min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-mono font-semibold uppercase tracking-wider">
          <span>System Notice</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl text-ink tracking-tight font-bold">
          Something went wrong loading this view.
        </h1>

        <p className="text-sm text-ink-600 leading-relaxed max-w-md mx-auto">
          An unexpected error occurred while processing this request. Our system monitoring has been alerted.
        </p>

        {error.digest && (
          <p className="text-xs font-mono text-ink-600 bg-paper-100 p-2 rounded border border-ink/10 inline-block">
            Ref: {error.digest}
          </p>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-6 py-3 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-semibold text-sm shadow-sm transition-all cursor-pointer"
          >
            Try Again ⟳
          </button>
          <Link
            href="/"
            className="px-6 py-3 rounded-xl border border-ink/15 hover:border-ink bg-white text-ink font-semibold text-sm transition-all"
          >
            Go to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}

