'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { HouseOneStore, CatalogueItem } from '@/lib/admin-store';
import { ALL_PROPERTIES, PropertyDetail } from '@/data/properties';

interface DisplayListing {
  slug: string;
  image: string;
  purpose: string;
  price: string;
  per: string;
  title: string;
  area: string;
  specs: string;
  verified: string;
}

function toDisplayFromPropertyDetail(p: PropertyDetail): DisplayListing {
  const isSale = p.listing_type === 'sale';
  return {
    slug: p.slug,
    image: p.images?.[0] || '/images/owerri-new-duplex.jpg',
    purpose: isSale ? 'For sale' : 'For rent',
    price: `₦${Number(p.rent_price || 0).toLocaleString('en-NG')}`,
    per: isSale ? '' : 'a year',
    title: p.title,
    area: `${p.area}, ${p.state}`,
    specs: `${p.bedrooms} bed · ${p.bathrooms} bath${
      p.parking_spaces ? ` · parking for ${p.parking_spaces}` : ''
    }`,
    verified: 'Verified & approved',
  };
}

function toDisplayFromCatalogue(item: CatalogueItem): DisplayListing {
  const isSale = item.purpose === 'sale';
  return {
    slug: item.slug,
    image: item.images?.[0] || '/images/owerri-new-duplex.jpg',
    purpose: isSale ? 'For sale' : 'For rent',
    price: `₦${Number(item.price || 0).toLocaleString('en-NG')}`,
    per: isSale ? '' : 'a year',
    title: item.title,
    area: `${item.area}, ${item.state}`,
    specs: `${item.bedrooms} bed · ${item.bathrooms} bath${
      item.powerSpecs?.meterType && item.powerSpecs.meterType !== 'Not specified'
        ? ` · ${item.powerSpecs.meterType}`
        : ''
    }`,
    verified: 'Verified & approved',
  };
}

const INITIAL_LISTINGS: DisplayListing[] = ALL_PROPERTIES.map(
  toDisplayFromPropertyDetail
);

export function HomeNewListings() {
  const [listings, setListings] = useState<DisplayListing[]>(INITIAL_LISTINGS);

  useEffect(() => {
    let active = true;

    const loadListings = async () => {
      const bySlug = new Map<string, DisplayListing>();

      // 1. Live published listings from local store (newest first)
      const localPublished = HouseOneStore.getCatalogue().filter(
        (item) => item.status === 'published'
      );
      for (const item of localPublished) {
        if (!bySlug.has(item.slug)) {
          bySlug.set(item.slug, toDisplayFromCatalogue(item));
        }
      }

      // 2. Live published listings from API / Supabase (if reachable)
      try {
        const res = await fetch('/api/properties');
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.properties)) {
            for (const raw of json.properties) {
              const status = String(raw.status || 'published').toLowerCase();
              if (status !== 'published' && status !== 'available') continue;
              const slug = String(raw.slug || '');
              if (!slug || bySlug.has(slug)) continue;
              const firstImg =
                raw.property_images?.[0]?.image_url ||
                raw.images?.[0] ||
                '/images/owerri-new-duplex.jpg';
              const isSale = raw.listing_type === 'sale';
              bySlug.set(slug, {
                slug,
                image: firstImg,
                purpose: isSale ? 'For sale' : 'For rent',
                price: `₦${Number(raw.rent_price || 0).toLocaleString('en-NG')}`,
                per: isSale ? '' : 'a year',
                title: String(raw.title || 'Verified Home'),
                area: `${raw.area || ''}${raw.state ? `, ${raw.state}` : ''}`.replace(/^,\s*/, ''),
                specs: `${raw.bedrooms || 1} bed · ${raw.bathrooms || 1} bath`,
                verified: 'Verified & approved',
              });
            }
          }
        }
      } catch {
        // Keep local + initial fallback cleanly
      }

      if (active && bySlug.size > 0) {
        setListings(Array.from(bySlug.values()).slice(0, 6));
      }
    };

    loadListings();
    const onStoreUpdate = () => {
      loadListings();
    };
    window.addEventListener('houseone-store-updated', onStoreUpdate);
    return () => {
      active = false;
      window.removeEventListener('houseone-store-updated', onStoreUpdate);
    };
  }, []);

  return (
    <div className="mt-8 sm:mt-10 grid gap-y-8 sm:gap-x-6 sm:gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {listings.map((l) => (
        <Link key={l.slug} href={`/properties/${l.slug}`} className="group block">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-paper-100 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={l.image}
              alt={`${l.title} in ${l.area}`}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[12px] sm:text-[13px] font-semibold text-ink shadow-sm">
              {l.purpose}
            </span>
          </div>
          <div className="mt-3.5 sm:mt-4">
            <p className="font-serif text-xl sm:text-2xl text-ink">
              {l.price}{' '}
              {l.per && (
                <span className="font-sans text-[13px] sm:text-[14px] text-ink-600">
                  {l.per}
                </span>
              )}
            </p>
            <p className="mt-1 text-[15px] sm:text-[16px] font-semibold text-ink group-hover:underline group-hover:decoration-amber-400 group-hover:underline-offset-4">
              {l.title}, {l.area}
            </p>
            <p className="mt-0.5 sm:mt-1 text-[13px] sm:text-[14px] text-ink-600">
              {l.specs}
            </p>
            <p className="mt-1.5 sm:mt-2 text-[12px] sm:text-[13px] font-medium text-forest-700">
              ✓ {l.verified}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}
