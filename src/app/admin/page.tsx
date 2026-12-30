'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { UliLine } from '@/components/UliLine';
import {
  CatalogueItem,
  CatalogueStatus,
  HouseOneStore,
  MemberRecord,
  MemberRole,
  ViewingRequest,
  UploadedFileRecord,
  FileVerificationStatus,
  SupportTicketRecord,
} from '@/lib/admin-store';
import { useAuth } from '@/context/AuthContext';
import { DocumentViewerModal } from '@/components/DocumentViewerModal';
import { AmbientAlertPill } from '@/components/AmbientAlertPill';
import { AdminAnalyticsPanel } from '@/components/AdminAnalyticsPanel';
import { memberAllowsEmailCategory, pushInAppNotification } from '@/lib/notifications';

type DeskSection = 'overview' | 'properties' | 'members' | 'viewings' | 'support' | 'analytics';

const SAMPLE_IMAGES = [
  '/images/enugu-flagship-mansion.jpg',
  '/images/onitsha-gra-mansion.jpg',
  '/images/owerri-new-duplex.jpg',
  '/images/awka-ngozika-duplex.jpg',
  '/images/aba-gra-residence.jpg',
  '/images/asaba-gateway-duplex.jpg',
];

function formatNaira(amount: number): string {
  return '₦' + amount.toLocaleString('en-NG');
}

function AdminDeskContent() {
  const searchParams = useSearchParams();
  const { user, signIn } = useAuth();
  const [section, setSection] = useState<DeskSection>('overview');

  const [catalogue, setCatalogue] = useState<CatalogueItem[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [viewings, setViewings] = useState<ViewingRequest[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketRecord[]>([]);
  const [supportFilter, setSupportFilter] = useState<'all' | 'open' | 'violation_report' | 'replied'>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingTicketId, setReplyingTicketId] = useState<string | null>(null);
  const [serverAdminChecked, setServerAdminChecked] = useState(false);
  const [serverAdminAuthed, setServerAdminAuthed] = useState(false);

  // Filters
  const [propFilter, setPropFilter] = useState<'all' | CatalogueStatus>('all');
  const [propQuery, setPropQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState<'all' | MemberRole>('all');
  const [memberQuery, setMemberQuery] = useState('');

  // Property Review Dossier Modal State
  const [reviewingProperty, setReviewingProperty] = useState<CatalogueItem | null>(
    null
  );
  const [reviewImgIdx, setReviewImgIdx] = useState(0);
  const [editedPrice, setEditedPrice] = useState('');
  const [reviewNoteInput, setReviewNoteInput] = useState('');

  // Member Review Dossier Modal State
  const [reviewingMember, setReviewingMember] = useState<MemberRecord | null>(null);

  // Document Lightbox State
  const [adminViewerDoc, setAdminViewerDoc] = useState<UploadedFileRecord | null>(null);
  const [adminPhotoLightboxIdx, setAdminPhotoLightboxIdx] = useState<number | null>(null);

  // Admin Access Gate State
  const [adminLoginEmail, setAdminLoginEmail] = useState('admin@myrentnest.com');
  const [adminLoginPasscode, setAdminLoginPasscode] = useState('');
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [adminLoggingIn, setAdminLoggingIn] = useState(false);

  const handleInspectPropertyDoc = (docTitle: string, index: number) => {
    if (!reviewingProperty) return;
    const existing = reviewingProperty.attachedFiles?.find(
      (f) => f.categoryLabel === docTitle || f.name.toLowerCase().includes(docTitle.toLowerCase())
    );
    if (existing) {
      setAdminViewerDoc(existing);
    } else {
      const syntheticDoc: UploadedFileRecord = {
        id: `doc-inspect-${reviewingProperty.id}-${index}`,
        name: `${docTitle.replace(/[^a-zA-Z0-9]/g, '_')}_Official_Scan.pdf`,
        sizeBytes: 1024 * 780,
        mimeType: 'application/pdf',
        dataUrl:
          reviewingProperty.images[index % reviewingProperty.images.length] ||
          reviewingProperty.image,
        uploadedAt: reviewingProperty.submittedAt || 'Recent',
        category: 'deed_of_assignment',
        categoryLabel: docTitle,
        verificationStatus: 'unverified',
      };
      setAdminViewerDoc(syntheticDoc);
    }
  };

  const handleUpdateDocStatus = (
    fileId: string,
    status: FileVerificationStatus,
    notes?: string
  ) => {
    if (reviewingProperty) {
      const targetDoc = (reviewingProperty.attachedFiles || []).find((f) => f.id === fileId);
      HouseOneStore.updateFileVerification(reviewingProperty.id, fileId, status, notes);
      const updated = HouseOneStore.getCatalogueItemBySlug(reviewingProperty.slug);
      if (updated) setReviewingProperty(updated);

      if (reviewingProperty.ownerEmail && targetDoc) {
        const ownerMember = members.find(
          (m) => m.email.toLowerCase() === reviewingProperty.ownerEmail?.toLowerCase()
        );
        pushInAppNotification({
          recipientEmail: reviewingProperty.ownerEmail,
          recipientRole: 'owner',
          eventType: 'document_review_update',
          category: 'verification',
          priority: status === 'verified' ? 'normal' : 'urgent',
          title:
            status === 'verified'
              ? `Document verified: ${targetDoc.name}`
              : `Clarification needed: ${targetDoc.name}`,
          message:
            notes ||
            `Compliance marked ${targetDoc.name} on "${reviewingProperty.title}" as ${status.replace('_', ' ')}.`,
          href: '/list-property',
          toast: {
            title: `Document marked ${status.replace('_', ' ')}`,
            message: `${targetDoc.name} · owner notified.`,
            tone: status === 'verified' ? 'success' : 'warning',
          },
        });

        if (memberAllowsEmailCategory(ownerMember, 'listing')) {
          fetch('/api/notifications/email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: reviewingProperty.ownerEmail,
              type: 'document_review_update',
              data: {
                title: reviewingProperty.title,
                fileName: targetDoc.name,
                status,
                note: notes || '',
              },
            }),
          }).catch(() => {});
        }
      }
    }
  };

  // Add Property Modal State
  const [showNewProperty, setShowNewProperty] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPurpose, setNewPurpose] = useState<'rent' | 'sale'>('rent');
  const [newType, setNewType] = useState<CatalogueItem['propertyType']>('duplex');
  const [newState, setNewState] = useState('Enugu');
  const [newArea, setNewArea] = useState('Enugu North');
  const [newAddress, setNewAddress] = useState('');
  const [newPrice, setNewPrice] = useState('4500000');
  const [newCaution, setNewCaution] = useState('400000');
  const [newService, setNewService] = useState('500000');
  const [newLegalFee, setNewLegalFee] = useState('10');
  const [newBeds, setNewBeds] = useState('4');
  const [newBaths, setNewBaths] = useState('4');
  const [newOwner, setNewOwner] = useState('Direct Landlord Mandate');
  const [newDescription, setNewDescription] = useState('');

  const syncData = () => {
    setCatalogue(HouseOneStore.getCatalogue());
    setMembers(HouseOneStore.getMembers());
    setViewings(HouseOneStore.getViewings());
    setSupportTickets(HouseOneStore.getSupportTickets());
  };

  useEffect(() => {
    syncData();
    const tabParam = searchParams.get('tab');
    if (tabParam === 'users' || tabParam === 'members') setSection('members');
    if (tabParam === 'properties') setSection('properties');
    if (tabParam === 'viewings') setSection('viewings');
    if (tabParam === 'support') setSection('support');

    fetch('/api/auth')
      .then((res) => (res.ok ? res.json() : { authenticatedAdmin: false }))
      .then((data) => {
        setServerAdminAuthed(Boolean(data?.authenticatedAdmin));
        setServerAdminChecked(true);
      })
      .catch(() => {
        setServerAdminAuthed(false);
        setServerAdminChecked(true);
      });

    const onUpdate = () => syncData();
    window.addEventListener('houseone-store-updated', onUpdate);
    return () => window.removeEventListener('houseone-store-updated', onUpdate);
  }, [searchParams]);

  const openPropertyReview = (item: CatalogueItem) => {
    setReviewingProperty(item);
    setReviewImgIdx(0);
    setEditedPrice(String(item.price));
    setReviewNoteInput(item.reviewNotes || '');
  };

  // Property Actions
  const updateListingStatus = (
    id: string,
    status: CatalogueStatus,
    notes?: string,
    overridePrice?: number
  ) => {
    const targetItem = catalogue.find((item) => item.id === id);
    const next = catalogue.map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        status,
        price: overridePrice !== undefined && !isNaN(overridePrice) ? overridePrice : item.price,
        reviewNotes: notes !== undefined ? notes : item.reviewNotes,
      };
    });
    HouseOneStore.saveCatalogue(next);
    setCatalogue(next);
    if (reviewingProperty && reviewingProperty.id === id) {
      setReviewingProperty(null);
    }

    if (targetItem?.ownerEmail) {
      const ownerMember = members.find(
        (m) => m.email.toLowerCase() === targetItem.ownerEmail?.toLowerCase()
      );
      pushInAppNotification({
        recipientEmail: targetItem.ownerEmail,
        recipientRole: 'owner',
        eventType: 'listing_status_update',
        category: 'listing',
        priority: status === 'published' ? 'important' : 'normal',
        title:
          status === 'published'
            ? `Approved & live: ${targetItem.title}`
            : `Review update: ${targetItem.title}`,
        message:
          notes ||
          (status === 'published'
            ? 'Your direct mandate passed compliance audit and is visible to seekers.'
            : `Listing status changed to ${status}.`),
        href: status === 'published' ? `/properties/${targetItem.slug}` : '/list-property',
        toast: {
          title: `Listing ${status}`,
          message: `"${targetItem.title}" updated.`,
          tone: status === 'published' ? 'success' : 'info',
        },
      });

      if (memberAllowsEmailCategory(ownerMember, 'listing')) {
        fetch('/api/notifications/email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: targetItem.ownerEmail,
            type: 'listing_status_update',
            data: {
              title: targetItem.title,
              slug: targetItem.slug,
              status,
              note: notes || '',
            },
          }),
        }).catch(() => {});
      }
    } else {
      HouseOneStore.emitToast({
        title: `Listing ${status}`,
        message: `"${targetItem?.title || id}" updated.`,
        tone: status === 'published' ? 'success' : 'info',
      });
    }

    // Notify seekers who saved this listing if price or availability changed
    if (
      targetItem &&
      ((overridePrice !== undefined && !isNaN(overridePrice) && overridePrice !== targetItem.price) ||
        status === 'unpublished')
    ) {
      const nextPrice =
        overridePrice !== undefined && !isNaN(overridePrice) ? overridePrice : targetItem.price;
      const changeSummary =
        status === 'unpublished'
          ? 'This shortlisted rental was temporarily paused or marked unavailable.'
          : `Locked annual rent updated from ₦${targetItem.price.toLocaleString()} to ₦${nextPrice.toLocaleString()}.`;

      members
        .filter((m) => (m.savedProperties || []).includes(targetItem.slug))
        .forEach((seeker) => {
          pushInAppNotification({
            recipientEmail: seeker.email,
            recipientRole: 'seeker',
            eventType: 'saved_property_updated',
            category: 'saved_match',
            priority: 'normal',
            title: `Saved home update: ${targetItem.title}`,
            message: changeSummary,
            href: `/properties/${targetItem.slug}`,
          });

          if (memberAllowsEmailCategory(seeker, 'saved_match')) {
            fetch('/api/notifications/email', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: seeker.email,
                type: 'saved_property_updated',
                data: {
                  title: targetItem.title,
                  slug: targetItem.slug,
                  rentPrice: nextPrice,
                  changeSummary,
                },
              }),
            }).catch(() => {});
          }
        });
    }
  };

  const toggleFeatured = (id: string) => {
    const next = catalogue.map((item) =>
      item.id === id ? { ...item, featured: !item.featured } : item
    );
    HouseOneStore.saveCatalogue(next);
    setCatalogue(next);
    if (reviewingProperty && reviewingProperty.id === id) {
      const updated = next.find((i) => i.id === id) || null;
      setReviewingProperty(updated);
    }
  };

  const removeListing = (id: string) => {
    const next = catalogue.filter((item) => item.id !== id);
    HouseOneStore.saveCatalogue(next);
    setCatalogue(next);
    if (reviewingProperty && reviewingProperty.id === id) {
      setReviewingProperty(null);
    }
  };

  const handleCreateProperty = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim() || '4-Bedroom Detached Duplex';
    const slugBase = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const imgPick = SAMPLE_IMAGES[catalogue.length % SAMPLE_IMAGES.length];

    const created: CatalogueItem = {
      id: `prop-${Date.now()}`,
      title: cleanTitle,
      slug: `${slugBase}-${Date.now().toString().slice(-4)}`,
      purpose: newPurpose,
      propertyType: newType,
      propertyTypeLabel:
        newType === 'flat_apartment'
          ? 'Flat / Apartment'
          : newType === 'detached_mansion'
          ? 'Detached Mansion'
          : 'Duplex',
      state: newState,
      lga: newArea.trim() || `${newState} Central`,
      area: newArea.trim() || `${newState} Central`,
      address: newAddress.trim() || `${newArea}, ${newState}`,
      landmark: '',
      price: Number(newPrice) || 4500000,
      serviceCharge: Number(newService) || 0,
      cautionFee: Number(newCaution) || 0,
      legalFeePct: Number(newLegalFee) || 0,
      agencyFeePct: 0,
      bedrooms: Number(newBeds) || 4,
      bathrooms: Number(newBaths) || 4,
      toilets: (Number(newBaths) || 4) + 1,
      parkingSpaces: 3,
      sizeSqm: 280,
      description:
        newDescription.trim() ||
        `Verified ${cleanTitle} located in ${newArea}, ${newState}. Direct landlord mandate with locked pricing and zero viewing fees.`,
      amenities: [
        'Pre-paid Electricity Meter',
        'Borehole Water System',
        'Gated Compound Security',
        'Allocated Car Parking',
      ],
      legalDocuments: [
        'Direct Landlord Mandate Agreement',
        'Verified Title Deed / C of O',
        'Approved Survey Plan',
      ],
      image: imgPick,
      images: [imgPick, SAMPLE_IMAGES[(catalogue.length + 1) % SAMPLE_IMAGES.length]],
      ownerName: newOwner.trim() || 'Direct Landlord',
      ownerCapacity: 'Direct Mandate',
      ownerPhone: '2348030000000',
      status: 'published',
      featured: false,
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    const next = [created, ...catalogue];
    HouseOneStore.saveCatalogue(next);
    setCatalogue(next);
    setShowNewProperty(false);
    setNewTitle('');
    setNewAddress('');
    setNewDescription('');
  };

  // Member Actions
  const updateMemberStatus = (id: string, status: MemberRecord['status']) => {
    const targetMember = members.find((m) => m.id === id);
    const next = members.map((m) => (m.id === id ? { ...m, status } : m));
    HouseOneStore.saveMembers(next);
    setMembers(next);
    if (reviewingMember && reviewingMember.id === id) {
      setReviewingMember(next.find((m) => m.id === id) || null);
    }
    if (targetMember?.email) {
      pushInAppNotification({
        recipientEmail: targetMember.email,
        recipientRole: targetMember.role,
        eventType: 'account_status_update',
        category: 'security',
        priority: status === 'suspended' ? 'urgent' : 'normal',
        title:
          status === 'suspended'
            ? 'Account suspended pending review'
            : 'Account verified & active',
        message:
          targetMember.adminAuditNotes ||
          `Compliance updated your account standing to ${status}.`,
        href: '/profile',
        toast: {
          title: `User status: ${status}`,
          message: `${targetMember.firstName} ${targetMember.lastName} notified.`,
          tone: status === 'suspended' ? 'warning' : 'success',
        },
      });
      fetch('/api/notifications/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: targetMember.email,
          type: 'account_status_update',
          data: {
            name: `${targetMember.firstName} ${targetMember.lastName}`.trim(),
            status,
            note: targetMember.adminAuditNotes || '',
          },
        }),
      }).catch(() => {});
    }
  };

  const updateMemberRole = (id: string, role: MemberRole) => {
    const next = members.map((m) => (m.id === id ? { ...m, role } : m));
    HouseOneStore.saveMembers(next);
    setMembers(next);
    if (reviewingMember && reviewingMember.id === id) {
      setReviewingMember(next.find((m) => m.id === id) || null);
    }
  };

  const removeMember = (id: string) => {
    const next = members.filter((m) => m.id !== id);
    HouseOneStore.saveMembers(next);
    setMembers(next);
    if (reviewingMember && reviewingMember.id === id) {
      setReviewingMember(null);
    }
  };

  // Viewing Actions
  const updateViewingStatus = (id: string, status: ViewingRequest['status']) => {
    const targetViewing = viewings.find((v) => v.id === id);
    const next = viewings.map((v) => (v.id === id ? { ...v, status } : v));
    HouseOneStore.saveViewings(next);
    setViewings(next);

    if (targetViewing && (status === 'confirmed' || status === 'completed' || status === 'declined')) {
      if (targetViewing.seekerEmail) {
        pushInAppNotification({
          recipientEmail: targetViewing.seekerEmail,
          recipientRole: 'seeker',
          eventType: 'viewing_status_update',
          category: 'viewing',
          priority: status === 'confirmed' ? 'important' : 'normal',
          title:
            status === 'confirmed'
              ? `Viewing confirmed: ${targetViewing.propertyTitle}`
              : `Viewing ${status}: ${targetViewing.propertyTitle}`,
          message: `${targetViewing.proposedDate} (${targetViewing.timeSlot}) · ₦0 viewing fee.`,
          href: '/dashboard',
          toast: {
            title: `Viewing marked ${status}`,
            message: `${targetViewing.seekerName} notified.`,
            tone: 'success',
          },
        });
      }

      fetch('/api/viewings/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: targetViewing.id,
          propertyTitle: targetViewing.propertyTitle,
          seekerName: targetViewing.seekerName,
          seekerEmail: targetViewing.seekerEmail,
          proposedDate: targetViewing.proposedDate,
          timeSlot: targetViewing.timeSlot,
          status,
          note: targetViewing.ownerResponseNote || '',
        }),
      }).catch(() => {});

      // Post-inspection availability check for property owner
      if (status === 'completed') {
        const listing = catalogue.find((c) => c.slug === targetViewing.propertySlug);
        if (listing?.ownerEmail) {
          pushInAppNotification({
            recipientEmail: listing.ownerEmail,
            recipientRole: 'owner',
            eventType: 'listing_availability_check',
            category: 'listing',
            priority: 'normal',
            title: `Post-inspection check: ${listing.title}`,
            message: 'Still available or now let? Keep your listing status accurate in Dashboard.',
            href: '/dashboard',
          });
          fetch('/api/notifications/email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: listing.ownerEmail,
              type: 'listing_availability_check',
              data: {
                propertyTitle: listing.title,
                ownerName: listing.ownerName,
              },
            }),
          }).catch(() => {});
        }
      }
    }
  };

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoginError(null);
    setAdminLoggingIn(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'admin-login',
          email: adminLoginEmail.trim().toLowerCase(),
          password: adminLoginPasscode,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.success || !payload.member) {
        setAdminLoginError(payload.error || 'Invalid compliance credentials.');
        setAdminLoggingIn(false);
        return;
      }
      signIn(payload.member);
      setServerAdminAuthed(true);
      setServerAdminChecked(true);
      setAdminLoggingIn(false);
    } catch {
      setAdminLoginError('Authentication request failed. Please try again.');
      setAdminLoggingIn(false);
    }
  };

  const handleSendSupportReply = async (
    ticket: SupportTicketRecord,
    targetStatus: 'replied' | 'resolved' = 'replied'
  ) => {
    const replyText = (replyDrafts[ticket.id] || '').trim();
    if (!replyText) return;
    setReplyingTicketId(ticket.id);

    try {
      await fetch('/api/support/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: ticket.id,
          senderEmail: ticket.senderEmail,
          topic: ticket.topic,
          replyMessage: replyText,
          status: targetStatus,
        }),
      });
    } catch {
      // fallback smoothly
    }

    const officerName = user ? `${user.firstName} ${user.lastName}`.trim() : 'MyRentNest Compliance Desk';
    HouseOneStore.replyToSupportTicket(ticket.id, replyText, targetStatus, officerName);
    setSupportTickets(HouseOneStore.getSupportTickets());

    if (ticket.senderEmail) {
      pushInAppNotification({
        recipientEmail: ticket.senderEmail,
        recipientRole: 'all',
        eventType: 'support_ticket_update',
        category: 'support',
        priority: 'important',
        title: `Reply on ticket #${ticket.id}: ${ticket.topic}`,
        message: replyText,
        href: '/support',
      });
    }

    HouseOneStore.emitToast({
      title: `Reply sent for #${ticket.id}`,
      message: ticket.senderEmail
        ? `User notified at ${ticket.senderEmail} and via in-app bell.`
        : 'Ticket updated in Support Inbox.',
      tone: 'success',
    });

    setReplyDrafts((prev) => ({ ...prev, [ticket.id]: '' }));
    setReplyingTicketId(null);
  };

  const publishedCount = catalogue.filter((c) => c.status === 'published').length;
  const pendingListings = catalogue.filter((c) => c.status === 'pending');
  const pendingMembers = members.filter((m) => m.status === 'pending');
  const pendingViewings = viewings.filter((v) => v.status === 'pending');

  const filteredCatalogue = catalogue.filter((item) => {
    if (propFilter !== 'all' && item.status !== propFilter) return false;
    if (propQuery.trim()) {
      const q = propQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.area.toLowerCase().includes(q) ||
        item.state.toLowerCase().includes(q) ||
        item.ownerName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredMembers = members.filter((m) => {
    if (memberFilter !== 'all' && m.role !== memberFilter) return false;
    if (memberQuery.trim()) {
      const q = memberQuery.toLowerCase();
      return (
        `${m.firstName} ${m.lastName}`.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.city.toLowerCase().includes(q) ||
        (m.businessName || '').toLowerCase().includes(q) ||
        (m.phone || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openSupportTicketsCount = supportTickets.filter((t) => t.status === 'open').length;

  const filteredSupportTickets = supportTickets.filter((t) => {
    if (supportFilter === 'open') return t.status === 'open';
    if (supportFilter === 'violation_report') return t.kind === 'violation_report';
    if (supportFilter === 'replied') return t.status === 'replied' || t.status === 'resolved';
    return true;
  });

  if (!serverAdminChecked) {
    return (
      <div className="bg-paper min-h-[75vh] flex items-center justify-center text-xs font-mono uppercase tracking-widest text-ink-600">
        Checking admin session…
      </div>
    );
  }

  if (!user || user.role !== 'admin' || !serverAdminAuthed) {
    return (
      <div className="bg-paper min-h-[85vh] flex items-center justify-center px-4 py-12 sm:py-16 text-ink">
        <div className="max-w-md w-full rounded-[28px] bg-white border border-ink/10 p-7 sm:p-10 shadow-[0_20px_50px_-28px_rgba(22,20,15,0.16)] space-y-6">
          <div className="space-y-2 border-b border-ink/10 pb-5">
            <span className="inline-block font-mono text-[11px] uppercase tracking-[0.16em] text-forest-800 font-semibold">
              Admin Access
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl leading-[1.08] tracking-[-0.02em] text-ink">
              Admin Sign In.
            </h1>
            <p className="text-[13.5px] text-ink-600 leading-relaxed">
              Sign in with your MyRentNest admin credentials to manage listings, verifications, and support tickets.
            </p>
          </div>

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-[13px] font-semibold text-ink mb-1.5">
                Admin email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={adminLoginEmail}
                onChange={(e) => setAdminLoginEmail(e.target.value)}
                placeholder="admin@myrentnest.com"
                className="w-full px-4 py-3 bg-paper border border-ink/12 rounded-xl text-base sm:text-[15px] text-ink focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-ink mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={adminLoginPasscode}
                onChange={(e) => setAdminLoginPasscode(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-4 py-3 bg-paper border border-ink/12 rounded-xl text-base sm:text-[15px] text-ink focus:outline-none focus:border-ink"
              />
            </div>

            {adminLoginError && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-2.5 text-[13px] text-ink">
                {adminLoginError}
              </div>
            )}

            <button
              type="submit"
              disabled={adminLoggingIn}
              className="w-full rounded-full bg-ink px-6 py-3.5 text-[14px] font-semibold text-white hover:bg-forest-900 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {adminLoggingIn ? 'Signing in…' : 'Sign in to Admin Desk →'}
            </button>
          </form>

          <div className="pt-2 text-center">
            <Link
              href="/properties"
              className="text-[13px] font-medium text-ink-600 hover:text-ink underline"
            >
              ← Return to verified rentals
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper min-h-screen text-ink pb-24">

      {/* Editorial Header */}
      <section className="container-x pt-8 sm:pt-12 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-[13px] font-medium text-ink-600">
              Operations & Mandate Desk
            </p>
            <h1 className="mt-2 font-serif text-4xl leading-[1.06] tracking-[-0.02em] text-ink sm:text-5xl">
              Admin Desk.
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/emails"
              className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-[14px] font-semibold text-ink transition-colors hover:bg-paper-100"
            >
              Email templates
            </Link>
            <Link
              href="/list-property"
              className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-[14px] font-semibold text-ink transition-colors hover:bg-paper-100"
            >
              Owner submission form
            </Link>
            <button
              type="button"
              onClick={() => setShowNewProperty(true)}
              className="rounded-full bg-ink px-6 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-ink-800 cursor-pointer"
            >
              + Add property
            </button>
          </div>
        </div>

        <AmbientAlertPill forceAdmin className="mt-6" />

        {/* Clean Hairline Section Navigation */}
        <nav
          aria-label="Admin sections"
          className="mt-8 flex items-center gap-8 border-b border-ink/10 overflow-x-auto"
        >
          {[
            { id: 'overview' as DeskSection, label: 'Overview', count: null },
            {
              id: 'properties' as DeskSection,
              label: 'Properties',
              count: catalogue.length,
            },
            { id: 'members' as DeskSection, label: 'Users', count: members.length },
            {
              id: 'viewings' as DeskSection,
              label: 'Viewings',
              count: viewings.length,
            },
            {
              id: 'support' as DeskSection,
              label: 'Support',
              count: openSupportTicketsCount,
            },
            {
              id: 'analytics' as DeskSection,
              label: 'Analytics',
              count: null,
            },
          ].map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`relative pb-4 text-[15px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'text-ink' : 'text-ink-600 hover:text-ink'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span className="ml-2 font-mono text-[12px] text-ink-600 tabular-nums">
                    {tab.count}
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-amber-400" />
                )}
              </button>
            );
          })}
        </nav>
      </section>

      {/* ───────────── 01. OVERVIEW ───────────── */}
      {section === 'overview' && (
        <section className="container-x space-y-14">
          {/* 4-Column Architectural Ledger Metrics */}
          <dl className="grid grid-cols-2 lg:grid-cols-4 border-y border-ink/10 divide-y lg:divide-y-0 lg:divide-x divide-ink/10 bg-white rounded-3xl overflow-hidden">
            <div className="p-6 sm:p-8">
              <dt className="text-[13px] text-ink-600">Published homes</dt>
              <dd className="mt-2 font-serif text-4xl sm:text-5xl text-ink tabular-nums">
                {publishedCount}
              </dd>
              <p className="mt-2 text-[12px] text-forest-700 font-medium">
                Live in public search
              </p>
            </div>

            <div className="p-6 sm:p-8">
              <dt className="text-[13px] text-ink-600">Awaiting review</dt>
              <dd className="mt-2 font-serif text-4xl sm:text-5xl text-ink tabular-nums">
                {pendingListings.length}
              </dd>
              <p className="mt-2 text-[12px] text-ink-600">
                Submitted by landlords & agents
              </p>
            </div>

            <div className="p-6 sm:p-8">
              <dt className="text-[13px] text-ink-600">Registered users</dt>
              <dd className="mt-2 font-serif text-4xl sm:text-5xl text-ink tabular-nums">
                {members.length}
              </dd>
              <p className="mt-2 text-[12px] text-ink-600">
                {pendingMembers.length} agent(s) awaiting approval
              </p>
            </div>

            <div className="p-6 sm:p-8">
              <dt className="text-[13px] text-ink-600">Viewing bookings</dt>
              <dd className="mt-2 font-serif text-4xl sm:text-5xl text-ink tabular-nums">
                {viewings.length}
              </dd>
              <p className="mt-2 text-[12px] text-ink-600">
                {pendingViewings.length} awaiting confirmation
              </p>
            </div>
          </dl>

          {/* Split View: Pending Listings + Recent Users */}
          <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Left: Properties Awaiting Review */}
            <div className="space-y-5">
              <div className="flex items-baseline justify-between border-b border-ink/10 pb-3">
                <h2 className="font-serif text-2xl sm:text-3xl text-ink">
                  Listings awaiting review
                </h2>
                <button
                  type="button"
                  onClick={() => setSection('properties')}
                  className="text-[14px] font-semibold text-ink underline decoration-amber-400 decoration-2 underline-offset-4 hover:decoration-ink cursor-pointer"
                >
                  All properties →
                </button>
              </div>

              {pendingListings.length === 0 ? (
                <div className="rounded-3xl bg-white border border-ink/10 p-8 text-[15px] text-ink-600">
                  Every submitted listing has been reviewed.
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingListings.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-3xl bg-white border border-ink/10 p-5 sm:p-6 space-y-4 transition-colors hover:border-ink/25"
                    >
                      <div className="flex flex-col sm:flex-row gap-5 items-start">
                        <button
                          type="button"
                          onClick={() => openPropertyReview(item)}
                          className="relative group shrink-0 overflow-hidden rounded-2xl bg-paper-100 cursor-pointer"
                        >
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-24 w-32 object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute bottom-1.5 right-1.5 rounded-md bg-ink/80 px-2 py-0.5 text-[10px] font-mono text-white">
                            {item.images.length} photos
                          </span>
                        </button>

                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] text-ink-600">
                            {item.area}, {item.state} · Submitted by {item.ownerName}
                          </p>
                          <button
                            type="button"
                            onClick={() => openPropertyReview(item)}
                            className="mt-0.5 text-left font-serif text-xl text-ink hover:underline decoration-amber-400 underline-offset-4 cursor-pointer"
                          >
                            {item.title}
                          </button>
                          <p className="mt-1 font-serif text-lg text-ink tabular-nums">
                            {formatNaira(item.price)}{' '}
                            <span className="font-sans text-[12px] text-ink-600">
                              {item.purpose === 'rent' ? 'a year' : 'outright'} ·{' '}
                              {item.bedrooms} bed · {item.bathrooms} bath
                            </span>
                          </p>
                          <p className="mt-1.5 text-[12px] text-ink-600">
                            Papers attached: {item.legalDocuments.slice(0, 2).join(' · ')}
                            {item.legalDocuments.length > 2 &&
                              ` (+${item.legalDocuments.length - 2} more)`}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3.5">
                        <button
                          type="button"
                          onClick={() => openPropertyReview(item)}
                          className="text-[13px] font-semibold text-ink underline decoration-amber-400 decoration-2 underline-offset-4 hover:decoration-ink cursor-pointer"
                        >
                          Inspect photos, fee breakdown & papers →
                        </button>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => openPropertyReview(item)}
                            className="px-4 py-2 rounded-full border border-ink/15 text-[13px] font-semibold text-ink hover:bg-paper-100 cursor-pointer"
                          >
                            Review dossier
                          </button>
                          <button
                            type="button"
                            onClick={() => updateListingStatus(item.id, 'published')}
                            className="px-5 py-2 rounded-full bg-forest text-white text-[13px] font-semibold hover:bg-forest-700 cursor-pointer"
                          >
                            Approve & publish
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Recent Registered Users */}
            <div className="space-y-5">
              <div className="flex items-baseline justify-between border-b border-ink/10 pb-3">
                <h2 className="font-serif text-2xl sm:text-3xl text-ink">
                  Newest users
                </h2>
                <button
                  type="button"
                  onClick={() => setSection('members')}
                  className="text-[14px] font-semibold text-ink underline decoration-amber-400 decoration-2 underline-offset-4 hover:decoration-ink cursor-pointer"
                >
                  All users →
                </button>
              </div>

              <div className="rounded-3xl bg-white border border-ink/10 divide-y divide-ink/10">
                {members.slice(0, 6).map((m) => {
                  const userHomes = catalogue.filter(
                    (c) =>
                      c.ownerEmail?.toLowerCase() === m.email.toLowerCase() ||
                      c.ownerName.toLowerCase().includes(m.firstName.toLowerCase())
                  );
                  const pendingHomes = userHomes.filter((c) => c.status === 'pending');
                  const publishedHomes = userHomes.filter((c) => c.status === 'published');

                  return (
                    <div
                      key={m.id}
                      className="p-4 sm:p-5 flex items-center justify-between gap-4"
                    >
                      <button
                        type="button"
                        onClick={() => setReviewingMember(m)}
                        className="min-w-0 text-left group cursor-pointer"
                      >
                        <p className="text-[15px] font-semibold text-ink truncate group-hover:underline decoration-amber-400 underline-offset-4">
                          {m.firstName} {m.lastName}
                          {m.businessName && (
                            <span className="font-normal text-ink-600">
                              {' '}
                              · {m.businessName}
                            </span>
                          )}
                        </p>
                        <p className="text-[13px] text-ink-600 truncate">
                          {m.email} · {m.city}
                          {m.listerType && ` · ${m.listerType === 'landlord' ? 'Direct Owner' : m.listerType === 'agent' ? 'Independent Agent' : 'Caretaker'}`}
                        </p>
                      </button>

                      <div className="shrink-0 flex items-center gap-2.5">
                        {m.status === 'suspended' ? (
                          <span className="rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-[11px] font-semibold text-rose-800 font-mono">
                            Suspended
                          </span>
                        ) : m.role === 'owner' ? (
                          pendingHomes.length > 0 ? (
                            <span className="rounded-full bg-amber-50 border border-amber-300 px-3 py-1 text-[11px] font-semibold text-amber-900 font-mono">
                              {pendingHomes.length} in review
                            </span>
                          ) : publishedHomes.length > 0 ? (
                            <span className="rounded-full bg-forest-50 border border-forest-200 px-3 py-1 text-[11px] font-semibold text-forest-700 font-mono">
                              Verified Lister
                            </span>
                          ) : (
                            <span className="rounded-full bg-paper border border-ink/10 px-3 py-1 text-[11px] font-medium text-ink-600 font-mono">
                              Lister
                            </span>
                          )
                        ) : m.role === 'admin' ? (
                          <span className="rounded-full bg-amber-100 border border-amber-200 px-2.5 py-1 text-[11px] font-bold text-ink font-mono uppercase">
                            Admin
                          </span>
                        ) : (
                          <span className="rounded-full bg-paper border border-ink/10 px-3 py-1 text-[11px] font-medium text-ink-600 font-mono">
                            Seeker
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => setReviewingMember(m)}
                          className="rounded-full border border-ink/15 px-3.5 py-1.5 text-[12px] font-semibold text-ink hover:bg-paper-100 cursor-pointer"
                        >
                          Inspect →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ───────────── 02. PROPERTIES CATALOGUE ───────────── */}
      {section === 'properties' && (
        <section className="container-x space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All homes' },
                  { id: 'published', label: 'Published' },
                  { id: 'pending', label: 'Awaiting review' },
                  { id: 'unpublished', label: 'Unpublished' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPropFilter(f.id)}
                  className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                    propFilter === f.id
                      ? 'bg-ink text-white'
                      : 'bg-white border border-ink/10 text-ink-600 hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={propQuery}
              onChange={(e) => setPropQuery(e.target.value)}
              placeholder="Search title, city, or owner..."
              className="w-full sm:w-72 px-4 py-2.5 bg-white border border-ink/15 rounded-full text-[14px] text-ink focus:outline-none focus:border-ink"
            />
          </div>

          <div className="rounded-3xl bg-white border border-ink/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-ink/10 text-[12px] font-mono uppercase text-ink-600">
                    <th className="py-4 px-6">Property</th>
                    <th className="py-4 px-4">Location</th>
                    <th className="py-4 px-4">Locked price</th>
                    <th className="py-4 px-4">Mandate holder</th>
                    <th className="py-4 px-4">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10 text-[14px]">
                  {filteredCatalogue.map((item) => (
                    <tr key={item.id} className="hover:bg-paper/60">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => openPropertyReview(item)}
                            className="shrink-0 overflow-hidden rounded-xl bg-paper-100 cursor-pointer h-14 w-20 flex items-center justify-center border border-ink/10"
                          >
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.title}
                                className="h-14 w-20 object-cover"
                              />
                            ) : (
                              <span className="text-[10px] font-mono text-ink-500">No photo</span>
                            )}
                          </button>
                          <div>
                            <button
                              type="button"
                              onClick={() => openPropertyReview(item)}
                              className="text-left font-serif text-lg text-ink hover:underline decoration-amber-400 underline-offset-4 cursor-pointer"
                            >
                              {item.title}
                            </button>
                            <p className="text-[12px] text-ink-600">
                              {item.bedrooms} bed · {item.bathrooms} bath · For{' '}
                              {item.purpose}
                              {item.featured && (
                                <span className="ml-2 font-semibold text-amber-800">
                                  · Featured
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-medium text-ink">{item.area}</p>
                        <p className="text-[12px] text-ink-600">{item.state}</p>
                      </td>

                      <td className="py-4 px-4 font-serif text-lg text-ink tabular-nums">
                        {formatNaira(item.price)}
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-medium text-ink">{item.ownerName}</p>
                        <p className="text-[12px] text-ink-600">
                          {item.ownerCapacity || item.ownerPhone}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        {item.status === 'published' && (
                          <span className="text-[13px] font-semibold text-forest-700">
                            Published
                          </span>
                        )}
                        {item.status === 'pending' && (
                          <span className="text-[13px] font-semibold text-amber-800">
                            Awaiting review
                          </span>
                        )}
                        {item.status === 'unpublished' && (
                          <span className="text-[13px] text-ink-600">Unpublished</span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-right whitespace-nowrap space-x-4 text-[13px] font-semibold">
                        <button
                          type="button"
                          onClick={() => openPropertyReview(item)}
                          className="text-ink underline decoration-amber-400 decoration-2 underline-offset-4 hover:decoration-ink cursor-pointer"
                        >
                          Review
                        </button>

                        {item.status !== 'published' ? (
                          <button
                            type="button"
                            onClick={() => updateListingStatus(item.id, 'published')}
                            className="text-forest-700 hover:underline cursor-pointer"
                          >
                            Approve
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateListingStatus(item.id, 'unpublished')}
                            className="text-ink-600 hover:text-ink cursor-pointer"
                          >
                            Unpublish
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleFeatured(item.id)}
                          className="text-ink-600 hover:text-ink cursor-pointer"
                        >
                          {item.featured ? 'Unfeature' : 'Feature'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ───────────── 03. USERS DIRECTORY ───────────── */}
      {section === 'members' && (
        <section className="container-x space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All users' },
                  { id: 'seeker', label: 'Home seekers' },
                  { id: 'owner', label: 'Landlords & agents' },
                  { id: 'admin', label: 'Admins' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMemberFilter(f.id)}
                  className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                    memberFilter === f.id
                      ? 'bg-ink text-white'
                      : 'bg-white border border-ink/10 text-ink-600 hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
              placeholder="Search name, email, phone, or city..."
              className="w-full sm:w-72 px-4 py-2.5 bg-white border border-ink/15 rounded-full text-[14px] text-ink focus:outline-none focus:border-ink"
            />
          </div>

          <div className="rounded-3xl bg-white border border-ink/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-ink/10 text-[12px] font-mono uppercase text-ink-600">
                    <th className="py-4 px-6">Name & business</th>
                    <th className="py-4 px-4">Contact</th>
                    <th className="py-4 px-4">City</th>
                    <th className="py-4 px-4">Role</th>
                    <th className="py-4 px-4">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10 text-[14px]">
                  {filteredMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-paper/60">
                      <td className="py-4 px-6">
                        <button
                          type="button"
                          onClick={() => setReviewingMember(m)}
                          className="text-left font-serif text-lg text-ink hover:underline decoration-amber-400 underline-offset-4 cursor-pointer"
                        >
                          {m.firstName} {m.lastName}
                        </button>
                        <p className="text-[12px] text-ink-600">
                          {m.businessName
                            ? m.businessName
                            : `Joined ${m.joinedAt}`}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <p className="text-ink">{m.email}</p>
                        <p className="text-[12px] text-ink-600">{m.phone}</p>
                      </td>

                      <td className="py-4 px-4 text-ink">{m.city}</td>

                      <td className="py-4 px-4">
                        <select
                          value={m.role}
                          onChange={(e) =>
                            updateMemberRole(m.id, e.target.value as MemberRole)
                          }
                          className="bg-paper border border-ink/12 rounded-lg px-2.5 py-1 text-[13px] font-medium text-ink"
                        >
                          <option value="seeker">Home seeker</option>
                          <option value="owner">Landlord / Agent</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      <td className="py-4 px-4">
                        {m.status === 'suspended' ? (
                          <span className="text-[12px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200 font-mono">
                            Suspended
                          </span>
                        ) : m.role === 'owner' ? (
                          (() => {
                            const userHomes = catalogue.filter(
                              (c) =>
                                c.ownerEmail?.toLowerCase() === m.email.toLowerCase() ||
                                c.ownerName.toLowerCase().includes(m.firstName.toLowerCase())
                            );
                            const pendingHomes = userHomes.filter((c) => c.status === 'pending');
                            const publishedHomes = userHomes.filter((c) => c.status === 'published');
                            if (pendingHomes.length > 0) {
                              return (
                                <span className="text-[12px] font-semibold text-amber-900 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-300 font-mono">
                                  {pendingHomes.length} in review
                                </span>
                              );
                            }
                            if (publishedHomes.length > 0) {
                              return (
                                <span className="text-[12px] font-semibold text-forest-700 bg-forest-50 px-2.5 py-1 rounded-full border border-forest-200 font-mono">
                                  Verified Lister ({publishedHomes.length})
                                </span>
                              );
                            }
                            return (
                              <span className="text-[12px] font-medium text-forest-700 font-mono">
                                Active Lister
                              </span>
                            );
                          })()
                        ) : m.role === 'admin' ? (
                          <span className="text-[12px] font-bold text-ink bg-amber-100 px-2.5 py-1 rounded-full font-mono uppercase">
                            Admin
                          </span>
                        ) : (
                          <span className="text-[12px] font-medium text-ink-600 font-mono">
                            Active Seeker
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-right whitespace-nowrap space-x-4 text-[13px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setReviewingMember(m)}
                          className="text-ink underline decoration-amber-400 decoration-2 underline-offset-4 hover:decoration-ink cursor-pointer"
                        >
                          Inspect
                        </button>
                        {m.status === 'suspended' ? (
                          <button
                            type="button"
                            onClick={() => updateMemberStatus(m.id, 'active')}
                            className="text-forest-700 hover:underline cursor-pointer"
                          >
                            Re-activate
                          </button>
                        ) : m.role !== 'admin' ? (
                          <button
                            type="button"
                            onClick={() => updateMemberStatus(m.id, 'suspended')}
                            className="text-ink-600 hover:text-rose-700 cursor-pointer"
                          >
                            Suspend
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ───────────── 04. VIEWING APPOINTMENTS ───────────── */}
      {section === 'viewings' && (
        <section className="container-x space-y-6">
          <div className="rounded-3xl bg-white border border-ink/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-ink/10 text-[12px] font-mono uppercase text-ink-600">
                    <th className="py-4 px-6">Property</th>
                    <th className="py-4 px-4">Prospective tenant</th>
                    <th className="py-4 px-4">Requested slot</th>
                    <th className="py-4 px-4">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10 text-[14px]">
                  {viewings.map((v) => (
                    <tr key={v.id} className="hover:bg-paper/60">
                      <td className="py-4 px-6">
                        <Link
                          href={`/properties/${v.propertySlug}`}
                          className="font-serif text-lg text-ink hover:underline decoration-amber-400 underline-offset-4"
                        >
                          {v.propertyTitle}
                        </Link>
                        <p className="text-[12px] text-ink-600">{v.propertyArea}</p>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-medium text-ink">{v.seekerName}</p>
                        <p className="text-[12px] text-ink-600">
                          {v.seekerPhone} · {v.seekerEmail}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-medium text-ink">{v.proposedDate}</p>
                        <p className="text-[12px] text-ink-600">{v.timeSlot}</p>
                      </td>

                      <td className="py-4 px-4">
                        {v.status === 'pending' && (
                          <span className="text-[13px] font-semibold text-amber-800">
                            Awaiting confirmation
                          </span>
                        )}
                        {v.status === 'confirmed' && (
                          <span className="text-[13px] font-semibold text-forest-700">
                            Confirmed
                          </span>
                        )}
                        {v.status === 'completed' && (
                          <span className="text-[13px] text-ink-600">Completed</span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-right whitespace-nowrap space-x-4 text-[13px] font-semibold">
                        {v.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => updateViewingStatus(v.id, 'confirmed')}
                            className="text-forest-700 underline decoration-forest-700/40 underline-offset-4 hover:decoration-forest-700 cursor-pointer"
                          >
                            Confirm slot
                          </button>
                        )}
                        {v.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => updateViewingStatus(v.id, 'completed')}
                            className="text-ink-600 hover:text-ink cursor-pointer"
                          >
                            Mark completed
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ───────────── 05. SUPPORT TICKETS & REPLIES ───────────── */}
      {section === 'analytics' && (
        <section className="container-x pt-8">
          <AdminAnalyticsPanel
            catalogue={catalogue}
            members={members}
            viewings={viewings}
            supportTickets={supportTickets}
            adminEmail={user?.email || 'admin@myrentnest.com'}
          />
        </section>
      )}

      {section === 'support' && (
        <section className="container-x space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl text-ink">Support Inbox &amp; Violation Reports</h2>
              <p className="text-[13px] text-ink-600">
                Reply directly to user enquiries and ₦0 inspection violation reports. Replies dispatch to user email and notification bell.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              {[
                { id: 'all' as const, label: `All (${supportTickets.length})` },
                { id: 'open' as const, label: `Open (${openSupportTicketsCount})` },
                {
                  id: 'violation_report' as const,
                  label: `Violations (${supportTickets.filter((t) => t.kind === 'violation_report').length})`,
                },
                {
                  id: 'replied' as const,
                  label: `Replied (${supportTickets.filter((t) => t.status !== 'open').length})`,
                },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSupportFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-full border cursor-pointer transition-colors ${
                    supportFilter === f.id
                      ? 'bg-ink text-white border-ink'
                      : 'bg-white text-ink-600 border-ink/15 hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredSupportTickets.length === 0 ? (
            <div className="rounded-3xl bg-white border border-ink/10 p-10 text-center text-sm text-ink-600">
              No support tickets in this view.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSupportTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="rounded-3xl bg-white border border-ink/10 p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-ink">#{ticket.id}</span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            ticket.kind === 'violation_report'
                              ? 'bg-red-50 text-red-800 border border-red-200'
                              : 'bg-paper-100 text-ink border border-ink/15'
                          }`}
                        >
                          {ticket.kind === 'violation_report' ? '₦0 Fee Violation' : 'Enquiry'}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            ticket.status === 'open'
                              ? 'bg-amber-50 text-amber-900 border border-amber-200'
                              : 'bg-forest-50 text-forest-800 border border-forest-200'
                          }`}
                        >
                          {ticket.status}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl text-ink">{ticket.topic}</h3>
                      <p className="text-xs text-ink-600">
                        From: <strong className="text-ink">{ticket.senderName || 'User'}</strong>
                        {ticket.senderEmail ? ` · ${ticket.senderEmail}` : ''}
                        {ticket.senderPhone ? ` · ${ticket.senderPhone}` : ''}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-ink-600">
                      {ticket.createdAt.slice(0, 10)}
                    </span>
                  </div>

                  <p className="text-[14px] text-ink-800 leading-relaxed bg-paper p-4 rounded-2xl border border-ink/10">
                    {ticket.message}
                  </p>

                  {ticket.kind === 'violation_report' && (
                    <div className="flex flex-wrap gap-4 text-xs text-ink-600">
                      {ticket.propertyAddress && (
                        <span>
                          <strong className="text-ink">Property:</strong> {ticket.propertyAddress}
                        </span>
                      )}
                      {ticket.agentNameOrPhone && (
                        <span>
                          <strong className="text-ink">Reported Party:</strong> {ticket.agentNameOrPhone}
                        </span>
                      )}
                      {ticket.amountDemanded && (
                        <span>
                          <strong className="text-ink">Demanded:</strong> {ticket.amountDemanded}
                        </span>
                      )}
                    </div>
                  )}

                  {ticket.adminReply && (
                    <div className="p-4 rounded-2xl bg-forest-50 border border-forest-200 text-xs text-forest-950 space-y-1">
                      <p className="font-bold uppercase tracking-wider text-[10px] text-forest-800">
                        Sent Reply · {ticket.repliedBy || 'Compliance Desk'}
                      </p>
                      <p className="leading-relaxed">{ticket.adminReply}</p>
                    </div>
                  )}

                  <div className="pt-2 space-y-2.5">
                    <textarea
                      rows={2}
                      value={replyDrafts[ticket.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                      }
                      placeholder={
                        ticket.senderEmail
                          ? `Write official reply to ${ticket.senderEmail}...`
                          : 'Write compliance resolution note...'
                      }
                      className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-sm text-ink focus:outline-none focus:border-ink"
                    />
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={
                          replyingTicketId === ticket.id || !(replyDrafts[ticket.id] || '').trim()
                        }
                        onClick={() => handleSendSupportReply(ticket, 'replied')}
                        className="px-4 py-2 rounded-full bg-forest-800 text-white text-xs font-semibold hover:bg-ink transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {replyingTicketId === ticket.id ? 'Sending...' : 'Send Reply to User'}
                      </button>
                      <button
                        type="button"
                        disabled={
                          replyingTicketId === ticket.id || !(replyDrafts[ticket.id] || '').trim()
                        }
                        onClick={() => handleSendSupportReply(ticket, 'resolved')}
                        className="px-4 py-2 rounded-full border border-ink/15 bg-white text-ink text-xs font-semibold hover:bg-paper-100 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Reply &amp; Mark Resolved
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ───────────── PROPERTY REVIEW DOSSIER SHEET (MODAL) ───────────── */}
      {reviewingProperty && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={() => setReviewingProperty(null)}
        >
          <div
            className="max-w-4xl w-full rounded-[28px] bg-white border border-ink/10 p-6 sm:p-10 shadow-2xl space-y-8 my-8 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-ink/10 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[12px] font-mono uppercase tracking-wider text-ink-600">
                    Property Mandate Dossier · {reviewingProperty.id}
                  </span>
                  <span
                    className={`text-[12px] font-semibold ${
                      reviewingProperty.status === 'published'
                        ? 'text-forest-700'
                        : reviewingProperty.status === 'pending'
                        ? 'text-amber-800'
                        : 'text-ink-600'
                    }`}
                  >
                    ·{' '}
                    {reviewingProperty.status === 'published'
                      ? 'Published'
                      : reviewingProperty.status === 'pending'
                      ? 'Awaiting review'
                      : 'Unpublished'}
                  </span>
                </div>
                <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl text-ink">
                  {reviewingProperty.title}
                </h2>
                <p className="mt-1 text-[14px] text-ink-600">
                  {reviewingProperty.address}, {reviewingProperty.lga || reviewingProperty.area},{' '}
                  {reviewingProperty.state}
                  {reviewingProperty.landmark ? ` (${reviewingProperty.landmark})` : ''}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <Link
                  href={`/properties/${reviewingProperty.slug}`}
                  className="text-[13px] font-semibold text-ink underline decoration-amber-400 decoration-2 underline-offset-4 hover:decoration-ink"
                >
                  Open full page preview →
                </Link>
                <button
                  type="button"
                  onClick={() => setReviewingProperty(null)}
                  className="rounded-full border border-ink/15 px-4 py-1.5 text-[13px] font-semibold text-ink hover:bg-paper-100 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Interactive Gallery + Signed Fee Receipt Grid */}
            <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
              {/* Left: Photos & Description */}
              <div className="space-y-6">
                <div className="space-y-2.5">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-paper-100 border border-ink/10">
                    {(reviewingProperty.images[reviewImgIdx] || reviewingProperty.image) ? (
                      <button
                        type="button"
                        onClick={() => setAdminPhotoLightboxIdx(reviewImgIdx)}
                        className="w-full h-full block cursor-zoom-in focus:outline-none"
                        aria-label="Open full photo view"
                      >
                        <img
                          src={
                            reviewingProperty.images[reviewImgIdx] ||
                            reviewingProperty.image
                          }
                          alt={reviewingProperty.title}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs text-ink-600">
                        No photos submitted with this dossier
                      </div>
                    )}

                    {/* Indicative Top Segmented Bar (▬ ▬ ▬ ▬) */}
                    {reviewingProperty.images.length > 1 && (
                      <div className="absolute top-2.5 inset-x-3 z-20 flex items-center gap-1.5">
                        {reviewingProperty.images.map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setReviewImgIdx(i)}
                            aria-label={`Show photo ${i + 1}`}
                            className="relative flex-1 py-1 cursor-pointer focus:outline-none"
                          >
                            <div
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                reviewImgIdx === i
                                  ? 'bg-white shadow-[0_1px_5px_rgba(0,0,0,0.8)] ring-1 ring-black/20'
                                  : 'bg-white/40 hover:bg-white/80 backdrop-blur-xs'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    <span className="absolute bottom-3 left-3 rounded-full bg-ink/80 px-3 py-1 text-[12px] text-white">
                      Photo {reviewImgIdx + 1} of{' '}
                      {Math.max(1, reviewingProperty.images.length)}
                    </span>
                  </div>

                  {reviewingProperty.images.length > 1 && (
                    <div className="grid grid-cols-4 gap-2">
                      {reviewingProperty.images.map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setReviewImgIdx(i)}
                          className={`aspect-[16/10] overflow-hidden rounded-xl border-2 cursor-pointer ${
                            reviewImgIdx === i
                              ? 'border-amber-400'
                              : 'border-transparent opacity-65 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={img}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Specs Row */}
                <dl className="grid grid-cols-4 gap-2 border-y border-ink/10 py-4 text-center">
                  <div>
                    <dt className="text-[11px] text-ink-600">Bedrooms</dt>
                    <dd className="mt-0.5 font-serif text-xl text-ink">
                      {reviewingProperty.bedrooms}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-600">Bathrooms</dt>
                    <dd className="mt-0.5 font-serif text-xl text-ink">
                      {reviewingProperty.bathrooms}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-600">Parking</dt>
                    <dd className="mt-0.5 font-serif text-xl text-ink">
                      {reviewingProperty.parkingSpaces} cars
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-600">Floor area</dt>
                    <dd className="mt-0.5 font-serif text-xl text-ink">
                      {reviewingProperty.sizeSqm} sqm
                    </dd>
                  </div>
                </dl>

                {/* Description */}
                <div>
                  <h3 className="font-serif text-lg text-ink">
                    Submitted property description
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-ink-600">
                    {reviewingProperty.description}
                  </p>
                </div>

                {/* Infrastructure & Utilities */}
                <div>
                  <h3 className="font-serif text-lg text-ink">
                    Declared utilities & infrastructure
                  </h3>
                  <ul className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px] text-ink">
                    {reviewingProperty.amenities.map((am) => (
                      <li
                        key={am}
                        className="rounded-xl bg-paper px-3.5 py-2 border border-ink/10"
                      >
                        ✓ {am}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Declared Nigerian Infrastructure Dossier */}
                {(reviewingProperty.powerSpecs || reviewingProperty.waterSpecs || reviewingProperty.compoundDensity) && (
                  <div className="p-4 rounded-2xl bg-forest-50/70 border border-forest-200/80 space-y-2.5 text-xs">
                    <span className="font-mono text-[10px] uppercase font-bold text-forest-800 tracking-wider block">
                      Nigerian Infrastructure Audit Checklist
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-ink">
                      {reviewingProperty.powerSpecs && (
                        <div className="p-2.5 rounded-xl bg-white border border-forest-100">
                          <span className="text-ink-600 block text-[11px]">Power & Metering</span>
                          <span className="font-semibold text-forest-900">{reviewingProperty.powerSpecs.meterType}</span>
                          <span className="text-[11px] text-ink-600 block">
                            {[reviewingProperty.powerSpecs.band, reviewingProperty.powerSpecs.backup]
                              .filter(Boolean)
                              .join(' · ') || 'Verify on site'}
                          </span>
                        </div>
                      )}
                      {reviewingProperty.waterSpecs && (
                        <div className="p-2.5 rounded-xl bg-white border border-forest-100">
                          <span className="text-ink-600 block text-[11px]">Water Infrastructure</span>
                          <span className="font-semibold text-forest-900">{reviewingProperty.waterSpecs.source}</span>
                          <span className="text-[11px] text-ink-600 block">{reviewingProperty.waterSpecs.treatment}</span>
                        </div>
                      )}
                      {reviewingProperty.compoundDensity && (
                        <div className="p-2.5 rounded-xl bg-white border border-forest-100">
                          <span className="text-ink-600 block text-[11px]">Compound Privacy</span>
                          <span className="font-semibold text-forest-900">{reviewingProperty.compoundDensity}</span>
                        </div>
                      )}
                      {reviewingProperty.roadFloodSpecs && (
                        <div className="p-2.5 rounded-xl bg-white border border-forest-100">
                          <span className="text-ink-600 block text-[11px]">Road Access & Flood Elevation</span>
                          <span className="font-semibold text-forest-900">{reviewingProperty.roadFloodSpecs.roadAccess}</span>
                          <span className="text-[11px] text-forest-800 block font-medium">✓ {reviewingProperty.roadFloodSpecs.floodStatus}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Fee Breakdown, Mandate Papers & Owner Info */}
              <div className="space-y-6">
                {/* Honest Receipt Breakdown */}
                <div className="rounded-3xl bg-ink p-6 text-white space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-mono uppercase tracking-wider text-amber-300">
                      Signed Owner Fee Breakdown
                    </p>
                    <span className="text-[12px] text-white/70">
                      For {reviewingProperty.purpose}
                    </span>
                  </div>

                  <dl className="divide-y divide-white/10 text-[14px]">
                    <div className="flex justify-between py-2.5">
                      <dt className="text-white/70">
                        {reviewingProperty.purpose === 'sale'
                          ? 'Outright sale price'
                          : 'Base annual rent'}
                      </dt>
                      <dd className="font-medium tabular-nums">
                        {formatNaira(Number(editedPrice) || reviewingProperty.price)}
                      </dd>
                    </div>
                    {reviewingProperty.purpose === 'rent' && (
                      <>
                        <div className="flex justify-between py-2.5">
                          <dt className="text-white/70">Service charge</dt>
                          <dd className="font-medium tabular-nums">
                            {formatNaira(reviewingProperty.serviceCharge || 0)}
                          </dd>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <dt className="text-white/70">Refundable caution</dt>
                          <dd className="font-medium tabular-nums">
                            {formatNaira(reviewingProperty.cautionFee || 0)}
                          </dd>
                        </div>
                        <div className="flex justify-between py-2.5">
                          <dt className="text-white/70">
                            Legal documentation ({reviewingProperty.legalFeePct ?? 10}%)
                          </dt>
                          <dd className="font-medium tabular-nums">
                            {formatNaira(
                              Math.round(
                                ((Number(editedPrice) || reviewingProperty.price) *
                                  (reviewingProperty.legalFeePct ?? 10)) /
                                  100
                              )
                            )}
                          </dd>
                        </div>
                        {(reviewingProperty.agencyFeePct || 0) > 0 && (
                          <div className="flex justify-between py-2.5">
                            <dt className="text-white/70">
                              Agency facilitation ({reviewingProperty.agencyFeePct}%)
                            </dt>
                            <dd className="font-medium tabular-nums">
                              {formatNaira(
                                Math.round(
                                  ((Number(editedPrice) || reviewingProperty.price) *
                                    (reviewingProperty.agencyFeePct || 0)) /
                                    100
                                )
                              )}
                            </dd>
                          </div>
                        )}
                      </>
                    )}
                    <div className="flex justify-between py-2.5">
                      <dt className="text-white/70">Inspection / viewing fee</dt>
                      <dd className="font-semibold text-amber-300">₦0</dd>
                    </div>
                  </dl>

                  <div className="pt-2 border-t border-white/15">
                    <label className="block text-[11px] font-mono uppercase text-white/70 mb-1">
                      Adjust locked owner price (₦) before publishing
                    </label>
                    <input
                      type="number"
                      value={editedPrice}
                      onChange={(e) => setEditedPrice(e.target.value)}
                      className="w-full rounded-xl bg-white/10 border border-white/20 px-3.5 py-2 text-[15px] font-mono text-white focus:outline-none focus:border-amber-300"
                    />
                  </div>
                </div>

                {/* Submitted Title & Mandate Papers with Real Inspection Lightbox */}
                <div className="rounded-2xl bg-paper p-5 border border-ink/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg text-ink">
                      Submitted mandate &amp; title papers
                    </h3>
                    <span className="font-mono text-[11px] text-ink-600">
                      {reviewingProperty.legalDocuments.length} documents
                    </span>
                  </div>
                  <p className="text-xs text-ink-600">
                    Click any document below to inspect the original high-resolution scan, check registration seals, and verify authenticity.
                  </p>
                  <ul className="space-y-2 text-[13px] pt-1">
                    {reviewingProperty.legalDocuments.map((doc, idx) => {
                      const matchedFile = reviewingProperty.attachedFiles?.find(
                        (f) => f.categoryLabel === doc || f.name.includes(doc)
                      );
                      const status = matchedFile?.verificationStatus || 'unverified';

                      return (
                        <li
                          key={doc}
                          className="flex items-center justify-between rounded-xl bg-white p-3 border border-ink/10 hover:border-ink/30 transition-all"
                        >
                          <div className="min-w-0 pr-3">
                            <span className="font-medium text-ink block truncate">{doc}</span>
                            <span
                              className={`font-mono text-[10px] uppercase font-semibold ${
                                status === 'verified'
                                  ? 'text-forest-700'
                                  : status === 'rejected'
                                  ? 'text-amber-800'
                                  : 'text-ink-600'
                              }`}
                            >
                              Status: {status}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleInspectPropertyDoc(doc, idx)}
                            className="px-3 py-1.5 rounded-lg bg-paper-100 hover:bg-ink hover:text-white border border-ink/15 text-xs font-semibold text-ink transition-all shrink-0 cursor-pointer"
                          >
                            Inspect Scan ↗
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Mandate Holder Details */}
                <div className="rounded-2xl bg-paper p-5 border border-ink/10 space-y-1.5 text-[13px]">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-600">
                    Submitted by
                  </p>
                  <p className="font-serif text-lg text-ink">
                    {reviewingProperty.ownerName}
                  </p>
                  <p className="text-ink-600">
                    Capacity: {reviewingProperty.ownerCapacity || reviewingProperty.ownerCac || 'Direct Landlord Mandate'} · Phone:{' '}
                    {reviewingProperty.ownerPhone}
                  </p>
                  <p className="text-ink-600">
                    Submitted on {reviewingProperty.submittedAt}
                  </p>
                </div>
              </div>
            </div>

            {/* Review Decision Bar */}
            <div className="border-t border-ink/10 pt-6 space-y-4">
              <div>
                <label className="block text-[13px] font-semibold text-ink mb-1.5">
                  Reviewer note or reason for declining{' '}
                  <span className="font-normal text-ink-600">
                    (visible to the landlord/agent on their submission page)
                  </span>
                </label>
                <input
                  type="text"
                  value={reviewNoteInput}
                  onChange={(e) => setReviewNoteInput(e.target.value)}
                  placeholder="e.g. Verified C of O and direct landlord rate lock, or specify what document needs correction..."
                  className="w-full px-4 py-2.5 bg-paper border border-ink/15 rounded-xl text-[14px] text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => removeListing(reviewingProperty.id)}
                  className="text-[13px] font-semibold text-ink-600 hover:text-ink cursor-pointer"
                >
                  Delete permanently
                </button>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      updateListingStatus(
                        reviewingProperty.id,
                        'unpublished',
                        reviewNoteInput || 'Declined during document review.',
                        Number(editedPrice)
                      )
                    }
                    className="rounded-full border border-ink/20 px-5 py-2.5 text-[14px] font-semibold text-ink hover:bg-paper-100 cursor-pointer"
                  >
                    Decline / Unpublish
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateListingStatus(
                        reviewingProperty.id,
                        'published',
                        reviewNoteInput || 'Mandate & title papers confirmed.',
                        Number(editedPrice)
                      )
                    }
                    className="rounded-full bg-forest px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-forest-700 cursor-pointer"
                  >
                    Approve & publish to catalogue →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────── USER / AGENT INSPECTION SHEET (MODAL) ───────────── */}
      {reviewingMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={() => setReviewingMember(null)}
        >
          <div
            className="max-w-4xl w-full rounded-[32px] bg-white border border-ink/10 p-6 sm:p-9 shadow-2xl space-y-6 my-6 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with Regulatory Status */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-ink/10 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-ink-600">
                    Compliance Dossier · Ref: {reviewingMember.id}
                  </span>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full font-semibold ${
                      reviewingMember.status === 'suspended'
                        ? 'bg-rose-100 text-rose-800 border border-rose-200'
                        : 'bg-forest-100 text-forest-800 border border-forest-200'
                    }`}
                  >
                    {reviewingMember.status === 'suspended'
                      ? 'Account Suspended'
                      : '✓ Active Member (Good Standing)'}
                  </span>
                  <span className="font-mono text-[11px] text-ink-600">
                    Joined: {reviewingMember.joinedAt}
                  </span>
                </div>

                <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-ink">
                  {reviewingMember.firstName} {reviewingMember.lastName}
                </h2>
                <p className="text-base text-ink font-serif font-medium mt-0.5">
                  {reviewingMember.businessName || 'Independent Property Owner'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setReviewingMember(null)}
                className="self-start rounded-full border border-ink/15 px-4 py-1.5 text-[13px] font-semibold text-ink hover:bg-paper-100 cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            {/* Main 2-Column Compliance Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column (7 cols): Entity Records, Uploaded Docs, Listings */}
              <div className="lg:col-span-7 space-y-6">
                {/* Lister Identity & Mandate Capacity */}
                <div className="rounded-2xl bg-paper p-5 border border-ink/10 space-y-4">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-forest-700 font-semibold">
                    Lister Identity &amp; Mandate Capacity
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="bg-white p-3.5 rounded-xl border border-ink/10 space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-ink-600 block">
                        Lister Standing
                      </span>
                      <p className="font-serif font-semibold text-ink text-sm">
                        {reviewingMember.listerType === 'landlord'
                          ? 'Direct Property Owner (Landlord)'
                          : reviewingMember.listerType === 'caretaker'
                          ? 'Authorized Family Caretaker'
                          : 'Independent Mandate Agent'}
                      </p>
                      <span className="text-[10px] text-forest-700 font-medium block">
                        ✓ Authorized to represent property
                      </span>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-ink/10 space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-ink-600 block">
                        Direct Phone &amp; WhatsApp
                      </span>
                      <p className="font-mono font-semibold text-ink text-sm">
                        {reviewingMember.phone}
                      </p>
                      <span className="text-[10px] text-forest-700 font-medium block">
                        ✓ Verified Direct Mobile Line
                      </span>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-ink/10 space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-ink-600 block">
                        Viewing Guarantee
                      </span>
                      <p className="font-serif font-semibold text-forest-800 text-sm">
                        ₦0 Inspection Fee Pledge
                      </p>
                      <span className="text-[10px] text-forest-700 font-medium block">
                        ✓ Bound against gate/inspection charges
                      </span>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-ink/10 space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-ink-600 block">
                        Location &amp; Operating City
                      </span>
                      <p className="font-serif font-semibold text-ink text-sm">
                        {reviewingMember.city}, Nigeria
                      </p>
                      <span className="text-[10px] text-forest-700 font-medium block">
                        ✓ Direct Local Field Rep Contact
                      </span>
                    </div>
                  </div>
                </div>

                {/* Uploaded Identity & Mandate Documents */}
                <div className="rounded-2xl bg-paper p-5 border border-ink/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-forest-700 font-semibold">
                        Attached Mandate &amp; Property Papers
                      </p>
                      <p className="text-xs text-ink-600 mt-0.5">
                        Signed landlord authorization and title papers. Click inspect to audit original scan.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-ink-600 shrink-0">
                      {reviewingMember.kycDocuments?.length || 0} papers
                    </span>
                  </div>

                  {!reviewingMember.kycDocuments || reviewingMember.kycDocuments.length === 0 ? (
                    <div className="p-4 rounded-xl bg-white border border-ink/10 text-xs text-ink-600">
                      No document files attached yet.
                    </div>
                  ) : (
                    <div className="space-y-2 pt-1">
                      {reviewingMember.kycDocuments.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-ink/10 hover:border-ink/30 transition-all text-xs"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="text-base">📑</span>
                              <p className="font-semibold text-ink truncate">{doc.name}</p>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="font-mono text-[10px] text-forest-800 bg-forest-50 px-2 py-0.5 rounded font-medium">
                                {doc.categoryLabel}
                              </span>
                              <span
                                className={`font-mono text-[9px] uppercase px-1.5 py-0.5 rounded font-semibold ${
                                  doc.verificationStatus === 'verified'
                                    ? 'bg-forest-100 text-forest-800'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {doc.verificationStatus}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setAdminViewerDoc(doc)}
                            className="px-3 py-1.5 rounded-lg bg-paper-100 hover:bg-ink hover:text-white border border-ink/15 text-xs font-semibold text-ink transition-all shrink-0 cursor-pointer"
                          >
                            Inspect Scan ↗
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Submitted Properties Portfolio */}
                <div className="rounded-2xl bg-paper p-5 border border-ink/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-forest-700 font-semibold">
                      Submitted Property Portfolio
                    </p>
                    <span className="font-mono text-xs text-ink-600">
                      {
                        catalogue.filter(
                          (c) =>
                            c.ownerEmail?.toLowerCase() ===
                              reviewingMember.email.toLowerCase() ||
                            c.ownerName
                              .toLowerCase()
                              .includes(reviewingMember.firstName.toLowerCase())
                        ).length
                      }{' '}
                      listings
                    </span>
                  </div>

                  {catalogue.filter(
                    (c) =>
                      c.ownerEmail?.toLowerCase() ===
                        reviewingMember.email.toLowerCase() ||
                      c.ownerName
                        .toLowerCase()
                        .includes(reviewingMember.firstName.toLowerCase())
                  ).length === 0 ? (
                    <p className="text-xs text-ink-600 bg-white p-4 rounded-xl border border-ink/10">
                      No property listings submitted under this account yet.
                    </p>
                  ) : (
                    <div className="space-y-3 pt-1">
                      {catalogue
                        .filter(
                          (c) =>
                            c.ownerEmail?.toLowerCase() ===
                              reviewingMember.email.toLowerCase() ||
                            c.ownerName
                              .toLowerCase()
                              .includes(reviewingMember.firstName.toLowerCase())
                        )
                        .map((prop) => (
                          <div
                            key={prop.id}
                            className="flex items-center justify-between rounded-xl bg-white p-3.5 border border-ink/10 text-xs shadow-sm"
                          >
                            <div className="flex items-center gap-3 min-w-0 pr-3">
                              <div className="relative h-14 w-18 rounded-lg overflow-hidden bg-paper-200 shrink-0 border border-ink/10">
                                <img
                                  src={prop.image}
                                  alt={prop.title}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-mono text-[9px] uppercase px-1.5 py-0.5 rounded font-semibold ${
                                      prop.status === 'published'
                                        ? 'bg-forest-100 text-forest-800'
                                        : 'bg-amber-300/40 text-ink'
                                    }`}
                                  >
                                    {prop.status === 'published' ? 'Published' : 'Pending Audit'}
                                  </span>
                                  <span className="text-[10px] text-ink-600 font-mono">
                                    {prop.legalDocuments?.length || 2} Papers Attached
                                  </span>
                                </div>
                                <p className="font-serif text-sm font-semibold text-ink truncate mt-0.5">
                                  {prop.title}
                                </p>
                                <p className="text-ink-600 text-[11px] truncate">
                                  {prop.area}, {prop.state} · {formatNaira(prop.price)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setReviewingMember(null);
                                openPropertyReview(prop);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-ink/15 hover:border-ink font-semibold text-ink text-xs transition-colors shrink-0 cursor-pointer"
                            >
                              Inspect listing →
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column (5 cols): Contact, Compliance Guarantees, Admin Controls */}
              <div className="lg:col-span-5 space-y-6">
                {/* Direct Broker Communications */}
                <div className="rounded-2xl bg-paper p-5 border border-ink/10 space-y-3 text-xs">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-forest-700 font-semibold">
                    Direct Contact Channels
                  </p>

                  <div className="space-y-2">
                    <a
                      href={`https://wa.me/${reviewingMember.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Hello ${reviewingMember.firstName} ${reviewingMember.lastName},\n\nThis is the MyRentNest Compliance & Verification Desk following up on your registered lister dossier (${reviewingMember.city}). Please reply here when available to complete property verification.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer text-center block"
                    >
                      Chat on WhatsApp Direct →
                    </a>

                    <a
                      href={`tel:${reviewingMember.phone}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-white border border-ink/15 hover:border-ink text-ink font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer text-center block"
                    >
                      Call {reviewingMember.phone}
                    </a>

                    <div className="p-3 bg-white rounded-xl border border-ink/10 text-center">
                      <span className="text-[10px] font-mono uppercase text-ink-600 block">
                        Registered Email
                      </span>
                      <p className="font-medium text-ink mt-0.5 break-all">
                        {reviewingMember.email}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Mandate Integrity Charter */}
                <div className="rounded-2xl bg-paper p-5 border border-ink/10 space-y-3 text-xs">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-forest-700 font-semibold">
                    Marketplace Charter Warranties
                  </p>
                  <ul className="space-y-2 text-ink-600 leading-relaxed">
                    <li className="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-ink/5">
                      <span className="text-forest-700 font-bold">✓</span>
                      <span>
                        <strong className="text-ink">₦0 Inspection Fee Pledge:</strong> Legally bound
                        never to demand gate or inspection fees from tenants.
                      </span>
                    </li>
                    <li className="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-ink/5">
                      <span className="text-forest-700 font-bold">✓</span>
                      <span>
                        <strong className="text-ink">Locked Direct Pricing:</strong> Guaranteed 0% agent
                        markups above owner signed schedule.
                      </span>
                    </li>
                    <li className="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-ink/5">
                      <span className="text-forest-700 font-bold">✓</span>
                      <span>
                        <strong className="text-ink">5% Legal &amp; 5% Agency Cap:</strong> Verified
                        statutory compliance on tenant receipts.
                      </span>
                    </li>
                  </ul>
                </div>

                {/* Admin Audit Trail & Notes */}
                <div className="rounded-2xl bg-paper p-5 border border-ink/10 space-y-2 text-xs">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-forest-700 font-semibold">
                    Admin Verification Audit Notes
                  </p>
                  <div className="p-3 bg-white rounded-xl border border-ink/10 text-ink leading-relaxed font-mono text-[11px]">
                    {reviewingMember.adminAuditNotes ||
                      'Verified direct property owner/agent contact. Signed ₦0 inspection fee pledge & direct mandate confirmed.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-5">
              <button
                type="button"
                onClick={() => removeMember(reviewingMember.id)}
                className="text-[13px] font-semibold text-rose-800 hover:text-ink cursor-pointer"
              >
                Delete Member Profile
              </button>

              <div className="flex items-center gap-3">
                {reviewingMember.status === 'suspended' ? (
                  <button
                    type="button"
                    onClick={() => updateMemberStatus(reviewingMember.id, 'active')}
                    className="rounded-full bg-forest-800 text-white px-6 py-2.5 text-[13px] font-semibold hover:bg-forest-900 shadow-sm cursor-pointer"
                  >
                    Re-activate Account ✓
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateMemberStatus(reviewingMember.id, 'suspended')}
                    className="rounded-full border border-rose-300 bg-rose-50 text-rose-900 px-5 py-2.5 text-[13px] font-semibold hover:bg-rose-100 cursor-pointer"
                  >
                    Suspend Account
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReviewingMember(null)}
                  className="rounded-full bg-ink text-white px-5 py-2.5 text-[13px] font-semibold hover:bg-ink/90 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────── ADD NEW PROPERTY MODAL ───────────── */}
      {showNewProperty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="max-w-xl w-full rounded-2xl sm:rounded-[28px] bg-white border border-ink/10 p-5 sm:p-8 md:p-10 shadow-2xl space-y-5 sm:space-y-6 my-4 sm:my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-ink/10 pb-4">
              <div>
                <p className="text-[12px] font-mono uppercase tracking-wider text-ink-600">
                  Direct catalogue entry
                </p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-ink">
                  Add a verified property
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNewProperty(false)}
                className="text-[14px] font-semibold text-ink-600 hover:text-ink cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreateProperty} className="space-y-4">
              <div>
                <label className="block text-[13px] font-semibold text-ink mb-1.5">
                  Property title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. 4-Bedroom Detached Duplex + BQ"
                  className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    Listing purpose
                  </label>
                  <select
                    value={newPurpose}
                    onChange={(e) => setNewPurpose(e.target.value as 'rent' | 'sale')}
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink cursor-pointer"
                  >
                    <option value="rent">For rent</option>
                    <option value="sale">For sale</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    Property type
                  </label>
                  <select
                    value={newType}
                    onChange={(e) =>
                      setNewType(e.target.value as CatalogueItem['propertyType'])
                    }
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink cursor-pointer"
                  >
                    <option value="duplex">Duplex & Terraced</option>
                    <option value="flat_apartment">Flat / Apartment</option>
                    <option value="detached_mansion">Detached Mansion</option>
                    <option value="land">Land</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    State / City
                  </label>
                  <select
                    value={newState}
                    onChange={(e) => setNewState(e.target.value)}
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink cursor-pointer"
                  >
                    <option value="Enugu">Enugu</option>
                    <option value="Anambra">Anambra (Onitsha / Awka)</option>
                    <option value="Imo">Imo (Owerri)</option>
                    <option value="Abia">Abia (Aba / Umuahia)</option>
                    <option value="Delta">Delta (Asaba)</option>
                    <option value="Rivers">Rivers (Port Harcourt)</option>
                    <option value="Lagos">Lagos</option>
                    <option value="Abuja (FCT)">Abuja (FCT)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    LGA
                  </label>
                  <input
                    type="text"
                    required
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    placeholder="e.g. Enugu North, Awka South, Owerri Municipal"
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    Locked price (₦)
                  </label>
                  <input
                    type="number"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    Caution fee (₦) <span className="text-ink-600 font-normal">(optional)</span>
                  </label>
                  <input
                    type="number"
                    value={newCaution}
                    onChange={(e) => setNewCaution(e.target.value)}
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    Service fee (₦) <span className="text-ink-600 font-normal">(optional)</span>
                  </label>
                  <input
                    type="number"
                    value={newService}
                    onChange={(e) => setNewService(e.target.value)}
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    Legal fee (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={newLegalFee}
                    onChange={(e) => setNewLegalFee(e.target.value)}
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    Bedrooms
                  </label>
                  <input
                    type="number"
                    required
                    value={newBeds}
                    onChange={(e) => setNewBeds(e.target.value)}
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    Bathrooms
                  </label>
                  <input
                    type="number"
                    required
                    value={newBaths}
                    onChange={(e) => setNewBaths(e.target.value)}
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink"
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[13px] font-semibold text-ink mb-1.5">
                    Mandate holder
                  </label>
                  <input
                    type="text"
                    required
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                    className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-ink mb-1.5">
                  Property description <span className="text-ink-600 font-normal">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe power backup, water supply, security, and finishing..."
                  className="w-full px-4 py-2.5 bg-paper border border-ink/12 rounded-xl text-base sm:text-sm text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <UliLine
                id="uli-modal"
                className="my-4 block h-3 w-full text-ink/15"
              />

              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNewProperty(false)}
                  className="w-full sm:w-auto rounded-full border border-ink/15 px-5 py-2.5 text-[14px] font-semibold text-ink hover:bg-paper-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto rounded-full bg-amber-400 px-6 py-2.5 text-[14px] font-semibold text-ink hover:bg-amber-300 cursor-pointer shadow-sm"
                >
                  Publish property →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Dossier Document Lightbox Modal */}
      <DocumentViewerModal
        file={adminViewerDoc}
        onClose={() => setAdminViewerDoc(null)}
        isAdmin={true}
        onUpdateStatus={handleUpdateDocStatus}
      />

      {/* Admin Property Photo Fullscreen Lightbox */}
      {reviewingProperty && adminPhotoLightboxIdx !== null && (reviewingProperty.images[adminPhotoLightboxIdx] || reviewingProperty.image) && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setAdminPhotoLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setAdminPhotoLightboxIdx(null)}
            className="absolute top-5 right-5 rounded-full bg-white/15 hover:bg-white/25 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            Close ✕
          </button>
          <div className="max-w-5xl w-full flex flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
            <img
              src={reviewingProperty.images[adminPhotoLightboxIdx] || reviewingProperty.image}
              alt={reviewingProperty.title}
              className="max-h-[80vh] w-auto object-contain rounded-2xl shadow-2xl"
            />
            {reviewingProperty.images.length > 1 && (
              <div className="flex items-center gap-4 text-white text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setAdminPhotoLightboxIdx(
                      (adminPhotoLightboxIdx - 1 + reviewingProperty.images.length) %
                        reviewingProperty.images.length
                    )
                  }
                  className="rounded-full bg-white/15 hover:bg-white/25 px-4 py-2 font-semibold cursor-pointer"
                >
                  ← Previous
                </button>
                <span>
                  Photo {adminPhotoLightboxIdx + 1} of {reviewingProperty.images.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setAdminPhotoLightboxIdx(
                      (adminPhotoLightboxIdx + 1) % reviewingProperty.images.length
                    )
                  }
                  className="rounded-full bg-white/15 hover:bg-white/25 px-4 py-2 font-semibold cursor-pointer"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="container-x py-20 font-serif text-lg text-ink-600">
          Loading desk...
        </div>
      }
    >
      <AdminDeskContent />
    </Suspense>
  );
}
