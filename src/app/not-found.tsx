import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="bg-paper min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-900 text-xs font-mono font-semibold uppercase tracking-wider">
          <span>Error 404</span>
          <span>·</span>
          <span>Catalogue Missing</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl text-ink tracking-tight font-bold">
          Page or listing not found.
        </h1>

        <p className="text-sm sm:text-base text-ink-600 leading-relaxed max-w-md mx-auto">
          The property mandate you are searching for may have been leased, moved to archives, or the URL address contains a typo.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/properties"
            className="px-6 py-3 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-semibold text-sm shadow-sm transition-all"
          >
            Explore Verified Homes →
          </Link>
          <Link
            href="/"
            className="px-6 py-3 rounded-xl border border-ink/15 hover:border-ink bg-white text-ink font-semibold text-sm transition-all"
          >
            Return to Homepage
          </Link>
        </div>

        <p className="text-xs text-ink-600 pt-4">
          Need assistance?{' '}
          <Link href="/support" className="text-amber-800 font-semibold underline decoration-amber-400">
            Contact MyRentNest Support
          </Link>
        </p>
      </div>
    </div>
  );
}

