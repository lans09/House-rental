'use client';

import React, { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Property } from '@/types/database.types';

export interface CatalogueProperty {
  id: string;
  title: string;
  slug: string;
  state: string;
  lga?: string;
  area: string;
  bedrooms: number;
  bathrooms: number;
  toilets?: number;
  parking_spaces?: number;
  unit_info?: string;
  description?: string;
  rent_price: number;
  service_charge?: number;
  caution_fee?: number;
  legal_fee_pct?: number;
  total_upfront_estimate?: number;
  property_type: any;
  listing_type?: 'rent' | 'sale';
  is_verified?: boolean;
  is_featured?: boolean;
  cover_image_url?: string;
  images?: string[];
}

interface PropertyCardProps {
  property: CatalogueProperty | (Omit<Partial<Property>, 'property_type'> & {
    id: string;
    title: string;
    slug: string;
    state: string;
    lga?: string;
    area: string;
    bedrooms: number;
    bathrooms: number;
    toilets?: number;
    parking_spaces?: number;
    unit_info?: string;
    description?: string;
    rent_price: number;
    service_charge?: number;
    caution_fee?: number;
    legal_fee_pct?: number;
    total_upfront_estimate?: number;
    property_type: any;
    listing_type?: 'rent' | 'sale';
    is_verified?: boolean;
    is_featured?: boolean;
    cover_image_url?: string;
    images?: string[];
  });
}

export function PropertyCard({ property }: PropertyCardProps) {
  const [currentIdx, setCurrentIdx] = useState(0);

  const formatNaira = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Compile full image list without injecting unrelated stock house photos on empty dossiers
  const imageList: string[] = useMemo(() => {
    if (Array.isArray(property.images) && property.images.filter(Boolean).length > 0) {
      return property.images.filter(Boolean);
    }
    const anyProp = property as any;
    if (Array.isArray(anyProp.property_images) && anyProp.property_images.length > 0) {
      return anyProp.property_images.map((pi: any) => pi.image_url).filter(Boolean);
    }
    if (property.cover_image_url) {
      return [property.cover_image_url];
    }
    return [];
  }, [property]);

  const hasMultiple = imageList.length > 1;
  const currentImage = imageList[currentIdx] || imageList[0] || '';

  const nextImage = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIdx((prev) => (prev + 1) % imageList.length);
  };

  const prevImage = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIdx((prev) => (prev - 1 + imageList.length) % imageList.length);
  };

  const jumpToImage = (idx: number, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setCurrentIdx(idx);
  };

  // Touch swipe support for mobile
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
      // Swiped left -> next photo
      e.preventDefault();
      nextImage();
    } else if (deltaX < -35) {
      // Swiped right -> prev photo
      e.preventDefault();
      prevImage();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const isSale = property.listing_type === 'sale';
  const isFlatOrUnit =
    property.property_type === 'flat_apartment' ||
    property.property_type === 'self_contain' ||
    Boolean(property.unit_info);

  // Label for property type or unit status
  const getUnitTypeLabel = () => {
    if (property.unit_info) return property.unit_info;
    if (property.property_type === 'flat_apartment') return 'Flat / Apartment Unit';
    if (property.property_type === 'self_contain') return 'Self-Contained Unit';
    if (property.property_type === 'duplex') return 'Duplex / Terraced';
    if (property.property_type === 'detached_mansion') return 'Detached Mansion';
    if (property.property_type === 'land') return 'Verified Land Plot';
    return 'Residential Property';
  };

  // Parking display logic
  const getParkingLabel = () => {
    if (property.parking_spaces && property.parking_spaces > 0) {
      return `${property.parking_spaces} ${property.parking_spaces === 1 ? 'car park' : 'car parks'}`;
    }
    return isFlatOrUnit ? 'Allocated parking' : 'Gated compound parking';
  };

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-ink/10 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Property Image with Badges & Interactive Indicative Top Slider */}
      <div
        className="relative block aspect-[4/3] w-full overflow-hidden bg-paper-100 select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <Link
          href={`/properties/${property.slug}`}
          className="absolute inset-0 block w-full h-full"
        >
          {currentImage ? (
            <img
              src={currentImage}
              alt={`${property.title} in ${property.area}`}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center bg-paper-100 text-ink-600 px-4 text-center">
              <span className="text-xs font-semibold">Photos pending site verification</span>
              <span className="text-[11px] text-ink-500 mt-0.5">Tap to inspect dossier</span>
            </div>
          )}
        </Link>

        {/* 1. Indicative Top Segmented Indicator Bar (▬ ▬ ▬ ▬) */}
        {hasMultiple && (
          <div
            className="absolute top-2 inset-x-2.5 z-20 flex items-center gap-1.5 pointer-events-auto"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            {imageList.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => jumpToImage(idx, e)}
                aria-label={`Show photo ${idx + 1} of ${imageList.length}`}
                className="relative flex-1 py-1 group/bar cursor-pointer focus:outline-none"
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
        <span
          className={`absolute left-3 ${
            hasMultiple ? 'top-6 sm:top-7' : 'top-3'
          } rounded-full bg-white/95 px-3 py-1 text-[12px] sm:text-[13px] font-semibold text-ink shadow-sm backdrop-blur-sm pointer-events-none z-10`}
        >
          {isSale ? 'For sale' : 'For rent'}
        </span>

        {/* 3. Top-right: Photo counter badge with camera icon & Direct Mandate */}
        <div
          className={`absolute right-3 ${
            hasMultiple ? 'top-6 sm:top-7' : 'top-3'
          } flex items-center gap-1.5 pointer-events-none z-10`}
        >
          {hasMultiple && (
            <span className="rounded-full bg-ink/80 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md shadow-sm border border-white/10 flex items-center gap-1">
              <svg className="w-3 h-3 text-white/90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <circle cx="12" cy="13" r="3" />
              </svg>
              <span>{currentIdx + 1}/{imageList.length}</span>
            </span>
          )}

          {property.is_featured && (
            <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-medium text-amber-300 backdrop-blur-sm shadow-sm">
              Direct mandate
            </span>
          )}
        </div>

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

        {/* 5. Bottom overlay: Unit type indicator & Mobile Swipe Cue */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-10">
          <span className="rounded-md bg-ink/80 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
            {getUnitTypeLabel()}
          </span>

          {hasMultiple && (
            <span className="sm:hidden text-[10px] font-medium text-white/90 bg-black/50 backdrop-blur-sm px-2 py-0.5 rounded-full flex items-center gap-1">
              <span>Swipe</span>
              <span>⇄</span>
            </span>
          )}
        </div>
      </div>

      {/* Property Content */}
      <div className="p-4 sm:p-5 flex flex-1 flex-col justify-between">
        <div className="space-y-2">
          {/* Price line */}
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-serif text-xl sm:text-2xl text-ink tracking-tight font-normal">
              {formatNaira(property.rent_price)}{' '}
              {!isSale && (
                <span className="font-sans text-[13px] sm:text-[14px] text-ink-600 font-normal">
                  / year
                </span>
              )}
              {isSale && (
                <span className="font-sans text-[12px] sm:text-[13px] text-ink-600 font-normal">
                  outright
                </span>
              )}
            </p>
            {!isSale && property.total_upfront_estimate && (
              <span className="text-[12px] font-medium text-ink-600 tabular-nums">
                Move-in: {formatNaira(property.total_upfront_estimate)}
              </span>
            )}
          </div>
          {!isSale && (
            <p className="text-[11px] text-ink-600 tabular-nums">
              Service charge:{' '}
              <span className="font-medium text-ink">
                {property.service_charge && property.service_charge > 0
                  ? formatNaira(property.service_charge)
                  : '₦0'}
              </span>{' '}
              · Legal:{' '}
              <span className="font-medium text-ink">
                {property.legal_fee_pct ?? 10}%
              </span>
            </p>
          )}

          {/* Title */}
          <Link href={`/properties/${property.slug}`} className="block">
            <h3 className="text-[15px] sm:text-[16px] font-semibold text-ink group-hover:underline group-hover:decoration-amber-400 group-hover:underline-offset-4 line-clamp-1">
              {property.title}
            </h3>
          </Link>

          {/* Location Area & State */}
          <p className="text-[13px] sm:text-[14px] text-ink-600 truncate">
            {property.area}, {property.state}
          </p>

          {/* Optional Short Description */}
          {property.description && (
            <p className="text-[12px] sm:text-[13px] text-ink-600 line-clamp-2 leading-relaxed pt-0.5">
              {property.description.split('\n')[0]}
            </p>
          )}

          {/* Structured Key Specs Bar (Bedrooms, Bathrooms, Car Park) */}
          <div className="pt-2 flex flex-wrap items-center gap-2 text-[12px] font-medium text-ink-800">
            {/* Bedrooms */}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-paper-100 border border-ink/5">
              <svg className="h-3.5 w-3.5 text-ink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3" />
              </svg>
              <span>{property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} Bed`}</span>
            </span>

            {/* Bathrooms */}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-paper-100 border border-ink/5">
              <svg className="h-3.5 w-3.5 text-ink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>{property.bathrooms} Bath</span>
            </span>

            {/* Car Park / Parking */}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-paper-100 border border-ink/5">
              <svg className="h-3.5 w-3.5 text-ink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
              <span>{getParkingLabel()}</span>
            </span>
          </div>
        </div>

        {/* Verification Guarantee & View Action */}
        <div className="mt-4 pt-3 border-t border-ink/10 flex items-center justify-between">
          <p className="text-[12px] font-medium text-forest-700 flex items-center gap-1.5">
            <svg
              className="h-3.5 w-3.5 text-forest-700 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>Mandate &amp; title verified</span>
          </p>
          <Link
            href={`/properties/${property.slug}`}
            className="text-[12px] sm:text-[13px] font-semibold text-ink group-hover:text-amber-600 transition-colors"
          >
            Details →
          </Link>
        </div>
      </div>
    </article>
  );
}
