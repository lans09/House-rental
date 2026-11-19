'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';

interface LatestProperty {
  id: string;
  title: string;
  slug: string;
  purpose: string;
  priceText: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  sqm: number;
  power: string;
  image: string;
  images: string[];
  agent: {
    name: string;
    role: string;
    initials: string;
    whatsapp: string;
  };
}

const EASTERN_LATEST_PROPERTIES: LatestProperty[] = [
  {
    id: 'prop-enugu',
    title: 'Luxury 4-Bedroom Detached Duplex + BQ',
    slug: 'luxury-4-bed-duplex-independence-layout-enugu',
    purpose: 'FOR RENT',
    priceText: '₦5,500,000/yr',
    address: 'Plot 18, Independence Layout, Enugu',
    bedrooms: 4,
    bathrooms: 4,
    sqm: 280,
    power: '24/7 Gen + Solar',
    image: '/images/enugu-flagship-mansion.jpg',
    images: [
      '/images/enugu-flagship-mansion.jpg',
      '/images/hero-eastern-nigerian-mansion.jpg',
      '/images/onitsha-gra-luxury-duplex.jpg',
    ],
    agent: {
      name: 'Chief Emeka Eze & Partners',
      role: 'Direct Landlord Mandate (Enugu)',
      initials: 'EE',
      whatsapp: '2348030000000',
    },
  },
  {
    id: 'prop-awka',
    title: 'Contemporary 4-Bedroom Duplex with Carport',
    slug: 'contemporary-4-bed-duplex-ngozika-estate-awka',
    purpose: 'FOR SALE',
    priceText: '₦68,000,000',
    address: 'Ngozika Housing Estate, Phase 2, Awka',
    bedrooms: 4,
    bathrooms: 4,
    sqm: 240,
    power: 'Dedicated Transformer',
    image: '/images/awka-ngozika-duplex.jpg',
    images: [
      '/images/awka-ngozika-duplex.jpg',
      '/images/hero-eastern-nigerian-mansion.jpg',
      '/images/owerri-new-duplex.jpg',
    ],
    agent: {
      name: 'Engr. Nnamdi Okeke',
      role: 'Property Owner (Direct Title)',
      initials: 'NO',
      whatsapp: '2348030000000',
    },
  },
  {
    id: 'prop-owerri',
    title: 'Executive 3-Bedroom Serviced Apartment',
    slug: 'executive-3-bed-flat-new-owerri',
    purpose: 'FOR RENT',
    priceText: '₦2,800,000/yr',
    address: 'Area C, New Owerri, Imo State',
    bedrooms: 3,
    bathrooms: 3,
    sqm: 165,
    power: 'Estate Gen Backup',
    image: '/images/owerri-new-duplex.jpg',
    images: [
      '/images/owerri-new-duplex.jpg',
      '/images/enugu-flagship-mansion.jpg',
      '/images/awka-ngozika-duplex.jpg',
    ],
    agent: {
      name: 'Heartland Property Trustees Ltd',
      role: 'Institutional Mandate (Direct)',
      initials: 'HP',
      whatsapp: '2348030000000',
    },
  },
];

function LatestListingCard({ p }: { p: LatestProperty }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const images = p.images && p.images.length > 0 ? p.images : [p.image];
  const hasMultiple = images.length > 1;

  const nextImage = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIdx((prev) => (prev + 1) % images.length);
  };

  const prevImage = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  const jumpToImage = (idx: number, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIdx(idx);
  };

  // Touch swipe support
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const deltaX = touchStartX.current - touchEndX.current;
    if (deltaX > 35) {
      e.preventDefault();
      nextImage();
    } else if (deltaX < -35) {
      e.preventDefault();
      prevImage();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <div className="group bg-white rounded-3xl overflow-hidden border border-stone-200/90 hover:border-amber-500/40 hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
      <div>
        {/* Photo Container with Top Indicative Segmented Bar */}
        <div
          className="relative aspect-[16/11] w-full overflow-hidden bg-stone-100 select-none"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <Link href={`/properties/${p.slug}`} className="absolute inset-0 block w-full h-full">
            <img
              src={images[currentIdx]}
              alt={p.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </Link>

          {/* 1. Indicative Top Segmented Bar (▬ ▬ ▬ ▬) */}
          {hasMultiple && (
            <div
              className="absolute top-2 inset-x-3 z-20 flex items-center gap-1.5 pointer-events-auto"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => jumpToImage(idx, e)}
                  aria-label={`View photo ${idx + 1} of ${images.length}`}
                  className="relative flex-1 py-1 cursor-pointer focus:outline-none"
                >
                  <div
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === currentIdx
                        ? 'bg-white shadow-[0_1px_5px_rgba(0,0,0,0.8)] ring-1 ring-black/20'
                        : 'bg-white/40 hover:bg-white/80 backdrop-blur-xs'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}

          {/* 2. Top-left: Purpose badge */}
          <div className={`absolute left-3 ${hasMultiple ? 'top-6' : 'top-3'} z-10 pointer-events-none`}>
            <span className="text-[10px] font-mono tracking-wider uppercase px-2.5 py-1 rounded-full bg-obsidian-950/90 text-amber-400 backdrop-blur-md border border-amber-500/30 font-semibold">
              {p.purpose} • VERIFIED
            </span>
          </div>

          {/* 3. Top-right: Photo Counter Badge */}
          {hasMultiple && (
            <div className="absolute right-3 top-6 z-10 pointer-events-none">
              <span className="rounded-full bg-obsidian-950/85 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md shadow-sm border border-white/10 flex items-center gap-1">
                <svg className="w-3 h-3 text-white/90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <circle cx="12" cy="13" r="3" />
                </svg>
                <span>{currentIdx + 1}/{images.length}</span>
              </span>
            </div>
          )}

          {/* 4. Left & Right Navigation Chevron Controls */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={prevImage}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/45 hover:bg-black/85 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm shadow-md cursor-pointer active:scale-95"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                type="button"
                onClick={nextImage}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/45 hover:bg-black/85 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm shadow-md cursor-pointer active:scale-95"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}

          {/* 5. Bottom Overlay: Price & Mobile Swipe Cue */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
            {hasMultiple ? (
              <span className="sm:hidden text-[10px] font-medium text-white/90 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-full flex items-center gap-1">
                <span>Swipe</span>
                <span>⇄</span>
              </span>
            ) : <span />}

            <span className="text-sm font-bold font-mono px-3 py-1 rounded-xl bg-obsidian-950/90 text-white backdrop-blur-md border border-white/10">
              {p.priceText}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3">
          <Link href={`/properties/${p.slug}`} className="block group-hover:text-amber-600 transition-colors">
            <h3 className="font-serif font-bold text-lg text-obsidian-900 leading-snug line-clamp-1">
              {p.title}
            </h3>
          </Link>

          <p className="text-xs text-stone-500 font-mono tracking-tight truncate">
            {p.address}
          </p>

          {/* Clean Editorial Typographic Specs */}
          <div className="pt-3 border-t border-stone-100 text-xs font-mono text-stone-600 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-stone-800">{p.bedrooms} BEDS</span>
            <span className="text-stone-300">•</span>
            <span className="font-semibold text-stone-800">{p.bathrooms} BATHS</span>
            <span className="text-stone-300">•</span>
            <span className="font-semibold text-stone-800">{p.sqm} SQM</span>
            <span className="text-stone-300">•</span>
            <span className="text-stone-900 font-semibold">{p.power}</span>
          </div>
        </div>
      </div>

      {/* Custodian / Direct Owner Footer Row */}
      <div className="p-4 px-5 bg-stone-50/80 border-t border-stone-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-obsidian-900 text-amber-400 font-mono font-bold text-xs flex items-center justify-center border border-stone-300 shadow-sm shrink-0">
            {p.agent.initials}
          </div>
          <div className="leading-tight">
            <span className="text-xs font-bold text-obsidian-900 block">{p.agent.name}</span>
            <span className="text-[10px] text-stone-500 block font-mono">{p.agent.role}</span>
          </div>
        </div>

        {/* Action Link */}
        <div>
          <a
            href={`https://wa.me/${p.agent.whatsapp}?text=${encodeURIComponent(
              `Hello ${p.agent.name},\n\nI found your verified listing on MyRentNest and would like to schedule a free (₦0 fee) inspection:\n• Property: ${p.title}\n• Location: ${p.address}\n• Listed Rate: ${p.priceText}\n\nPlease let me know your earliest available viewing window. Thank you!`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center text-xs font-bold text-obsidian-900 hover:text-black transition-colors uppercase tracking-wider font-mono py-1.5 px-3 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-200"
          >
            Inquire Direct →
          </a>
        </div>
      </div>
    </div>
  );
}

export function LatestListingsGrid() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      {/* Title */}
      <div className="text-center space-y-2">
        <span className="text-[11px] font-mono tracking-[0.2em] text-amber-600 uppercase font-semibold">
          Freshly Inspected
        </span>
        <h2 className="text-3xl sm:text-4xl font-serif font-bold text-obsidian-900 tracking-tight">
          Latest Verified Homes for Rent and Sale
        </h2>
        <p className="text-xs sm:text-sm text-stone-500 max-w-xl mx-auto">
          Recently audited residences in Enugu, Awka, and Owerri with confirmed keys and locked owner rates
        </p>
      </div>

      {/* 3-Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {EASTERN_LATEST_PROPERTIES.map((p) => (
          <LatestListingCard key={p.id} p={p} />
        ))}
      </div>
    </section>
  );
}
