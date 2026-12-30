'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { HouseOneStore, CatalogueItem, UploadedFileRecord } from '@/lib/admin-store';
import { PhotoUploader, DocumentUploader } from '@/components/FileUploadZone';
import { DocumentViewerModal } from '@/components/DocumentViewerModal';
import { AmbientAlertPill } from '@/components/AmbientAlertPill';
import { pushInAppNotification } from '@/lib/notifications';

const NIGERIAN_STATES = [
  'Enugu',
  'Anambra',
  'Lagos',
  'Abuja (FCT)',
  'Rivers',
  'Imo',
  'Abia',
  'Delta',
  'Akwa Ibom',
  'Oyo',
  'Edo',
];

const RENTAL_CATEGORIES = [
  { label: '3-Bedroom Apartment (All Rooms En-Suite)', type: 'flat_apartment' as const },
  { label: '4-Bedroom Terraced Duplex with Domestic BQ', type: 'duplex' as const },
  { label: '2-Bedroom Serviced Flat', type: 'flat_apartment' as const },
  { label: '5-Bedroom Detached House + BQ + Gatehouse', type: 'detached_mansion' as const },
  { label: '1-Bedroom Mini Flat / Self-Contained', type: 'flat_apartment' as const },
  { label: '4-Bedroom Semi-Detached Duplex', type: 'duplex' as const },
  { label: 'Luxury Penthouse Suite', type: 'flat_apartment' as const },
];

const COMPOUND_TYPES = [
  { id: 'sole_tenant', label: 'Standalone Private Compound', sub: 'Sole tenant residence with dedicated gate' },
  { id: 'low_density', label: 'Low-Density Block (2 to 4 Flats)', sub: 'Quiet compound with only 2–4 families' },
  { id: 'serviced_court', label: 'Serviced Gated Court (6 to 8 Flats)', sub: 'Managed residential court with gatekeeper' },
];

const PREPAID_METERS = [
  { id: 'dedicated_prepaid', label: 'Dedicated Prepaid Meter', sub: 'Individual token meter for this apartment' },
  { id: 'shared_prepaid', label: 'Shared Compound Prepaid', sub: 'Sub-metered token recharge' },
  { id: 'direct_postpaid', label: 'Direct DisCo Line', sub: 'Standard distribution grid connection' },
];

const POWER_BACKUPS = [
  { id: 'gen_house', label: 'Generator shed with changeover switch installed' },
  { id: 'inverter_ready', label: 'Pre-wired for inverter and battery bank' },
  { id: 'solar_installed', label: 'Solar hybrid system installed' },
  { id: 'central_gen', label: 'Central estate generator (scheduled night hours)' },
  { id: 'grid_only', label: 'Grid power only' },
];

const WATER_SYSTEMS = [
  { id: 'treated_borehole', label: 'Treated Borehole with Filtration Plant', sub: 'Iron-removal / reverse osmosis; clear water' },
  { id: 'standard_borehole', label: 'Standard Industrial Borehole', sub: 'Groundwater with overhead GeePee storage' },
  { id: 'mains_tanker', label: 'State Water Board + Tanker Suction', sub: 'Mains pipe with ground storage tank' },
];

const ROAD_FLOOD_STATUSES = [
  { id: 'tarred_flood_free', label: 'Tarred road access · 100% Flood-Free elevation', sub: 'Clean approach with functional covered drainage' },
  { id: 'interlocked_estate', label: 'Interlocked estate streets', sub: 'Paved residential corridor' },
  { id: 'graded_road', label: 'Graded all-weather laterite road', sub: 'Motorable year-round' },
];

export default function ListPropertyPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'form' | 'ledger'>('form');
  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  // Section 01: Property & Location
  const [categoryIdx, setCategoryIdx] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [stateLoc, setStateLoc] = useState('Enugu');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [compoundType, setCompoundType] = useState('low_density');

  // Section 02: Nigerian Infrastructure (power defaults to Not specified)
  const [meterType, setMeterType] = useState('');
  const [discoBand, setDiscoBand] = useState('');
  const [powerBackup, setPowerBackup] = useState('');
  const [waterSystem, setWaterSystem] = useState('treated_borehole');
  const [roadFlood, setRoadFlood] = useState('tarred_flood_free');

  // Section 03: Annual Rent & Statutory Charges
  const [annualRentInput, setAnnualRentInput] = useState('4500000');
  const [serviceChargeInput, setServiceChargeInput] = useState('0');
  const [cautionFeeInput, setCautionFeeInput] = useState('0');
  const [legalFeePctInput, setLegalFeePctInput] = useState('10');

  // Section 04: Space & Visual Records (starts empty, no pre-loaded sample photos)
  const [bedrooms, setBedrooms] = useState('4');
  const [bathrooms, setBathrooms] = useState('4');
  const [fieldNotes, setFieldNotes] = useState('');
  const [videoTourUrl, setVideoTourUrl] = useState('');
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);

  // Section 05: Landlord Standing & Paperwork (starts empty, no hardcoded mandate/documents)
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerCapacity, setOwnerCapacity] = useState('Direct Property Owner');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerNin, setOwnerNin] = useState('');
  const [pledgeSigned, setPledgeSigned] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedFileRecord[]>([]);
  const [previewFile, setPreviewFile] = useState<UploadedFileRecord | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [showMobileSummary, setShowMobileSummary] = useState(false);

  // Restore draft on initial mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('houseone_listing_draft');
      if (saved) {
        const d = JSON.parse(saved);
        if (d.title) setTitle(d.title);
        if (d.stateLoc) setStateLoc(d.stateLoc);
        if (d.area) setArea(d.area);
        if (d.address) setAddress(d.address);
        if (d.landmark) setLandmark(d.landmark);
        if (typeof d.categoryIdx === 'number') setCategoryIdx(d.categoryIdx);
        if (d.compoundType) setCompoundType(d.compoundType);
        if (d.meterType) setMeterType(d.meterType);
        if (d.discoBand) setDiscoBand(d.discoBand);
        if (d.powerBackup) setPowerBackup(d.powerBackup);
        if (d.waterSystem) setWaterSystem(d.waterSystem);
        if (d.roadFlood) setRoadFlood(d.roadFlood);
        if (d.annualRentInput) setAnnualRentInput(d.annualRentInput);
        if (d.serviceChargeInput !== undefined) setServiceChargeInput(d.serviceChargeInput);
        if (d.cautionFeeInput !== undefined) setCautionFeeInput(d.cautionFeeInput);
        if (d.legalFeePctInput !== undefined) setLegalFeePctInput(d.legalFeePctInput);
        if (d.bedrooms) setBedrooms(d.bedrooms);
        if (d.bathrooms) setBathrooms(d.bathrooms);
        if (d.fieldNotes) setFieldNotes(d.fieldNotes);
        setDraftRestored(true);
      }
    } catch {
      // ignore
    }
  }, []);

  // Auto-save draft changes
  useEffect(() => {
    if (title || area || address || fieldNotes) {
      const draftData = {
        title,
        stateLoc,
        area,
        address,
        landmark,
        categoryIdx,
        compoundType,
        meterType,
        discoBand,
        powerBackup,
        waterSystem,
        roadFlood,
        annualRentInput,
        serviceChargeInput,
        cautionFeeInput,
        legalFeePctInput,
        bedrooms,
        bathrooms,
        fieldNotes,
      };
      localStorage.setItem('houseone_listing_draft', JSON.stringify(draftData));
    }
  }, [title, stateLoc, area, address, landmark, categoryIdx, compoundType, meterType, discoBand, powerBackup, waterSystem, roadFlood, annualRentInput, serviceChargeInput, cautionFeeInput, legalFeePctInput, bedrooms, bathrooms, fieldNotes]);

  const discardDraft = () => {
    localStorage.removeItem('houseone_listing_draft');
    setTitle('');
    setArea('');
    setAddress('');
    setLandmark('');
    setFieldNotes('');
    setDraftRestored(false);
  };

  // Sync store
  useEffect(() => {
    const sync = () => setCatalogue(HouseOneStore.getCatalogue());
    sync();
    window.addEventListener('houseone-store-updated', sync);
    return () => window.removeEventListener('houseone-store-updated', sync);
  }, []);

  useEffect(() => {
    if (user) {
      const fullName = `${user.firstName} ${user.lastName}`.trim();
      setOwnerName(user.businessName || fullName);
      if (user.email) setOwnerEmail(user.email);
      const capLabel =
        user.listerType === 'agent'
          ? 'Authorized Individual Agent'
          : user.listerType === 'caretaker'
            ? 'Family Caretaker / Representative'
            : 'Direct Property Owner';
      setOwnerCapacity(capLabel);
      setOwnerPhone(user.phone);
    }
  }, [user]);

  // Financial calculations
  const rentVal = Number(annualRentInput.replace(/\D/g, '')) || 0;
  const serviceChargeVal = Number(serviceChargeInput.replace(/\D/g, '')) || 0;
  const cautionFeeVal = Number(cautionFeeInput.replace(/\D/g, '')) || 0;
  const legalFeePctVal = Math.min(25, Math.max(0, Number(legalFeePctInput) || 0));
  const legalFeeVal = Math.round((rentVal * legalFeePctVal) / 100);
  const totalMoveInVal = rentVal + serviceChargeVal + cautionFeeVal + legalFeeVal;

  const mySubmissions = useMemo(() => {
    if (!user) return catalogue.filter((c) => c.purpose === 'rent').slice(0, 4);
    const fullName = `${user.firstName} ${user.lastName}`.trim().toLowerCase();
    const biz = (user.businessName || '').toLowerCase();
    const matched = catalogue.filter((c) => {
      const ownerLower = c.ownerName.toLowerCase();
      return (
        (user.email && c.ownerEmail?.toLowerCase() === user.email.toLowerCase()) ||
        ownerLower.includes(fullName) ||
        (biz && ownerLower.includes(biz)) ||
        ownerLower.includes(user.firstName.toLowerCase())
      );
    });
    return matched.length > 0 ? matched : catalogue.filter((c) => c.purpose === 'rent').slice(0, 4);
  }, [catalogue, user]);

  const handleListingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (uploadedPhotos.length < 3) {
      setSubmitError(
        `Please upload at least 3 clear photos of the property before submitting (${uploadedPhotos.length}/3 uploaded).`
      );
      return;
    }

    const cleanedNin = ownerNin.replace(/\D/g, '');
    if (cleanedNin.length !== 11) {
      setSubmitError(
        'Please enter a valid 11-digit National Identification Number (NIN) for lister identity verification.'
      );
      return;
    }

    if (uploadedDocs.length < 1) {
      setSubmitError(
        'Please attach at least 1 Mandate or Ownership Verification document before submitting.'
      );
      return;
    }

    const duplicate = HouseOneStore.findDuplicateCatalogueItem({
      state: stateLoc,
      area,
      address,
      bedrooms: Number(bedrooms) || 1,
    });
    if (duplicate) {
      setSubmitError(
        `Duplicate listing detected: "${duplicate.title}" is already listed at ${duplicate.address}, ${duplicate.area}. Duplicate listings are not permitted.`
      );
      return;
    }

    if (!pledgeSigned) {
      setSubmitError('You must accept the MyRentNest ₦0 Inspection Fee Policy to submit this rental.');
      return;
    }

    const currentCat = RENTAL_CATEGORIES[categoryIdx];
    const propertySlug = `${(title || currentCat.label)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${stateLoc.toLowerCase()}-${Date.now().toString().slice(-4)}`;

    const densityObj = COMPOUND_TYPES.find((d) => d.id === compoundType);
    const meterObj = PREPAID_METERS.find((m) => m.id === meterType);
    const waterObj = WATER_SYSTEMS.find((w) => w.id === waterSystem);
    const roadObj = ROAD_FLOOD_STATUSES.find((r) => r.id === roadFlood);
    const backupObj = POWER_BACKUPS.find((p) => p.id === powerBackup);

    const compiledAmenities = [
      meterObj?.label,
      waterObj?.label,
      roadObj?.label,
      discoBand || undefined,
      backupObj?.label,
      densityObj ? `Compound: ${densityObj.label}` : undefined,
    ].filter(Boolean) as string[];

    const infraSummary = [meterObj?.label, waterObj?.label, roadObj?.label]
      .filter(Boolean)
      .join(', ');

    const newItem: CatalogueItem = {
      id: `cat-${Date.now()}`,
      title: title.trim() || currentCat.label,
      slug: propertySlug,
      purpose: 'rent',
      propertyType: currentCat.type,
      propertyTypeLabel: currentCat.label,
      state: stateLoc,
      lga: area.trim() || 'Central',
      area: area.trim() || 'Central',
      address: address.trim() || 'Residential Axis',
      landmark: landmark.trim() || '',
      price: rentVal,
      serviceCharge: serviceChargeVal,
      cautionFee: cautionFeeVal,
      legalFeePct: legalFeePctVal,
      agencyFeePct: 0,
      bedrooms: Number(bedrooms) || 3,
      bathrooms: Number(bathrooms) || 3,
      toilets: Number(bathrooms) + 1,
      parkingSpaces: 2,
      sizeSqm: 250,
      unitInfo: densityObj?.label,
      description:
        fieldNotes.trim() ||
        (infraSummary
          ? `Verified residential rental in ${area.trim()}, ${stateLoc}. Outfitted with ${infraSummary}. Direct owner rate locked with zero viewing fees.`
          : `Verified residential rental in ${area.trim()}, ${stateLoc}. Direct owner rate locked with zero viewing fees.`),
      amenities: compiledAmenities,
      legalDocuments: uploadedDocs.map((d) => d.categoryLabel),
      attachedFiles: uploadedDocs,
      image: uploadedPhotos[0] || '',
      images: uploadedPhotos,
      ownerName: ownerName.trim() || (user ? `${user.firstName} ${user.lastName}`.trim() : 'Direct Property Owner'),
      ownerEmail: ownerEmail.trim().toLowerCase() || user?.email || undefined,
      ownerCapacity: ownerCapacity.trim() || 'Direct Property Owner',
      ownerNin: cleanedNin,
      ownerPhone: ownerPhone.trim() || user?.phone || '+234 803 000 0000',
      status: 'pending',
      featured: false,
      submittedAt: new Date().toISOString().slice(0, 10),
      compoundDensity: densityObj?.label,
      powerSpecs:
        meterObj || discoBand || backupObj
          ? {
            meterType: meterObj?.label || 'Not specified',
            band: discoBand || 'Not specified',
            backup: backupObj?.label || undefined,
          }
          : undefined,
      waterSpecs: waterObj
        ? { source: waterObj.label, treatment: waterObj.sub }
        : undefined,
      roadFloodSpecs: roadObj
        ? { roadAccess: roadObj.label, floodStatus: '100% Flood-Free' }
        : undefined,
      totalUpfrontEstimate: totalMoveInVal,
      videoTourUrl: videoTourUrl.trim() || undefined,
    };

    const next = [newItem, ...catalogue];
    setCatalogue(next);
    HouseOneStore.saveCatalogue(next);
    localStorage.removeItem('houseone_listing_draft');

    // Sync to Supabase cloud database and dispatch confirmation email
    fetch('/api/properties', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newItem),
    }).catch((err) => {
      console.warn('[Supabase Sync] Property submission recorded locally; sync failed:', err);
    });

    if (newItem.ownerEmail) {
      pushInAppNotification({
        recipientEmail: newItem.ownerEmail,
        recipientRole: 'owner',
        eventType: 'listing_submitted',
        category: 'listing',
        priority: 'normal',
        title: `Mandate queued: ${newItem.title}`,
        message: 'Compliance review typically finishes within 24–48 hours.',
        href: '/list-property',
        toast: {
          title: 'Submission receipt sent',
          message: `Confirmation dispatched to ${newItem.ownerEmail}.`,
          tone: 'success',
        },
      });
    } else {
      HouseOneStore.emitToast({
        title: 'Submission received',
        message: `"${newItem.title}" is now awaiting document audit.`,
        tone: 'success',
      });
    }

    pushInAppNotification({
      recipientEmail: '*',
      recipientRole: 'admin',
      eventType: 'compliance_new_listing',
      category: 'verification',
      priority: 'important',
      title: `New mandate awaiting audit: ${newItem.title}`,
      message: `${newItem.lga || newItem.area}, ${newItem.state} · Submitted by ${newItem.ownerName}.`,
      href: '/admin',
    });

    setSubmittedNotice(
      `"${newItem.title}" has been placed in the MyRentNest verification queue. Confirmation updates will be sent to ${newItem.ownerEmail || 'your contact email'} once compliance review is complete.`
    );
    setActiveTab('ledger');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="bg-paper min-h-screen text-ink pb-32">
      {/* Editorial Header */}
      <header className="border-b border-ink/10 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-800">
                Direct Owner Listing · ₦0 Fee
              </span>
              <h1 className="font-serif text-4xl sm:text-5xl leading-[1.06] tracking-[-0.02em] text-ink">
                List a Verified Property.
              </h1>
              <p className="text-sm sm:text-[15px] text-ink-600 leading-relaxed">
                Submit your property for document review and upfront pricing. MyRentNest publishes verified rentals with direct owner rates and zero inspection fees.
              </p>
            </div>

            {/* Tab Switcher */}
            <nav className="flex items-center gap-1 border-b border-ink/10 sm:border-0 shrink-0" aria-label="Views">
              <button
                type="button"
                onClick={() => setActiveTab('form')}
                className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all cursor-pointer ${activeTab === 'form'
                    ? 'border-ink text-ink'
                    : 'border-transparent text-ink-600 hover:text-ink'
                  }`}
              >
                New Listing
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ledger')}
                className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${activeTab === 'ledger'
                    ? 'border-ink text-ink'
                    : 'border-transparent text-ink-600 hover:text-ink'
                  }`}
              >
                <span>Submitted Rentals</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-paper-100 text-ink">
                  {mySubmissions.length}
                </span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <AmbientAlertPill categories={['verification', 'listing']} className="mb-6" />
        {draftRestored && (
          <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Unsaved draft restored</span>
              <span className="text-amber-700">· Your previously entered property details were recovered.</span>
            </div>
            <button
              type="button"
              onClick={discardDraft}
              className="text-amber-800 underline hover:text-amber-950 font-medium cursor-pointer"
            >
              Discard draft
            </button>
          </div>
        )}

        {submittedNotice && (
          <div className="mb-10 bg-forest-900 text-white p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Property Submitted for Review
              </span>
              <p className="text-sm font-medium">{submittedNotice}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/properties"
                className="px-4 py-2 rounded-lg bg-amber-400 text-ink text-xs font-semibold hover:bg-amber-300 transition-colors"
              >
                Browse Live Catalogue →
              </Link>
              <button
                type="button"
                onClick={() => setSubmittedNotice(null)}
                className="text-xs text-white/70 hover:text-white underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* ───────────── TAB 1: RENTAL MANDATE FORM ───────────── */}
        {activeTab === 'form' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* The Main Dossier Document */}
            <form onSubmit={handleListingSubmit} className="lg:col-span-8 space-y-14">
              {/* SECTION 01: PROPERTY & LOCATION */}
              <section className="space-y-6">
                <div className="border-b border-ink/10 pb-4">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-forest-800">
                    01 — Basics
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl leading-[1.12] tracking-[-0.02em] text-ink mt-1.5">
                    Property &amp; Location
                  </h2>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-ink-800 mb-1.5">
                      Rental category
                    </label>
                    <select
                      value={categoryIdx}
                      onChange={(e) => setCategoryIdx(Number(e.target.value))}
                      className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink cursor-pointer"
                    >
                      {RENTAL_CATEGORIES.map((cat, idx) => (
                        <option key={cat.label} value={idx}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-ink-800 mb-1.5">
                      Property headline
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. 4-Bedroom Serviced Terrace with Inverter & Domestic BQ"
                      className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink placeholder:text-ink-600/40"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        State
                      </label>
                      <select
                        value={stateLoc}
                        onChange={(e) => setStateLoc(e.target.value)}
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink cursor-pointer"
                      >
                        {NIGERIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        LGA
                      </label>
                      <input
                        type="text"
                        required
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        placeholder="e.g. Enugu North, Awka South, Owerri Municipal"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink placeholder:text-ink-600/40"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        Street address
                      </label>
                      <input
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="e.g. Plot 14 Valley Crescent"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink placeholder:text-ink-600/40"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        Nearest landmark <span className="text-ink-600 font-normal">(optional)</span>
                      </label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="e.g. 3 mins from Polo Park Mall / Nowas Petroleum"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink placeholder:text-ink-600/40"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-ink-800">
                        Compound density <span className="text-ink-600 font-normal">(optional)</span>
                      </label>
                      {compoundType && (
                        <button
                          type="button"
                          onClick={() => setCompoundType('')}
                          className="text-xs text-ink-600 hover:text-ink underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {COMPOUND_TYPES.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setCompoundType(compoundType === d.id ? '' : d.id)}
                          className={`p-4 text-left border rounded-xl transition-all cursor-pointer ${compoundType === d.id
                              ? 'border-ink bg-white shadow-sm ring-1 ring-ink'
                              : 'border-ink/15 bg-paper hover:border-ink/40'
                            }`}
                        >
                          <span className="text-sm font-semibold text-ink block">{d.label}</span>
                          <span className="text-xs text-ink-600 mt-1 block leading-tight">{d.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* SECTION 02: NIGERIAN INFRASTRUCTURE & ESSENTIAL UTILITIES */}
              <section className="space-y-6">
                <div className="border-b border-ink/10 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-forest-800">
                      02 — Utilities
                    </span>
                    <span className="text-[11px] font-medium text-ink-600">
                      · Optional (can be confirmed during viewing)
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl leading-[1.12] tracking-[-0.02em] text-ink mt-1.5">
                    Power, Water &amp; Road Access
                  </h2>
                  <p className="text-sm text-ink-600 mt-1.5 leading-relaxed">
                    Share what is available on site today, or leave blank for renters to confirm in person.
                  </p>
                </div>

                <div className="space-y-6">
                  {/* Electricity Metering */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-ink-800">
                        Electricity metering arrangement <span className="text-ink-600 font-normal">(optional)</span>
                      </label>
                      {meterType && (
                        <button
                          type="button"
                          onClick={() => setMeterType('')}
                          className="text-xs text-ink-600 hover:text-ink underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {PREPAID_METERS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMeterType(meterType === m.id ? '' : m.id)}
                          className={`p-4 text-left border rounded-xl transition-all cursor-pointer ${meterType === m.id
                              ? 'border-forest-800 bg-forest-50/50 shadow-sm ring-1 ring-forest-800'
                              : 'border-ink/15 bg-paper hover:border-ink/40'
                            }`}
                        >
                          <span className="text-sm font-semibold text-ink block">{m.label}</span>
                          <span className="text-xs text-ink-600 mt-1 block leading-tight">{m.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Grid Feeder & Backup */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        DisCo feeder schedule <span className="text-ink-600 font-normal">(optional)</span>
                      </label>
                      <select
                        value={discoBand}
                        onChange={(e) => setDiscoBand(e.target.value)}
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink cursor-pointer"
                      >
                        <option value="">Not specified</option>
                        <option value="Band A (20+ Hours Daily)">Band A (20+ Hours Daily Supply)</option>
                        <option value="Band B (16 to 20 Hours Daily)">Band B (16 to 20 Hours Daily)</option>
                        <option value="Band C (12 to 16 Hours Daily)">Band C (12 to 16 Hours Daily)</option>
                        <option value="Dedicated Estate Line">Dedicated Estate Line</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        Generator &amp; solar provision <span className="text-ink-600 font-normal">(optional)</span>
                      </label>
                      <select
                        value={powerBackup}
                        onChange={(e) => setPowerBackup(e.target.value)}
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink cursor-pointer"
                      >
                        <option value="">Not specified</option>
                        {POWER_BACKUPS.map((p) => (
                          <option key={p.id} value={p.id}>{p.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Water System */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-ink-800">
                        Water supply &amp; filtration quality <span className="text-ink-600 font-normal">(optional)</span>
                      </label>
                      {waterSystem && (
                        <button
                          type="button"
                          onClick={() => setWaterSystem('')}
                          className="text-xs text-ink-600 hover:text-ink underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {WATER_SYSTEMS.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setWaterSystem(waterSystem === w.id ? '' : w.id)}
                          className={`p-4 text-left border rounded-xl transition-all cursor-pointer ${waterSystem === w.id
                              ? 'border-forest-800 bg-forest-50/50 shadow-sm ring-1 ring-forest-800'
                              : 'border-ink/15 bg-paper hover:border-ink/40'
                            }`}
                        >
                          <span className="text-sm font-semibold text-ink block">{w.label}</span>
                          <span className="text-xs text-ink-600 mt-1 block leading-tight">{w.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Road & Flood */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-ink-800">
                        Approach road &amp; rainy season drainage <span className="text-ink-600 font-normal">(optional)</span>
                      </label>
                      {roadFlood && (
                        <button
                          type="button"
                          onClick={() => setRoadFlood('')}
                          className="text-xs text-ink-600 hover:text-ink underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {ROAD_FLOOD_STATUSES.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setRoadFlood(roadFlood === r.id ? '' : r.id)}
                          className={`p-4 text-left border rounded-xl transition-all cursor-pointer ${roadFlood === r.id
                              ? 'border-ink bg-white shadow-sm ring-1 ring-ink'
                              : 'border-ink/15 bg-paper hover:border-ink/40'
                            }`}
                        >
                          <span className="text-sm font-semibold text-ink block">{r.label}</span>
                          <span className="text-xs text-ink-600 mt-1 block leading-tight">{r.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* SECTION 03: ANNUAL RENT & STATUTORY CHARGES */}
              <section className="space-y-6">
                <div className="border-b border-ink/10 pb-4">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-forest-800">
                    03 — Pricing
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl leading-[1.12] tracking-[-0.02em] text-ink mt-1.5">
                    Pricing &amp; Move-In Breakdown
                  </h2>
                  <p className="text-sm text-ink-600 mt-1.5 leading-relaxed">
                    Enter your annual rent plus any service charge, refundable caution deposit, and legal fee so renters see the exact Year-1 move-in total upfront.
                  </p>
                </div>

                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        Annual rent (₦ / year)
                      </label>
                      <input
                        type="text"
                        required
                        value={annualRentInput}
                        onChange={(e) => setAnnualRentInput(e.target.value)}
                        placeholder="e.g. 4,500,000"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-lg font-bold tabular-nums text-ink rounded-lg focus:outline-none focus:border-ink shadow-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        Service charge (₦ / year)
                      </label>
                      <input
                        type="text"
                        value={serviceChargeInput}
                        onChange={(e) => setServiceChargeInput(e.target.value)}
                        placeholder="e.g. 350,000 (0 if none)"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm font-semibold tabular-nums text-ink rounded-lg focus:outline-none focus:border-ink shadow-sm"
                      />
                      <span className="text-[11px] text-ink-600 mt-1 block">
                        Estate security, waste, borehole, or compound lighting levy.
                      </span>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        Legal / agreement fee (%)
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          max={25}
                          step={0.5}
                          value={legalFeePctInput}
                          onChange={(e) => setLegalFeePctInput(e.target.value)}
                          placeholder="e.g. 10"
                          className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm font-semibold tabular-nums text-ink rounded-lg focus:outline-none focus:border-ink shadow-sm"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-ink-600 font-medium">
                          = ₦{legalFeeVal.toLocaleString()}
                        </span>
                      </div>
                      <span className="text-[11px] text-ink-600 mt-1 block">
                        Tenancy agreement preparation fee (typically 0–10% of annual rent).
                      </span>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        Refundable caution deposit (₦) <span className="text-ink-600 font-normal">(optional)</span>
                      </label>
                      <input
                        type="text"
                        value={cautionFeeInput}
                        onChange={(e) => setCautionFeeInput(e.target.value)}
                        placeholder="e.g. 300,000 (0 if none)"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm font-semibold tabular-nums text-ink rounded-lg focus:outline-none focus:border-ink shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-white border border-ink/15 text-xs text-ink-600 max-w-2xl">
                    <span className="text-sm font-semibold text-ink block mb-0.5">
                      Direct Price &amp; Fee Transparency Commitment
                    </span>
                    <p className="leading-relaxed">
                      Every naira—annual rent, service charge, legal fee, and refundable caution—is disclosed upfront to verified seekers. Zero inspection fees or hidden gate surcharges may be demanded.
                    </p>
                  </div>
                </div>
              </section>

              {/* SECTION 04: PHOTOGRAPHY & SPECIFICATIONS */}
              <section className="space-y-6">
                <div className="border-b border-ink/10 pb-4">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-forest-800">
                    04 — Media
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl leading-[1.12] tracking-[-0.02em] text-ink mt-1.5">
                    Photos &amp; Room Details
                  </h2>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        Bedrooms
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={bedrooms}
                        onChange={(e) => setBedrooms(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-ink-800 mb-1.5">
                        Bathrooms
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={bathrooms}
                        onChange={(e) => setBathrooms(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-ink-800 mb-1.5">
                      Detailed field notes &amp; tenancy terms <span className="text-ink-600 font-normal">(optional)</span>
                    </label>
                    <textarea
                      rows={4}
                      value={fieldNotes}
                      onChange={(e) => setFieldNotes(e.target.value)}
                      placeholder="Describe the compound layout, neighbors, accessibility from expressways, gate protocol, and fittings..."
                      className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink placeholder:text-ink-600/40"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-ink-800 mb-1.5">
                      Video walkthrough link <span className="text-ink-600 font-normal">(optional)</span>
                    </label>
                    <input
                      type="url"
                      value={videoTourUrl}
                      onChange={(e) => setVideoTourUrl(e.target.value)}
                      placeholder="YouTube, Google Drive, or WhatsApp Video link"
                      className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink placeholder:text-ink-600/40"
                    />
                  </div>

                  <div className="pt-2">
                    <PhotoUploader
                      photos={uploadedPhotos}
                      onChange={setUploadedPhotos}
                      maxPhotos={10}
                      minPhotos={3}
                    />
                  </div>
                </div>
              </section>

              {/* SECTION 05: MANDATE PAPERS & LEGAL VAULT */}
              <section className="space-y-6">
                <div className="border-b border-ink/10 pb-4">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-forest-800">
                    05 — Verification
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl leading-[1.12] tracking-[-0.02em] text-ink mt-1.5">
                    Owner Contact &amp; Verification
                  </h2>
                  <p className="text-sm text-ink-600 mt-1.5 leading-relaxed">
                    A valid 11-digit National Identification Number (NIN) and at least one Mandate or Ownership Verification document are required for every listing. Your NIN is kept strictly confidential and used solely for lister identity verification under NDPA.
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-ink-800 mb-1.5">
                        Lister full name
                      </label>
                      <input
                        type="text"
                        required
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="e.g. Chief Emeka Eze"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink shadow-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-ink-800 mb-1.5">
                        Direct phone / WhatsApp
                      </label>
                      <input
                        type="text"
                        required
                        value={ownerPhone}
                        onChange={(e) => setOwnerPhone(e.target.value)}
                        placeholder="+234 803 000 0000"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink shadow-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-ink-800 mb-1.5">
                        Email address <span className="text-ink-600 font-normal">(for verification updates)</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={ownerEmail}
                        onChange={(e) => setOwnerEmail(e.target.value)}
                        placeholder="owner@domain.ng"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink shadow-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-ink-800 mb-1.5">
                        Lister standing / Capacity
                      </label>
                      <select
                        value={ownerCapacity}
                        onChange={(e) => setOwnerCapacity(e.target.value)}
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm text-ink rounded-lg focus:outline-none focus:border-ink shadow-sm cursor-pointer"
                      >
                        <option value="Direct Property Owner">Direct Property Owner (Landlord)</option>
                        <option value="Authorized Individual Agent">Authorized Individual Agent</option>
                        <option value="Family Caretaker / Representative">Family Caretaker / Representative</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-sm font-semibold text-ink-800 mb-1.5">
                        National Identification Number (NIN){' '}
                        <span className="text-forest-800 font-medium">(required · 11 digits)</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={11}
                        required
                        value={ownerNin}
                        onChange={(e) => setOwnerNin(e.target.value.replace(/\D/g, '').slice(0, 11))}
                        placeholder="Enter 11-digit NIN (e.g. 12345678901)"
                        className="w-full px-4 py-3 bg-white border border-ink/15 text-base sm:text-sm font-mono tracking-wider text-ink rounded-lg focus:outline-none focus:border-ink shadow-sm"
                      />
                      <p className="mt-1 text-xs text-ink-600">
                        Never displayed publicly — verified privately by our compliance desk to protect seekers from impersonation.
                      </p>
                    </div>
                  </div>

                  {/* Document Uploader */}
                  <div className="pt-2">
                    <DocumentUploader
                      files={uploadedDocs}
                      onChange={setUploadedDocs}
                      onPreviewFile={setPreviewFile}
                      required
                    />
                  </div>

                  {/* Professional Policy Pledge */}
                  <div className="p-5 rounded-2xl bg-white border border-ink/20 space-y-2">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={pledgeSigned}
                        onChange={(e) => setPledgeSigned(e.target.checked)}
                        className="w-4 h-4 mt-0.5 accent-forest-800"
                      />
                      <div className="text-xs text-ink leading-relaxed">
                        <span className="font-semibold text-ink block text-sm mb-0.5">
                          Mandate Undertaking &amp; ₦0 Viewing Fee Guarantee
                        </span>
                        <span>
                          I affirm that I hold direct leasing authority from the title holder for this property. I agree that no prospective tenant introduced via MyRentNest will be charged any mobilization fee, gate fee, or inspection fee for viewing this home.
                        </span>
                      </div>
                    </label>
                  </div>

                  <div className="pt-6 border-t border-ink/10 space-y-4">
                    {submitError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-900"
                      >
                        {submitError}
                      </div>
                    )}
                    <button
                      type="submit"
                      className="w-full sm:w-auto px-10 py-4 bg-forest-800 hover:bg-ink text-white rounded-xl text-base font-bold shadow-md hover:shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2 group border border-forest-900"
                    >
                      <span>Submit Property for Review</span>
                      <span className="transition-transform group-hover:translate-x-1">→</span>
                    </button>
                    <p className="text-xs text-ink-600 mt-2">
                      Locks direct owner pricing. No viewing or inspection fees will be charged to prospective tenants.
                    </p>
                  </div>
                </div>
              </section>
            </form>

            {/* Desktop Sticky Summary Column */}
            <aside className="hidden lg:block lg:col-span-4 sticky top-28 space-y-6">
              <div className="bg-white border border-ink/15 rounded-2xl p-6 shadow-sm space-y-5">
                <div className="border-b border-ink/10 pb-3.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-forest-800 block">
                    Live Preview
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl tracking-[-0.02em] text-ink mt-1">
                    Move-In Summary
                  </h3>
                </div>

                {/* Thumbnail */}
                <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-paper-100 border border-ink/10 flex items-center justify-center">
                  {uploadedPhotos[0] ? (
                    <Image
                      src={uploadedPhotos[0]}
                      alt="Cover preview"
                      fill
                      sizes="(max-width: 1024px) 100vw, 360px"
                      priority
                      className="object-cover"
                    />
                  ) : (
                    <div className="text-center px-4">
                      <p className="text-xs font-semibold text-ink-600">No photos uploaded yet</p>
                      <p className="text-[11px] text-ink-500 mt-0.5">Add property pictures in Section 04</p>
                    </div>
                  )}
                  <span className="absolute bottom-2 left-2 bg-ink/80 text-white px-2 py-0.5 rounded text-xs font-medium">
                    {uploadedPhotos.length} {uploadedPhotos.length === 1 ? 'photo' : 'photos'}
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-xs font-medium text-ink-600 block">
                      {stateLoc} · {area || 'LGA'}
                    </span>
                    <p className="text-base font-semibold text-ink leading-snug mt-1">
                      {title.trim() || RENTAL_CATEGORIES[categoryIdx]?.label || `${bedrooms}-Bedroom Home`}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-paper border border-ink/10 space-y-2">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-xs font-medium text-ink-600 block">Annual Rent</span>
                        <span className="text-2xl font-bold tabular-nums text-ink tracking-tight">
                          ₦{rentVal.toLocaleString()}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-ink-600">per annum</span>
                    </div>

                    <div className="pt-2 border-t border-ink/10 space-y-1 text-[11px]">
                      <div className="flex items-center justify-between text-ink-600">
                        <span>Service charge</span>
                        <span className="font-semibold text-ink tabular-nums">₦{serviceChargeVal.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between text-ink-600">
                        <span>Legal fee ({legalFeePctVal}%)</span>
                        <span className="font-semibold text-ink tabular-nums">₦{legalFeeVal.toLocaleString()}</span>
                      </div>
                      {cautionFeeVal > 0 && (
                        <div className="flex items-center justify-between text-ink-600">
                          <span>Refundable caution</span>
                          <span className="font-semibold text-ink tabular-nums">₦{cautionFeeVal.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-1.5 border-t border-ink/10 text-xs font-bold text-forest-800">
                        <span>Move-in estimate</span>
                        <span className="tabular-nums">₦{totalMoveInVal.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-paper-100/60 border border-ink/10 space-y-1.5 text-[11px] text-ink-600">
                    <div className="flex items-center justify-between">
                      <span>Power / Meter:</span>
                      <span className="font-semibold text-ink">
                        {meterType
                          ? `${PREPAID_METERS.find((m) => m.id === meterType)?.label.split(' ')[0]} Prepaid`
                          : discoBand || 'Not specified'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Water:</span>
                      <span className="font-semibold text-ink">
                        {waterSystem
                          ? WATER_SYSTEMS.find((w) => w.id === waterSystem)?.label.split(' ')[0]
                          : 'Verify on site'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Viewing fee:</span>
                      <span className="font-bold text-forest-800">₦0 Guaranteed</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-ink/10 text-xs text-ink-600 space-y-2 shadow-sm">
                <span className="text-xs font-bold text-forest-900 uppercase tracking-wider block">
                  Mandate Protocol
                </span>
                <p className="leading-relaxed">
                  Upon submission, your property is scheduled for physical site verification. Title deeds and landlord authorization letters are kept confidential within the compliance desk.
                </p>
              </div>
            </aside>
          </div>
        )}

        {/* ───────────── TAB 2: PORTFOLIO LEDGER VIEW (FULL-WIDTH) ───────────── */}
        {activeTab === 'ledger' && (
          <div className="space-y-6">
            <div className="bg-white border border-ink/15 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-ink/10 pb-5">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-forest-800 block">
                    Your Portfolio
                  </span>
                  <h2 className="font-serif text-3xl sm:text-4xl tracking-[-0.02em] text-ink mt-1">
                    Your Submitted Listings ({mySubmissions.length})
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('form')}
                  className="px-5 py-2.5 rounded-full bg-ink text-white text-xs font-semibold hover:bg-forest-900 transition-colors cursor-pointer shrink-0"
                >
                  + List Another Property
                </button>
              </div>

              {/* Mobile Cards View (Compact & Responsive on Phones) */}
              <div className="sm:hidden space-y-4">
                {mySubmissions.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-ink/10 bg-paper-50 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-paper-200 shrink-0 border border-ink/10 flex items-center justify-center">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-mono text-ink-500">No photo</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded font-semibold border ${
                              item.status === 'published'
                                ? 'bg-forest-50 border-forest-200 text-forest-800'
                                : item.status === 'pending'
                                ? 'bg-amber-50 border-amber-300 text-amber-900'
                                : 'bg-paper border-ink/10 text-ink-600'
                            }`}
                          >
                            {item.status === 'published'
                              ? 'Published'
                              : item.status === 'pending'
                              ? 'Awaiting Audit'
                              : 'Unpublished'}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-ink mt-1 truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-ink-600 mt-0.5">
                          {item.area}, {item.state}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-ink/10 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] text-ink-600 uppercase block">Annual Rent &amp; Fees</span>
                        <span className="font-bold tabular-nums text-ink text-sm">
                          ₦{item.price.toLocaleString()}
                        </span>
                        <span className="block text-[10px] text-ink-600 tabular-nums">
                          SC: ₦{(item.serviceCharge || 0).toLocaleString()} · Legal: {item.legalFeePct ?? 10}%
                        </span>
                      </div>
                      <Link
                        href={`/properties/${item.slug}`}
                        className="px-3.5 py-1.5 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-forest-900 transition-colors"
                      >
                        Inspect →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop / Tablet Table of Submissions */}
              <div className="hidden sm:block border border-ink/10 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse min-w-[600px]">
                  <thead>
                    <tr className="bg-paper-100 text-xs font-semibold uppercase tracking-wider text-ink-600 border-b border-ink/10">
                      <th className="py-3 px-4">Property</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4 text-right">Annual Rent</th>
                      <th className="py-3 px-4">Audit Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10">
                    {mySubmissions.map((item) => (
                      <tr key={item.id} className="hover:bg-paper/40 transition-colors">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-paper-100 shrink-0 border border-ink/10 flex items-center justify-center">
                              {item.image ? (
                                <Image
                                  src={item.image}
                                  alt={item.title}
                                  fill
                                  sizes="48px"
                                  className="object-cover"
                                />
                              ) : (
                                <span className="text-[9px] font-mono text-ink-500">N/A</span>
                              )}
                            </div>
                            <div>
                              <p className="text-base font-semibold text-ink leading-snug">
                                {item.title}
                              </p>
                              <span className="text-xs text-ink-600 font-medium">
                                {item.bedrooms} Bed · {item.bathrooms} Bath · SC ₦{(item.serviceCharge || 0).toLocaleString()} · Legal {item.legalFeePct ?? 10}%
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 text-xs text-ink-600 font-medium">
                          {item.area}, {item.state}
                        </td>

                        <td className="py-4 px-4 text-right font-bold tabular-nums text-ink">
                          ₦{item.price.toLocaleString()}
                          <span className="block text-[11px] text-ink-600 font-normal">/ year</span>
                        </td>

                        <td className="py-4 px-4">
                          <span
                            className={`text-xs px-2.5 py-1 rounded-md font-semibold border ${item.status === 'published'
                                ? 'bg-forest-50 border-forest-200 text-forest-800'
                                : item.status === 'pending'
                                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                                  : 'bg-paper border-ink/10 text-ink-600'
                              }`}
                          >
                            {item.status === 'published'
                              ? 'Published Live'
                              : item.status === 'pending'
                                ? 'Awaiting Audit'
                                : 'Unpublished'}
                          </span>
                        </td>

                        <td className="py-4 px-4 text-right text-xs">
                          <div className="flex items-center justify-end gap-3">
                            {item.status === 'published' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  HouseOneStore.updatePropertyStatus(item.id, 'unpublished');
                                  setCatalogue(HouseOneStore.getCatalogue());
                                }}
                                className="px-2.5 py-1 rounded-md border border-ink/15 text-[11px] font-semibold text-ink hover:bg-paper transition-colors cursor-pointer"
                              >
                                Mark Rented
                              </button>
                            ) : item.status === 'unpublished' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  HouseOneStore.updatePropertyStatus(item.id, 'published');
                                  setCatalogue(HouseOneStore.getCatalogue());
                                }}
                                className="px-2.5 py-1 rounded-md bg-forest-800 text-[11px] font-semibold text-white hover:bg-forest-900 transition-colors cursor-pointer"
                              >
                                Re-list
                              </button>
                            ) : null}
                            <Link
                              href={`/properties/${item.slug}`}
                              className="text-xs font-semibold text-ink underline decoration-amber-400 underline-offset-4 hover:decoration-ink"
                            >
                              Inspect →
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Sticky Calculation & Submit Bar */}
      {activeTab === 'form' && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-ink/15 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-semibold text-forest-800 uppercase tracking-wider block truncate">
                Rent · {area ? `${area}, ` : ''}{stateLoc}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-lg font-bold tabular-nums text-ink tracking-tight">
                  ₦{rentVal.toLocaleString()}
                </span>
                <span className="text-[10px] text-ink-600">/ yr</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowMobileSummary(true)}
                className="px-3 py-2 rounded-xl border border-ink/20 text-xs font-semibold text-ink bg-paper-100 hover:bg-paper-200 transition-colors cursor-pointer"
              >
                Prospectus
              </button>
              <button
                type="button"
                onClick={() => {
                  const formEl = document.querySelector('form');
                  if (formEl) formEl.requestSubmit();
                }}
                className="px-4 py-2 bg-forest-800 hover:bg-ink text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <span>Submit</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Prospectus Sheet (Bottom Drawer) */}
      {showMobileSummary && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowMobileSummary(false)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-ink/10 pb-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-forest-800 block">
                  Prospectus Summary
                </span>
                <h3 className="text-base font-bold text-ink">Live Rental Breakdown</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileSummary(false)}
                aria-label="Close prospectus summary"
                className="h-8 w-8 rounded-full bg-paper-100 flex items-center justify-center text-ink-600 hover:text-ink text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Thumbnail */}
            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-paper-100 border border-ink/10 flex items-center justify-center">
              {uploadedPhotos[0] ? (
                <Image
                  src={uploadedPhotos[0]}
                  alt="Cover preview"
                  fill
                  sizes="100vw"
                  className="object-cover"
                />
              ) : (
                <div className="text-center px-4">
                  <p className="text-xs font-semibold text-ink-600">No photos uploaded yet</p>
                </div>
              )}
              <span className="absolute bottom-2 left-2 bg-ink/80 text-white px-2 py-0.5 rounded text-xs font-medium">
                {uploadedPhotos.length} {uploadedPhotos.length === 1 ? 'photo' : 'photos'}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-xs font-medium text-ink-600 block">
                  {stateLoc} · {area || 'LGA'}
                </span>
                <p className="text-base font-semibold text-ink leading-snug mt-0.5">
                  {title.trim() || RENTAL_CATEGORIES[categoryIdx]?.label || `${bedrooms}-Bedroom Home`}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-paper border border-ink/10 space-y-2">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-[11px] font-medium text-ink-600 block">Annual Rent</span>
                    <span className="text-xl font-bold tabular-nums text-ink tracking-tight">
                      ₦{rentVal.toLocaleString()}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-ink-600">per annum</span>
                </div>
                <div className="pt-2 border-t border-ink/10 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between text-ink-600">
                    <span>Service charge</span>
                    <span className="font-semibold text-ink tabular-nums">₦{serviceChargeVal.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-ink-600">
                    <span>Legal fee ({legalFeePctVal}%)</span>
                    <span className="font-semibold text-ink tabular-nums">₦{legalFeeVal.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-ink/10 font-bold text-forest-800">
                    <span>Move-in estimate</span>
                    <span className="tabular-nums">₦{totalMoveInVal.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-paper-100/60 border border-ink/10 space-y-1.5 text-[11px] text-ink-600">
                <div className="flex items-center justify-between">
                  <span>Power / Meter:</span>
                  <span className="font-semibold text-ink">
                    {meterType
                      ? `${PREPAID_METERS.find((m) => m.id === meterType)?.label.split(' ')[0]} Prepaid`
                      : discoBand || 'Not specified'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Water:</span>
                  <span className="font-semibold text-ink">
                    {waterSystem
                      ? WATER_SYSTEMS.find((w) => w.id === waterSystem)?.label.split(' ')[0]
                      : 'Verify on site'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Viewing fee:</span>
                  <span className="font-bold text-forest-800">₦0 Guaranteed</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowMobileSummary(false);
                const formEl = document.querySelector('form');
                if (formEl) formEl.requestSubmit();
              }}
              className="w-full py-3 bg-forest-800 hover:bg-ink text-white rounded-xl text-sm font-bold shadow transition-all cursor-pointer"
            >
              Submit Rental Dossier →
            </button>
          </div>
        </div>
      )}

      {/* Document Viewer Modal */}
      <DocumentViewerModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
