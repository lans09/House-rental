'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ALL_PROPERTIES } from '@/data/properties';
import { HouseOneStore } from '@/lib/admin-store';

interface AddressSuggestion {
  label: string;
  subtitle: string;
  query: string;
}

const CORE_CORRIDORS: AddressSuggestion[] = [
  { label: 'Independence Layout, Enugu', subtitle: 'Enugu North LGA · Enugu', query: 'Independence Layout' },
  { label: 'New Haven, Enugu', subtitle: 'Enugu North LGA · Enugu', query: 'New Haven' },
  { label: 'GRA Enugu', subtitle: 'Enugu North LGA · Enugu', query: 'GRA Enugu' },
  { label: 'Trans-Ekulu, Enugu', subtitle: 'Enugu East LGA · Enugu', query: 'Trans-Ekulu' },
  { label: 'Ngozika Estate, Awka', subtitle: 'Awka South LGA · Anambra', query: 'Ngozika' },
  { label: 'Udoka Estate, Awka', subtitle: 'Awka South LGA · Anambra', query: 'Awka' },
  { label: 'GRA Onitsha', subtitle: 'Onitsha North LGA · Anambra', query: 'Onitsha' },
  { label: 'New Owerri', subtitle: 'Owerri Municipal LGA · Imo', query: 'Owerri' },
  { label: 'Ikenegbu Layout, Owerri', subtitle: 'Owerri Municipal LGA · Imo', query: 'Ikenegbu' },
  { label: 'Eziama / Aba GRA', subtitle: 'Aba North LGA · Abia', query: 'Aba' },
  { label: 'Okpanam Road, Asaba', subtitle: 'Oshimili South LGA · Delta', query: 'Asaba' },
  { label: 'New GRA, Port Harcourt', subtitle: 'Obio-Akpor LGA · Rivers', query: 'Port Harcourt' },
  { label: 'Peter Odili Road, PH', subtitle: 'Obio-Akpor LGA · Rivers', query: 'Peter Odili' },
  { label: 'Ewet Housing Estate, Uyo', subtitle: 'Uyo LGA · Akwa Ibom', query: 'Uyo' },
  { label: 'Lekki Phase 1, Lagos', subtitle: 'Eti-Osa LGA · Lagos', query: 'Lekki' },
  { label: 'Victoria Island, Lagos', subtitle: 'Eti-Osa LGA · Lagos', query: 'Victoria Island' },
  { label: 'Ikeja GRA, Lagos', subtitle: 'Ikeja LGA · Lagos', query: 'Ikeja' },
  { label: 'Yaba, Lagos', subtitle: 'Lagos Mainland LGA · Lagos', query: 'Yaba' },
  { label: 'Maitama & Wuse II, Abuja', subtitle: 'AMAC · FCT Abuja', query: 'Maitama' },
  { label: 'Gwarinpa & Lokogoma, Abuja', subtitle: 'AMAC · FCT Abuja', query: 'Abuja' },
];

export function HomeSearch() {
  const router = useRouter();
  const [mode, setMode] = useState<'rent' | 'sale'>('rent');
  const [where, setWhere] = useState('');
  const [type, setType] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const dynamicSuggestions = useMemo(() => {
    const map = new Map<string, AddressSuggestion>();

    for (const item of CORE_CORRIDORS) {
      map.set(item.label.toLowerCase(), item);
    }

    const published =
      typeof window !== 'undefined' ? HouseOneStore.getPublishedPropertyDetails() : [];
    const combined = [...published, ...ALL_PROPERTIES];

    for (const p of combined) {
      const areaKey = `${p.area}, ${p.state}`.toLowerCase();
      if (!map.has(areaKey)) {
        map.set(areaKey, {
          label: `${p.area}, ${p.state}`,
          subtitle: `${p.lga ? `${p.lga} · ` : ''}${p.state}`,
          query: p.area,
        });
      }
      if (p.street_address) {
        const streetKey = `${p.street_address} (${p.area})`.toLowerCase();
        if (!map.has(streetKey)) {
          map.set(streetKey, {
            label: p.street_address,
            subtitle: `${p.area}, ${p.state}`,
            query: p.street_address,
          });
        }
      }
      if (p.landmark) {
        const lmKey = p.landmark.toLowerCase();
        if (!map.has(lmKey)) {
          map.set(lmKey, {
            label: p.landmark,
            subtitle: `Landmark · ${p.area}, ${p.state}`,
            query: p.landmark,
          });
        }
      }
    }

    return Array.from(map.values());
  }, []);

  const suggestions = useMemo(() => {
    const q = where.trim().toLowerCase();
    if (!q) return dynamicSuggestions.slice(0, 10);
    return dynamicSuggestions
      .filter(
        (s) =>
          s.label.toLowerCase().includes(q) ||
          s.subtitle.toLowerCase().includes(q) ||
          s.query.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [where, dynamicSuggestions]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('purpose', mode);
    if (where.trim()) params.set('q', where.trim());
    if (type) params.set('type', type);
    setOpen(false);
    router.push(`/properties?${params.toString()}`);
  };

  return (
    <div ref={wrapRef} className="relative w-full max-w-4xl">
      {/* Purpose Mode Pills */}
      <div className="mb-2.5 flex items-center gap-2">
        {[
          { id: 'rent' as const, label: 'Rent a home' },
          { id: 'sale' as const, label: 'Buy property' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
              mode === item.id
                ? 'bg-ink text-white shadow-sm'
                : 'bg-white/80 text-ink-600 border border-ink/10 hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Dock */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-2xl border border-ink/12 bg-white p-2 shadow-[0_22px_60px_-26px_rgba(22,20,15,0.22)]"
      >
        {/* Broad Address / Street / Estate / Landmark / LGA Input */}
        <label className="relative flex-1 min-w-0 px-3.5 py-2 cursor-text">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-600">
            Location, street, landmark, or LGA
          </span>
          <div className="mt-0.5 flex items-center gap-2">
            <input
              type="text"
              value={where}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setWhere(e.target.value);
                setOpen(true);
              }}
              placeholder="Search any street, estate, LGA, landmark, or city..."
              aria-label="Search any street, estate, LGA, landmark, or city"
              className="w-full bg-transparent text-[15px] sm:text-[16px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-600/55 focus:outline-none"
            />
            {where.trim() !== '' && (
              <button
                type="button"
                onClick={() => setWhere('')}
                aria-label="Clear location"
                className="text-xs text-ink-600 hover:text-ink px-1.5 py-0.5 rounded hover:bg-paper-100 cursor-pointer shrink-0"
              >
                ×
              </button>
            )}
          </div>
        </label>

        <div className="hidden sm:block h-10 w-px bg-ink/10 shrink-0" />

        {/* Property Type */}
        <label className="relative sm:w-52 px-3.5 py-2 cursor-pointer border-t border-ink/10 sm:border-t-0">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-600">
            Property type
          </span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-0.5 w-full appearance-none bg-transparent pr-5 text-[15px] font-semibold text-ink focus:outline-none cursor-pointer"
          >
            <option value="">Any residence</option>
            <option value="flat_apartment">Flat / Apartment</option>
            <option value="duplex">Duplex / Terrace</option>
            <option value="detached_mansion">Detached Mansion</option>
            <option value="self_contain">Self-Contained</option>
            <option value="land">Verified Land</option>
          </select>
        </label>

        {/* Submit CTA */}
        <button
          type="submit"
          className="sm:shrink-0 rounded-xl bg-amber-400 hover:bg-amber-300 px-6 py-3.5 text-[15px] font-semibold text-ink transition-colors cursor-pointer flex items-center justify-center gap-2"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4 text-ink"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 105.64 5.64a7.5 7.5 0 0011.01 11.01z"
            />
          </svg>
          <span>Search homes</span>
        </button>
      </form>

      {/* Autocomplete Suggestions Dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 rounded-2xl border border-ink/12 bg-white p-2 shadow-xl max-h-80 overflow-y-auto">
          <div className="px-3 py-1.5 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-ink-600">
            <span>{where.trim() ? 'Matching streets, LGAs & landmarks' : 'Popular corridors & live listings'}</span>
            <span>Enter any custom address</span>
          </div>
          {suggestions.length > 0 ? (
            <ul className="divide-y divide-ink/5">
              {suggestions.map((s) => (
                <li key={`${s.label}-${s.subtitle}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setWhere(s.query);
                      setOpen(false);
                      const params = new URLSearchParams();
                      params.set('purpose', mode);
                      params.set('q', s.query);
                      if (type) params.set('type', type);
                      router.push(`/properties?${params.toString()}`);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-paper-100 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <span className="text-[14px] font-semibold text-ink truncate">{s.label}</span>
                    <span className="text-[12px] text-ink-600 shrink-0">{s.subtitle}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full text-left px-3 py-3 rounded-xl hover:bg-paper-100 text-[14px] font-medium text-ink cursor-pointer"
            >
              Search listings matching &ldquo;<span className="font-semibold">{where}</span>&rdquo; →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
