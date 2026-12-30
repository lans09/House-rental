'use client';

import React, { useState, useEffect, use, useRef, useCallback } from 'react';
import Link from 'next/link';
import { FeeBreakdownCard } from '@/components/FeeBreakdownCard';
import { PropertyCard } from '@/components/PropertyCard';
import { PropertyActionBar } from '@/components/PropertyActionBar';
import { PropertyReviewsSection } from '@/components/PropertyReviewsSection';
import { UliLine } from '@/components/UliLine';
import { ALL_PROPERTIES, getPropertyBySlug, PropertyDetail } from '@/data/properties';
import {
  HouseOneStore,
  CatalogueItem,
  catalogueItemToPropertyDetail,
  MemberRecord,
} from '@/lib/admin-store';
import { useAuth } from '@/context/AuthContext';
import { memberAllowsEmailCategory, pushInAppNotification } from '@/lib/notifications';

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = use(params);
  const { user, signIn } = useAuth();

  const [catalogueItem, setCatalogueItem] = useState<CatalogueItem | undefined>(undefined);
  const [propertyData, setPropertyData] = useState<PropertyDetail>(
    () => getPropertyBySlug(resolvedParams.slug) || ALL_PROPERTIES[0]
  );

  useEffect(() => {
    const sync = () => {
      const found = HouseOneStore.getCatalogueItemBySlug(resolvedParams.slug);
      setCatalogueItem(found);
      if (found) {
        setPropertyData(catalogueItemToPropertyDetail(found));
      } else {
        const staticMatch = getPropertyBySlug(resolvedParams.slug);
        if (staticMatch) setPropertyData(staticMatch);
      }
    };
    sync();
    window.addEventListener('houseone-store-updated', sync);
    return () => window.removeEventListener('houseone-store-updated', sync);
  }, [resolvedParams.slug]);

  const p = propertyData;

  const [selectedImg, setSelectedImg] = useState(0);

  const nextImage = useCallback(() => {
    if (!p.images || p.images.length === 0) return;
    setSelectedImg((prev) => (prev + 1) % p.images.length);
  }, [p.images]);

  const prevImage = useCallback(() => {
    if (!p.images || p.images.length === 0) return;
    setSelectedImg((prev) => (prev - 1 + p.images.length) % p.images.length);
  }, [p.images]);

  // Touch swipe support for mobile gallery
  const galleryTouchStartX = useRef<number | null>(null);
  const galleryTouchEndX = useRef<number | null>(null);

  const handleGalleryTouchStart = (e: React.TouchEvent) => {
    galleryTouchStartX.current = e.targetTouches[0].clientX;
  };

  const handleGalleryTouchMove = (e: React.TouchEvent) => {
    galleryTouchEndX.current = e.targetTouches[0].clientX;
  };

  const handleGalleryTouchEnd = () => {
    if (galleryTouchStartX.current === null || galleryTouchEndX.current === null) return;
    const deltaX = galleryTouchStartX.current - galleryTouchEndX.current;
    if (deltaX > 35) {
      nextImage();
    } else if (deltaX < -35) {
      prevImage();
    }
    galleryTouchStartX.current = null;
    galleryTouchEndX.current = null;
  };

  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Keyboard navigation (Left / Right arrow keys + Escape for lightbox)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showInspectionModal || showRegisterModal) return;
      if (lightboxIdx !== null) {
        if (e.key === 'Escape') {
          setLightboxIdx(null);
          return;
        }
        if (e.key === 'ArrowRight' && p.images.length > 1) {
          setLightboxIdx((prev) => (prev === null ? 0 : (prev + 1) % p.images.length));
          nextImage();
          return;
        }
        if (e.key === 'ArrowLeft' && p.images.length > 1) {
          setLightboxIdx((prev) => (prev === null ? 0 : (prev - 1 + p.images.length) % p.images.length));
          prevImage();
          return;
        }
      }
      if (e.key === 'ArrowRight') nextImage();
      if (e.key === 'ArrowLeft') prevImage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextImage, prevImage, showInspectionModal, showRegisterModal, lightboxIdx, p.images.length]);
  const [inspectionSubmitted, setInspectionSubmitted] = useState(false);
  const [proposedDate, setProposedDate] = useState('');
  const [proposedSlot, setProposedSlot] = useState('10:00 AM - 12:00 PM');

  // Quick In-Context Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regSubmitted, setRegSubmitted] = useState(false);

  // Authentication / Registration Check
  const [isRegistered, setIsRegistered] = useState(false);

  useEffect(() => {
    if (user) {
      setIsRegistered(true);
      return;
    }
    const authStatus = localStorage.getItem('houseone_user_authenticated');
    if (authStatus === 'true') {
      setIsRegistered(true);
    }
  }, [user]);

  const handleQuickRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const parts = regName.trim().split(' ');
    const firstName = parts[0] || 'Verified';
    const lastName = parts.slice(1).join(' ') || 'Seeker';
    const cleanEmail = regEmail.trim().toLowerCase();
    const cleanPhone = regPhone.trim();

    let createdMember: MemberRecord = {
      id: `mem-${Date.now()}`,
      firstName,
      lastName,
      email: cleanEmail,
      phone: cleanPhone,
      role: 'seeker',
      city: p.state,
      joinedAt: new Date().toISOString().slice(0, 10),
      status: 'active',
    };

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'quick-register',
          firstName,
          lastName,
          email: cleanEmail,
          phone: cleanPhone,
          city: p.state,
        }),
      });
      const payload = await res.json();
      if (res.ok && payload.member) {
        createdMember = payload.member;
      }
    } catch {
      // fallback cleanly to local record
    }

    HouseOneStore.addOrUpdateMember(createdMember);
    signIn(createdMember);
    pushInAppNotification({
      recipientEmail: createdMember.email,
      recipientRole: 'seeker',
      eventType: 'welcome',
      category: 'security',
      priority: 'normal',
      title: `Welcome to MyRentNest, ${createdMember.firstName}`,
      message: 'Direct landlord WhatsApp details and ₦0-fee viewings are now unlocked.',
      href: `/properties/${p.slug}`,
      toast: {
        title: 'Direct contact unlocked',
        message: `Welcome email sent to ${createdMember.email}.`,
        tone: 'success',
      },
    });
    setIsRegistered(true);
    setRegSubmitted(true);
    setTimeout(() => {
      setShowRegisterModal(false);
      setRegSubmitted(false);
    }, 1100);
  };

  const handleScheduleViewing = (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : regName || 'Registered Seeker';
    const resolvedSeekerEmail = (user?.email || regEmail || '').trim().toLowerCase();
    const viewingRecord = {
      id: `vw-${Date.now()}`,
      propertyId: p.id,
      propertySlug: p.slug,
      propertyTitle: p.title,
      propertyArea: `${p.area}, ${p.state}`,
      seekerName: fullName,
      seekerEmail: resolvedSeekerEmail,
      seekerPhone: user?.phone || regPhone || '+234 803 000 0000',
      proposedDate,
      timeSlot: proposedSlot,
      status: 'pending' as const,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    HouseOneStore.addViewing(viewingRecord);

    // Sync viewing appointment to Supabase cloud database and dispatch email notifications
    fetch('/api/viewings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...viewingRecord,
        ownerEmail: catalogueItem?.ownerEmail,
      }),
    }).catch((err) => {
      console.warn('[Supabase Sync] Viewing queued locally; sync failed:', err);
    });

    if (resolvedSeekerEmail) {
      pushInAppNotification({
        recipientEmail: resolvedSeekerEmail,
        recipientRole: 'seeker',
        eventType: 'viewing_requested',
        category: 'viewing',
        priority: 'normal',
        title: `Viewing logged (₦0 Fee): ${p.title}`,
        message: `Preferred slot: ${proposedDate} (${proposedSlot}).`,
        href: '/dashboard',
        toast: {
          title: 'Inspection request submitted',
          message: `${proposedDate} (${proposedSlot}) · ₦0 viewing fee.`,
          tone: 'success',
        },
      });
    } else {
      HouseOneStore.emitToast({
        title: 'Inspection request submitted',
        message: `${proposedDate} (${proposedSlot}) · ₦0 viewing fee.`,
        tone: 'success',
      });
    }

    if (catalogueItem?.ownerEmail) {
      pushInAppNotification({
        recipientEmail: catalogueItem.ownerEmail,
        recipientRole: 'owner',
        eventType: 'viewing_owner_alert',
        category: 'viewing',
        priority: 'important',
        title: `New viewing request: ${p.title}`,
        message: `${fullName} requested ${proposedDate} (${proposedSlot}).`,
        href: '/dashboard',
      });
    }

    setInspectionSubmitted(true);
  };

  const handleStatusChangeFromPreview = (newStatus: 'published' | 'unpublished') => {
    if (!catalogueItem) return;
    const all = HouseOneStore.getCatalogue();
    const next = all.map((c) => (c.id === catalogueItem.id ? { ...c, status: newStatus } : c));
    HouseOneStore.saveCatalogue(next);

    if (catalogueItem.ownerEmail) {
      pushInAppNotification({
        recipientEmail: catalogueItem.ownerEmail,
        recipientRole: 'owner',
        eventType: 'listing_status_update',
        category: 'listing',
        priority: newStatus === 'published' ? 'important' : 'normal',
        title:
          newStatus === 'published'
            ? `Approved & live: ${catalogueItem.title}`
            : `Listing updated: ${catalogueItem.title}`,
        message: `Admin changed listing status to ${newStatus}.`,
        href: `/properties/${catalogueItem.slug}`,
        toast: {
          title: `Listing ${newStatus}`,
          message: `"${catalogueItem.title}" updated.`,
          tone: newStatus === 'published' ? 'success' : 'info',
        },
      });

      fetch('/api/notifications/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: catalogueItem.ownerEmail,
          type: 'listing_status_update',
          data: {
            title: catalogueItem.title,
            slug: catalogueItem.slug,
            status: newStatus,
          },
        }),
      }).catch(() => {});
    }
  };

  const handleTrackContactUnlock = () => {
    const ownerMember = catalogueItem?.ownerEmail
      ? HouseOneStore.getMembers().find(
          (m) => m.email.toLowerCase() === catalogueItem.ownerEmail?.toLowerCase()
        )
      : undefined;

    if (user?.email) {
      pushInAppNotification({
        recipientEmail: user.email,
        recipientRole: 'seeker',
        eventType: 'contact_unlocked',
        category: 'listing',
        priority: 'normal',
        title: `Unlocked mandate: ${p.title}`,
        message: `Direct contact with ${p.owner.name} opened with ₦0 viewing fee protection.`,
        href: `/properties/${p.slug}`,
      });
    }

    if (catalogueItem?.ownerEmail) {
      pushInAppNotification({
        recipientEmail: catalogueItem.ownerEmail,
        recipientRole: 'owner',
        eventType: 'lead_contact_unlocked',
        category: 'listing',
        priority: 'normal',
        title: `Seeker unlocked your contact: ${p.title}`,
        message: `${user ? `${user.firstName} ${user.lastName}` : 'A registered seeker'} opened your direct WhatsApp.`,
        href: '/dashboard',
      });
    }

    fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'contact_unlocked',
        seekerEmail: user?.email,
        ownerEmail: catalogueItem?.ownerEmail,
        notifyOwnerEmail: memberAllowsEmailCategory(ownerMember, 'lead'),
        title: p.title,
        area: `${p.area}, ${p.state}`,
        slug: p.slug,
        ownerName: p.owner.name,
        rentPrice: p.rent_price,
        serviceCharge: p.service_charge || 0,
        cautionFee: p.caution_fee || 0,
        legalFeePct: p.legal_fee_pct ?? 10,
        agencyFeePct: p.agency_fee_pct ?? 0,
        totalUpfrontEstimate: p.total_upfront_estimate,
        imageUrl: p.images?.[0],
      }),
    }).catch(() => {});
  };

  const isSale = p.listing_type === 'sale';

  const whatsappUrl = `https://wa.me/${p.owner.whatsapp_phone}?text=${encodeURIComponent(
    `Hello ${p.owner.name},\n\nI found your verified listing on MyRentNest and would like to schedule a free (₦0 fee) inspection:\n• Property: ${p.title}\n• Location: ${p.area}${p.lga ? ` (${p.lga})` : ''}, ${p.state}\n• Listed ${isSale ? 'Price' : 'Annual Rent'}: ₦${p.rent_price.toLocaleString()}${!isSale && p.service_charge ? `\n• Estate Service Charge: ₦${p.service_charge.toLocaleString()}` : ''}\n• Reference: ${p.slug}\n\nPlease share your available days/times for viewing. Thank you!`
  )}`;

  // Related properties (excluding current)
  const relatedProperties = ALL_PROPERTIES.filter((item) => item.id !== p.id).slice(0, 3);

  return (
    <div className="bg-paper min-h-screen text-ink pb-24 lg:pb-0">
      <div className="container-x py-6 sm:py-10 lg:py-14 space-y-8 sm:space-y-10">
        {/* Admin / Owner Dossier Preview Banner when status !== 'published' */}
        {catalogueItem && catalogueItem.status !== 'published' && (
          <div className="rounded-2xl bg-ink text-paper p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-md border border-amber-400/40">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] px-2.5 py-0.5 rounded bg-amber-400 text-ink font-semibold">
                  {catalogueItem.status === 'pending'
                    ? 'Awaiting Admin Approval'
                    : 'Unpublished / Declined'}
                </span>
                <span className="font-mono text-[11px] text-paper/70">
                  Submitted by {catalogueItem.ownerName} ({catalogueItem.submittedAt || 'Recent'})
                </span>
              </div>
              <p className="text-sm sm:text-base font-serif text-paper">
                {user?.role === 'admin'
                  ? 'You are inspecting the full property dossier preview before public release.'
                  : 'Your listing is currently queued for compliance review before going live.'}
              </p>
            </div>
            {user?.role === 'admin' ? (
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleStatusChangeFromPreview('published')}
                  className="px-5 py-2.5 rounded-full bg-forest text-paper text-xs font-semibold hover:bg-forest/90 transition-colors cursor-pointer"
                >
                  Approve &amp; publish to catalogue →
                </button>
                {catalogueItem.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChangeFromPreview('unpublished')}
                    className="px-4 py-2.5 rounded-full border border-paper/25 text-paper/80 hover:text-paper text-xs font-medium transition-colors cursor-pointer"
                  >
                    Decline
                  </button>
                )}
                <Link
                  href="/admin"
                  className="px-4 py-2.5 rounded-full bg-white/10 text-paper text-xs font-semibold hover:bg-white/20 transition-colors"
                >
                  ← Back to Admin Desk
                </Link>
              </div>
            ) : (
              <Link
                href="/list-property"
                className="px-4 py-2.5 rounded-full bg-white/10 text-paper text-xs font-semibold hover:bg-white/20 transition-colors shrink-0"
              >
                ← Return to Submitted Rentals
              </Link>
            )}
          </div>
        )}

        {/* Breadcrumb & Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-ink/10 pb-5 sm:pb-6">
          <div className="space-y-2">
            <nav className="flex items-center gap-2 text-[13px] font-medium text-ink-600" aria-label="Breadcrumb">
              <Link href="/properties" className="hover:text-ink transition-colors">
                Properties
              </Link>
              <span>/</span>
              <Link href={`/properties?state=${p.state}`} className="hover:text-ink transition-colors">
                {p.state}
              </Link>
              <span>/</span>
              <span className="text-ink font-semibold">{p.area}</span>
            </nav>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-100 text-forest-800 text-[12px] font-semibold border border-forest-200">
                <span className="h-1.5 w-1.5 rounded-full bg-forest-600"></span>
                <span>Direct Mandate Verified</span>
              </span>
              <span className="text-[12px] font-semibold px-3 py-1 bg-paper-200 text-ink rounded-full border border-ink/10">
                {isSale ? 'For sale' : 'For rent'}
              </span>
              {p.unit_info && (
                <span className="text-[12px] font-semibold px-3 py-1 bg-amber-100/70 text-amber-900 rounded-full border border-amber-300">
                  {p.unit_info}
                </span>
              )}
              <span className="text-[12px] text-ink-600 pl-1 font-mono">
                Ref: {p.id}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-serif text-ink tracking-[-0.01em] pt-1">
              {p.title}
            </h1>

            <p className="text-[14px] sm:text-[16px] text-ink-600">
              {[p.street_address, p.area, p.lga && p.lga !== p.area ? p.lga : null, p.state]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>

          {/* Action buttons with Registration Gating */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 pt-2 sm:pt-0">
            <Link
              href="/properties"
              className="inline-flex items-center justify-center rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-[13.5px] font-semibold text-ink shadow-sm transition-all hover:bg-paper-100"
            >
              ← All homes
            </Link>

            <PropertyActionBar
              propertyTitle={p.title}
              propertyAddress={`${p.street_address}, ${p.area}, ${p.state}`}
              propertySlug={p.slug}
            />

            {isRegistered ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-700 hover:bg-forest-800 px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-all active:scale-[0.98]"
              >
                <span>
                  {p.owner.capacity?.toLowerCase().includes('agent')
                    ? 'Chat with Agent'
                    : 'Chat with Owner'}
                </span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setShowRegisterModal(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink hover:bg-ink-800 px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Register to contact</span>
              </button>
            )}
          </div>
        </div>

        {/* Gallery Showcase with Click-to-Expand Lightbox & Indicative Top Bar */}
        <div className="space-y-3">
          <div
            className="group/gallery relative aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/9] w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-paper-200 shadow-md border border-ink/10 select-none"
            onTouchStart={handleGalleryTouchStart}
            onTouchMove={handleGalleryTouchMove}
            onTouchEnd={handleGalleryTouchEnd}
          >
            {p.images.length > 0 ? (
              <button
                type="button"
                onClick={() => setLightboxIdx(selectedImg)}
                aria-label={`Open fullscreen gallery for ${p.title}`}
                className="w-full h-full block cursor-zoom-in focus:outline-none"
              >
                <img
                  src={p.images[selectedImg] || p.images[0]}
                  alt={p.title}
                  className="w-full h-full object-cover transition-opacity duration-300"
                />
              </button>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-paper-100 text-ink-600 px-6 text-center">
                <p className="text-sm font-semibold text-ink">No photographs uploaded yet</p>
                <p className="text-xs text-ink-600 mt-1">
                  Photos will be added once the property inspection is completed.
                </p>
              </div>
            )}

            {/* Top Segmented Story-Style Bar (▬ ▬ ▬ ▬) */}
            {p.images.length > 1 && (
              <div className="absolute top-3 sm:top-4 inset-x-3 sm:inset-x-6 z-20 flex items-center gap-1.5 sm:gap-2">
                {p.images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImg(idx)}
                    aria-label={`View photo ${idx + 1} of ${p.images.length}`}
                    className="relative flex-1 py-1 cursor-pointer focus:outline-none"
                  >
                    <div
                      className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 ${
                        selectedImg === idx
                          ? 'bg-white shadow-[0_1px_6px_rgba(0,0,0,0.85)] ring-1 ring-black/20'
                          : 'bg-white/40 hover:bg-white/80 backdrop-blur-xs'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Left & Right Chevron Slide Buttons */}
            {p.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  aria-label="Previous photo"
                  className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-ink/60 hover:bg-ink/90 text-white flex items-center justify-center backdrop-blur-md shadow-lg transition-all active:scale-95 cursor-pointer border border-white/10"
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  aria-label="Next photo"
                  className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-ink/60 hover:bg-ink/90 text-white flex items-center justify-center backdrop-blur-md shadow-lg transition-all active:scale-95 cursor-pointer border border-white/10"
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}

            {/* Bottom Overlay: Indicative Photo Count, Gesture Cue & Expand Button */}
            {p.images.length > 0 && (
              <div className="absolute bottom-3 inset-x-3 sm:bottom-4 sm:inset-x-4 flex items-center justify-between gap-2 pointer-events-none">
                <div className="px-3.5 py-1.5 rounded-full bg-ink/80 backdrop-blur-md text-white text-[12px] sm:text-[13px] font-medium border border-white/10 flex items-center gap-2">
                  <span className="font-semibold">Photo {selectedImg + 1} of {p.images.length}</span>
                  <span className="text-white/60">·</span>
                  <span>{p.area}, {p.state}</span>
                  {p.images.length > 1 && (
                    <>
                      <span className="text-white/60 hidden sm:inline">·</span>
                      <span className="text-amber-300 font-medium hidden sm:inline">Use ← → keys or swipe</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setLightboxIdx(selectedImg)}
                  className="pointer-events-auto px-3.5 py-1.5 rounded-full bg-ink/85 hover:bg-ink text-amber-300 text-[12px] font-semibold border border-white/15 backdrop-blur-md shadow-sm cursor-pointer transition-colors"
                >
                  View fullscreen ({p.images.length})
                </button>
              </div>
            )}
          </div>

          {/* All Listing Thumbnails (Clickable to view & enlarge) */}
          {p.images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 sm:gap-3">
              {p.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedImg(idx);
                    setLightboxIdx(idx);
                  }}
                  aria-label={`Inspect photo ${idx + 1} fullscreen`}
                  className={`group/thumb relative aspect-[16/10] rounded-xl overflow-hidden border-2 transition-all cursor-zoom-in ${
                    selectedImg === idx
                      ? 'border-amber-500 ring-2 ring-amber-400/40'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`${p.title} photo ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-10 items-start">
          {/* Left Column: Specs, Description, Infrastructure, Documents */}
          <div className="lg:col-span-2 space-y-8 sm:space-y-10">
            {/* Key Specs Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 sm:p-5 bg-white rounded-2xl border border-ink/10 shadow-sm text-center">
              <div className="p-3 bg-paper-100 rounded-xl">
                <span className="text-[12px] text-ink-600 block">Bedrooms</span>
                <span className="text-lg sm:text-xl font-serif text-ink mt-0.5 block">
                  {p.bedrooms === 0 ? 'Studio' : `${p.bedrooms} Beds`}
                </span>
              </div>
              <div className="p-3 bg-paper-100 rounded-xl">
                <span className="text-[12px] text-ink-600 block">Bathrooms</span>
                <span className="text-lg sm:text-xl font-serif text-ink mt-0.5 block">
                  {p.bathrooms} Baths
                </span>
              </div>
              <div className="p-3 bg-paper-100 rounded-xl">
                <span className="text-[12px] text-ink-600 block">Parking / Garage</span>
                <span className="text-lg sm:text-xl font-serif text-ink mt-0.5 block">
                  {p.parking_spaces ? `${p.parking_spaces} Bays` : 'Compound'}
                </span>
              </div>
              <div className="p-3 bg-forest-50 border border-forest-200/60 rounded-xl">
                <span className="text-[12px] text-forest-800 block">Viewing Fee</span>
                <span className="text-base sm:text-lg font-serif text-forest-800 font-bold block mt-0.5">
                  ₦0 Free
                </span>
              </div>
            </div>

            {/* Description */}
            <div className="bg-white rounded-3xl border border-ink/10 p-6 sm:p-8 space-y-4 shadow-sm">
              <h2 className="font-serif text-2xl text-ink">Property Description</h2>
              <p className="text-[15px] sm:text-[16px] text-ink-800 whitespace-pre-line leading-relaxed">
                {p.description}
              </p>
            </div>

            {/* Verified Infrastructure & Utilities */}
            <div className="bg-white rounded-3xl border border-ink/10 p-6 sm:p-8 space-y-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-ink/10 pb-4">
                <div>
                  <h2 className="font-serif text-2xl text-ink">Verified Infrastructure & Utilities</h2>
                  <p className="text-[13px] text-ink-600">
                    Physically inspected utilities, metering, power stability, and water supply.
                  </p>
                </div>
                <Link
                  href="/verified-infrastructure"
                  className="text-[13px] font-semibold text-amber-700 hover:text-amber-800 underline decoration-amber-400 decoration-1 underline-offset-2 shrink-0"
                >
                  Our audit standards →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {p.amenities.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 text-[14px] sm:text-[15px] text-ink bg-paper-100 p-3.5 rounded-xl border border-ink/5"
                  >
                    <svg className="h-4 w-4 text-forest-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span className="font-medium">{item}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 text-center sm:text-left">
                <Link
                  href="/verified-infrastructure"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest-800 bg-forest-50 px-3 py-1.5 rounded-lg border border-forest-200/60 hover:bg-forest-100 transition-colors"
                >
                  <span>✓ 100% Physical Infrastructure Inspection Guarantee</span>
                  <span>→</span>
                </Link>
              </div>
            </div>

            {/* Verified Legal Title Documents (Distinct from utilities) */}
            {p.legal_documents && p.legal_documents.length > 0 && (
              <div className="bg-white rounded-3xl border border-ink/10 p-6 sm:p-8 space-y-4 shadow-sm">
                <div className="border-b border-ink/10 pb-3">
                  <h2 className="font-serif text-2xl text-ink">Verified Legal Title Documents</h2>
                  <p className="text-[13px] text-ink-600">
                    Ownership title records and direct mandate letters vetted by our compliance desk.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {p.legal_documents.map((doc, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 text-[14px] sm:text-[15px] text-ink bg-amber-50/50 p-3.5 rounded-xl border border-amber-200/60"
                    >
                      <span className="h-5 w-5 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold shrink-0">
                        ✓
                      </span>
                      <span className="font-medium text-ink-900">{doc}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Guarantee Callout */}
            <div className="p-6 sm:p-8 rounded-3xl bg-forest-900 text-white shadow-md space-y-3 relative overflow-hidden">
              <p className="text-[13px] font-semibold text-amber-300">
                Direct Mandate Guarantee
              </p>
              <h3 className="font-serif text-xl sm:text-2xl text-white">
                Why this home has zero agent markups
              </h3>
              <p className="text-[14px] sm:text-[15px] text-white/80 leading-relaxed font-normal">
                This listing was submitted directly with verified ownership papers and a signed landlord rate agreement. The price you see is the real rate authorized by the property owner. You will never be asked for viewing fees or unrecorded payments.
              </p>
            </div>

            {/* Verified Seeker Reviews */}
            <PropertyReviewsSection
              propertySlug={p.slug}
              propertyTitle={p.title}
            />
          </div>

          {/* Right Column: Fee Breakdown & Direct Contact Card */}
          <div className="space-y-6 lg:sticky lg:top-24">
            <FeeBreakdownCard
              rentPrice={p.rent_price}
              serviceCharge={p.service_charge}
              cautionFee={p.caution_fee}
              legalFeePct={p.legal_fee_pct}
              agencyFeePct={p.agency_fee_pct}
              isSale={isSale}
            />

            {/* Listing Mandate Holder Card */}
            <div className="bg-white rounded-3xl border border-ink/10 p-6 shadow-sm space-y-4">
              <h3 className="font-serif text-lg text-ink font-semibold">
                Listing Mandate Holder
              </h3>

              <div className="p-4 bg-paper-100 rounded-2xl space-y-1.5 border border-ink/5">
                <p className="text-[15px] font-semibold text-ink">{p.owner.name}</p>
                <p className="text-[13px] text-ink-600">Direct Landlord / Mandate Holder</p>
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-forest-700 bg-forest-50 px-2.5 py-0.5 rounded-full mt-1 border border-forest-200/50">
                  <span>✓</span>
                  <span>Verified Lister · ₦0 Inspection Fee Guarantee</span>
                </span>
              </div>

              {/* Contact Actions Gated by Registration (BR-011) */}
              {isRegistered ? (
                <div className="space-y-2.5 pt-1">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleTrackContactUnlock}
                    className="w-full py-3 px-4 bg-forest-700 hover:bg-forest-800 text-white rounded-xl font-semibold text-[14px] flex items-center justify-center gap-2 shadow-sm transition-all text-center block"
                  >
                    Chat on WhatsApp Direct →
                  </a>

                  <button
                    type="button"
                    onClick={() => setShowInspectionModal(true)}
                    className="w-full py-3 px-4 bg-ink hover:bg-ink-800 text-amber-300 rounded-xl font-semibold text-[14px] flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    Schedule Free Viewing (₦0 Fee) →
                  </button>

                  <p className="text-[12px] text-forest-700 text-center pt-1 font-mono font-medium">
                    ✓ Verified Seeker Access · Rep Phone: {p.owner.phone_masked.replace('••• ••', '814 20')}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4 space-y-3 text-left">
                  <div className="flex items-center gap-2 text-amber-900 font-semibold text-[14px]">
                    <svg className="h-4 w-4 text-amber-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <span>Contact Details Locked</span>
                  </div>
                  <p className="text-[12px] text-ink-700 leading-relaxed">
                    Create a free account to unlock the owner’s direct WhatsApp and book ₦0 inspections with transparent pricing.
                  </p>
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowRegisterModal(true)}
                      className="w-full py-2.5 px-4 bg-ink hover:bg-ink-800 text-amber-300 rounded-xl font-semibold text-[13px] flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                    >
                      Register Free to Reveal Contact →
                    </button>
                    <Link
                      href={`/login?redirect=/properties/${p.slug}`}
                      className="block text-center text-[12px] text-ink-600 font-semibold hover:text-ink underline"
                    >
                      Already registered? Sign in
                    </Link>
                  </div>
                  <p className="text-[11px] text-ink-500 text-center pt-0.5 font-mono">
                    Masked Rep: {p.owner.phone_masked}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick In-Context Registration Modal */}
        {showRegisterModal && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-ink/10">
              <div className="flex items-center justify-between border-b border-ink/10 pb-3">
                <div>
                  <h3 className="text-ink font-serif text-xl font-bold">
                    Unlock Direct Mandate Contact
                  </h3>
                  <p className="text-[13px] text-ink-600">Zero viewing fees · Direct owner prices</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="text-ink-600 hover:text-ink text-xl font-semibold p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {regSubmitted ? (
                <div className="py-6 text-center space-y-3">
                  <div className="h-12 w-12 bg-forest-100 text-forest-700 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
                    ✓
                  </div>
                  <h4 className="font-serif text-xl text-ink">Account Verified!</h4>
                  <p className="text-[14px] text-ink-600 max-w-xs mx-auto leading-relaxed">
                    Agent contact and WhatsApp viewing details are now unlocked for this property.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleQuickRegister} className="space-y-4">
                  <p className="text-[13px] text-ink-600 leading-relaxed">
                    Register once as a verified seeker to chat directly with property mandate holders across all listings.
                  </p>

                  <div>
                    <label className="block text-[13px] font-semibold text-ink mb-1">
                      Your Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Chinedu Okafor"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-paper-100 border border-ink/10 rounded-xl text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-semibold text-ink mb-1">
                      Phone Number (WhatsApp)
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 0803 123 4567"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-paper-100 border border-ink/10 rounded-xl text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-semibold text-ink mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. chinedu@example.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-paper-100 border border-ink/10 rounded-xl text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="p-3 bg-forest-50 rounded-xl border border-forest-200/60 text-[12px] text-forest-800">
                    ✓ ₦0 Inspection Fee Pledge: You will never be asked to pay an inspection fee before viewing.
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowRegisterModal(false)}
                      className="flex-1 py-2.5 rounded-xl border border-ink/15 text-[14px] font-semibold text-ink hover:bg-paper-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-ink text-amber-300 text-[14px] font-semibold hover:bg-ink-800 cursor-pointer shadow-md"
                    >
                      Unlock Contact Now
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Free Inspection Modal */}
        {showInspectionModal && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-ink/10">
              <div className="flex items-center justify-between border-b border-ink/10 pb-3">
                <div>
                  <h3 className="text-ink font-serif text-xl font-bold">
                    Schedule Free Viewing
                  </h3>
                  <p className="text-[13px] text-ink-600">₦0 Inspection Fee · Direct Mandate</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInspectionModal(false)}
                  className="text-ink-600 hover:text-ink text-xl font-semibold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {inspectionSubmitted ? (
                <div className="py-6 text-center space-y-3">
                  <div className="h-12 w-12 bg-forest-100 text-forest-700 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
                    ✓
                  </div>
                  <h4 className="font-serif text-xl text-ink">Inspection Request Sent!</h4>
                  <p className="text-[14px] text-ink-600 max-w-xs mx-auto leading-relaxed">
                    The mandate holder has received your request and will confirm your viewing slot within 24 hours under the MyRentNest SLA.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setInspectionSubmitted(false);
                      setShowInspectionModal(false);
                    }}
                    className="mt-4 px-6 py-2.5 bg-ink text-white text-[14px] font-semibold rounded-xl cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleScheduleViewing}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-[13px] font-semibold text-ink mb-1">
                      Preferred Date
                    </label>
                    <input
                      type="date"
                      required
                      value={proposedDate}
                      onChange={(e) => setProposedDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-paper-100 border border-ink/10 rounded-xl text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-semibold text-ink mb-1">
                      Time Window
                    </label>
                    <select
                      value={proposedSlot}
                      onChange={(e) => setProposedSlot(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-paper-100 border border-ink/10 rounded-xl text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                    >
                      <option value="10:00 AM - 12:00 PM">Morning (10:00 AM – 12:00 PM)</option>
                      <option value="12:00 PM - 02:00 PM">Afternoon (12:00 PM – 02:00 PM)</option>
                      <option value="02:00 PM - 04:00 PM">Late Afternoon (02:00 PM – 04:00 PM)</option>
                    </select>
                  </div>

                  <div className="p-3 bg-forest-50 rounded-xl border border-forest-200/60 text-[12px] text-forest-800">
                    ✓ Verified Mandate: You will never be asked to pay an inspection fee or gate pass.
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowInspectionModal(false)}
                      className="flex-1 py-2.5 rounded-xl border border-ink/15 text-[14px] font-semibold text-ink hover:bg-paper-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-ink text-white text-[14px] font-semibold hover:bg-ink-800 cursor-pointer"
                    >
                      Confirm Slot
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Igbo Uli Line */}
        <UliLine id="uli-detail-bottom" className="my-14 sm:my-20 block h-4 w-full text-amber-500/70" />

        {/* Related Listings Section */}
        {relatedProperties.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[13px] sm:text-[14px] font-semibold text-ink-600">Explore more</p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl lg:text-4xl text-ink">
                  Other verified homes
                </h2>
              </div>
              <Link
                href="/properties"
                className="text-[14px] font-semibold text-ink underline decoration-amber-400 decoration-2 underline-offset-4 hover:decoration-ink"
              >
                See all homes →
              </Link>
            </div>

            <div className="grid gap-y-10 sm:gap-x-6 sm:gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sticky Contact & Inspection Dock */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-ink/10 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] text-ink-600 block uppercase font-mono tracking-wider">
              {isSale ? 'Outright Price' : 'Annual Rent'}
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold font-serif text-ink tracking-tight">
                ₦{p.rent_price.toLocaleString()}
              </span>
              {!isSale && <span className="text-xs text-ink-600 font-sans">/ yr</span>}
            </div>
            <span className="text-[10px] font-semibold text-forest-700 block">
              ✓ ₦0 Inspection Fee
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isRegistered ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowInspectionModal(true)}
                  className="px-3.5 py-2.5 rounded-xl border border-ink/15 text-xs font-semibold text-ink hover:bg-paper-100 transition-colors cursor-pointer"
                >
                  Schedule Free
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-semibold text-xs tracking-tight shadow-sm active:scale-95 transition-all flex items-center gap-1.5"
                >
                  <span>WhatsApp</span>
                  <span>→</span>
                </a>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowRegisterModal(true)}
                className="px-5 py-2.5 rounded-xl bg-ink hover:bg-ink-800 text-amber-300 font-semibold text-xs tracking-tight shadow-sm active:scale-95 transition-all cursor-pointer"
              >
                Reveal Contact →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Photo Gallery Lightbox */}
      {lightboxIdx !== null && p.images[lightboxIdx] && (
        <div
          className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Property photo gallery lightbox"
          onClick={() => setLightboxIdx(null)}
        >
          <div className="flex items-center justify-between text-white">
            <div>
              <p className="font-serif text-base sm:text-lg font-medium">{p.title}</p>
              <p className="text-xs text-white/70">
                Photo {lightboxIdx + 1} of {p.images.length} · {p.area}, {p.state}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close fullscreen gallery"
              className="rounded-full bg-white/15 hover:bg-white/25 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Close ✕
            </button>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center my-4"
            onClick={(e) => e.stopPropagation()}
          >
            {p.images.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const next = (lightboxIdx - 1 + p.images.length) % p.images.length;
                  setLightboxIdx(next);
                  setSelectedImg(next);
                }}
                aria-label="Previous fullscreen photo"
                className="absolute left-2 sm:left-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}

            <img
              src={p.images[lightboxIdx]}
              alt={`${p.title} photo ${lightboxIdx + 1}`}
              className="max-h-[72vh] max-w-full w-auto object-contain rounded-xl shadow-2xl"
            />

            {p.images.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const next = (lightboxIdx + 1) % p.images.length;
                  setLightboxIdx(next);
                  setSelectedImg(next);
                }}
                aria-label="Next fullscreen photo"
                className="absolute right-2 sm:right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>

          {p.images.length > 1 && (
            <div
              className="flex items-center justify-center gap-2 overflow-x-auto pb-1"
              onClick={(e) => e.stopPropagation()}
            >
              {p.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setLightboxIdx(idx);
                    setSelectedImg(idx);
                  }}
                  aria-label={`Select photo ${idx + 1} in lightbox`}
                  className={`relative h-14 w-20 shrink-0 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    lightboxIdx === idx
                      ? 'border-amber-400 scale-105'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
