import React from 'react';
import Link from 'next/link';

interface LogoProps {
  tone?: 'dark' | 'light';
  className?: string;
}

/**
 * MyRentNest mark: a deep forest sanctuary tile with an amber roof peak
 * cradling a protective architectural nest curve, paired with the editorial wordmark.
 */
export function Logo({ tone = 'dark', className = '' }: LogoProps) {
  const text = tone === 'dark' ? 'text-ink' : 'text-white';
  const nestColor = tone === 'dark' ? 'text-forest-700' : 'text-amber-300';

  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 group ${className}`}
      aria-label="MyRentNest home"
    >
      <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-forest-800 shadow-[0_2px_8px_rgba(15,61,46,0.22)] ring-1 ring-amber-400/35 transition-transform duration-200 group-hover:scale-[1.03]">
        <svg
          viewBox="0 0 36 36"
          className="h-[26px] w-[26px]"
          fill="none"
          aria-hidden="true"
        >
          {/* Architectural roof peak */}
          <path
            d="M7.5 16.5L18 8.5L28.5 16.5"
            stroke="#FBBF24"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Outer protective nest cradle */}
          <path
            d="M10 19.8C10 24.8 13.6 27.6 18 27.6C22.4 27.6 26 24.8 26 19.8"
            stroke="#FBFAF7"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Inner sanctuary hearth curve */}
          <path
            d="M13.5 20.2C14.1 22.8 15.9 24 18 24C20.1 24 21.9 22.8 22.5 20.2"
            stroke="#FBBF24"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className={`font-serif text-[22px] font-semibold tracking-tight ${text}`}>
        MyRent<span className={nestColor}>Nest</span>
      </span>
    </Link>
  );
}
