import { ALL_PROPERTIES, PropertyDetail } from '@/data/properties';

export type MemberRole = 'seeker' | 'owner' | 'admin';
export type MemberStatus = 'active' | 'pending' | 'suspended';

export type DocumentCategory =
  | 'c_of_o'
  | 'deed_of_assignment'
  | 'mandate_letter'
  | 'building_plan'
  | 'survey_plan'
  | 'utility_bill'
  | 'other';

export type FileVerificationStatus = 'unverified' | 'verified' | 'rejected' | 'needs_clarification';

export interface UploadedFileRecord {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  dataUrl: string;
  uploadedAt: string;
  category: DocumentCategory;
  categoryLabel: string;
  verificationStatus: FileVerificationStatus;
  adminNotes?: string;
}

export interface MemberRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: MemberRole;
  listerType?: 'landlord' | 'agent' | 'caretaker';
  businessName?: string;
  city: string;
  status: MemberStatus;
  joinedAt: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  inspectionFeePledgeSigned?: boolean;
  adminAuditNotes?: string;
  kycDocuments?: UploadedFileRecord[];
  savedProperties?: string[];
  notificationEmail?: boolean;
  notificationWhatsapp?: boolean;
  notificationViewings?: boolean;
  notificationListings?: boolean;
  notificationSavedAlerts?: boolean;
  notificationLeads?: boolean;
}

export type NotificationCategory =
  | 'viewing'
  | 'verification'
  | 'listing'
  | 'security'
  | 'support'
  | 'saved_match';

export type NotificationPriority = 'normal' | 'important' | 'urgent';

export interface AppNotification {
  id: string;
  recipientEmail: string; // exact lowercase email or '*' for role-wide
  recipientRole: MemberRole | 'all';
  eventType: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  message: string;
  href?: string;
  read: boolean;
  createdAt: string;
  meta?: Record<string, string | number | undefined>;
}

export interface SupportTicketRecord {
  id: string;
  kind: 'enquiry' | 'violation_report';
  senderName?: string;
  senderEmail: string;
  senderPhone?: string;
  topic: string;
  message: string;
  propertyAddress?: string;
  agentNameOrPhone?: string;
  amountDemanded?: string;
  status: 'open' | 'replied' | 'resolved';
  adminReply?: string;
  repliedAt?: string;
  repliedBy?: string;
  createdAt: string;
}

export type CatalogueStatus = 'published' | 'pending' | 'unpublished';

export interface CatalogueItem {
  id: string;
  title: string;
  slug: string;
  purpose: 'rent' | 'sale';
  propertyType: 'duplex' | 'flat_apartment' | 'detached_mansion' | 'land';
  propertyTypeLabel: string;
  state: string;
  lga: string;
  area: string;
  address: string;
  landmark: string;
  price: number;
  serviceCharge: number;
  cautionFee: number;
  legalFeePct: number;
  agencyFeePct: number;
  bedrooms: number;
  bathrooms: number;
  toilets: number;
  parkingSpaces: number;
  sizeSqm: number;
  unitInfo?: string;
  description: string;
  amenities: string[];
  legalDocuments: string[];
  attachedFiles?: UploadedFileRecord[];
  image: string;
  images: string[];
  ownerName: string;
  ownerEmail?: string;
  ownerCapacity?: string;
  ownerCac?: string;
  ownerNin?: string;
  ownerPhone: string;
  status: CatalogueStatus;
  featured: boolean;
  submittedAt: string;
  reviewNotes?: string;
  compoundDensity?: string;
  powerSpecs?: { meterType: string; band?: string; backup?: string };
  waterSpecs?: { source: string; treatment: string; storage?: string };
  roadFloodSpecs?: { roadAccess: string; floodStatus: string };
  bqSpecs?: string;
  serviceChargeItems?: string[];
  totalUpfrontEstimate?: number;
  videoTourUrl?: string;
}

export interface ViewingRequest {
  id: string;
  propertyId: string;
  propertySlug: string;
  propertyTitle: string;
  propertyArea: string;
  seekerName: string;
  seekerEmail: string;
  seekerPhone: string;
  proposedDate: string;
  timeSlot: string;
  status: 'pending' | 'confirmed' | 'completed' | 'declined';
  createdAt: string;
  ownerResponseNote?: string;
}

export interface SavedSearchRecord {
  id: string;
  userEmail: string;
  label: string;
  query: string;
  state: string;
  maxRent: number;
  minBeds: number;
  createdAt: string;
}

export interface PropertyReviewRecord {
  id: string;
  propertySlug: string;
  reviewerName: string;
  reviewerEmail: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const INITIAL_MEMBERS: MemberRecord[] = [
  {
    id: 'mem-1',
    firstName: 'Chukwudi',
    lastName: 'Nnamani',
    email: 'admin@myrentnest.com',
    phone: '+234 803 100 0001',
    role: 'admin',
    businessName: 'MyRentNest Desk',
    city: 'Enugu',
    status: 'active',
    joinedAt: '2026-09-01',
    emailVerified: true,
  },
];

const INITIAL_CATALOGUE: CatalogueItem[] = [
  ...ALL_PROPERTIES.map((p, idx) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    purpose: p.listing_type,
    propertyType: p.property_type,
    propertyTypeLabel:
      p.property_type === 'flat_apartment'
        ? 'Flat / Apartment'
        : p.property_type === 'detached_mansion'
        ? 'Detached Mansion'
        : p.property_type === 'land'
        ? 'Verified Land'
        : 'Duplex',
    state: p.state,
    lga: p.lga,
    area: p.area,
    address: p.street_address,
    landmark: p.landmark,
    price: p.rent_price,
    serviceCharge: p.service_charge || 0,
    cautionFee: p.caution_fee || 0,
    legalFeePct: p.legal_fee_pct ?? 10,
    agencyFeePct: p.agency_fee_pct ?? 10,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    toilets: p.toilets,
    parkingSpaces: p.parking_spaces,
    sizeSqm: p.size_sqm || 280,
    unitInfo: p.unit_info,
    description: p.description,
    amenities: p.amenities,
    legalDocuments: p.legal_documents || [
      'Direct Landlord Mandate Agreement',
      'Verified Title Deed / C of O',
      'Approved Survey Plan',
    ],
    image: p.images[0] || '/images/hero-eastern-nigerian-mansion.jpg',
    images: p.images,
    ownerName: p.owner.name,
    ownerEmail: 'chief.eze@ezeholdings.ng',
    ownerCapacity: 'Direct Property Owner',
    ownerPhone: p.owner.whatsapp_phone,
    status: 'published' as CatalogueStatus,
    featured: Boolean(p.is_featured),
    submittedAt: `2026-10-${String(Math.max(1, 15 - idx)).padStart(2, '0')}`,
  })),
];

const INITIAL_VIEWINGS: ViewingRequest[] = [
  {
    id: 'vw-1',
    propertyId: 'prop-owerri-01',
    propertySlug: 'executive-4-bed-duplex-new-owerri',
    propertyTitle: 'Executive 4-Bedroom Serviced Duplex',
    propertyArea: 'New Owerri, Imo',
    seekerName: 'Amaka Nwachukwu',
    seekerEmail: 'amaka.n@outlook.com',
    seekerPhone: '+234 813 402 9910',
    proposedDate: '2026-10-20',
    timeSlot: '2:00 PM – 4:00 PM',
    status: 'confirmed',
    createdAt: '2026-10-15',
  },
];

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-seed-1',
    recipientEmail: '*',
    recipientRole: 'admin',
    eventType: 'compliance_new_listing',
    category: 'verification',
    priority: 'important',
    title: 'Compliance queue ready for review',
    message: 'Pending mandates and KYC files are ready in the Verification Desk.',
    href: '/admin',
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: 'notif-seed-2',
    recipientEmail: '*',
    recipientRole: 'owner',
    eventType: 'viewing_owner_alert',
    category: 'viewing',
    priority: 'important',
    title: 'Inspection viewing slot requested',
    message: 'A prospective tenant requested a ₦0 physical viewing. Review and confirm the date.',
    href: '/dashboard',
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
  },
];

const INITIAL_SUPPORT_TICKETS: SupportTicketRecord[] = [
  {
    id: 'RME-4821',
    kind: 'enquiry',
    senderName: 'Chinedu Okafor',
    senderEmail: 'chioma.okafor@example.ng',
    topic: 'Verification & Document Audit',
    message: 'Could your desk confirm whether our updated survey plan scan was received for Independence Layout?',
    status: 'open',
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
];

const KEYS = {
  MEMBERS: 'houseone_clean_members_v5',
  CATALOGUE: 'houseone_clean_catalogue_v5',
  VIEWINGS: 'houseone_clean_viewings_v5',
  NOTIFICATIONS: 'houseone_notifications_v1',
  SUPPORT_TICKETS: 'houseone_support_tickets_v1',
  SAVED_SEARCHES: 'houseone_saved_searches_v1',
  REVIEWS: 'houseone_property_reviews_v1',
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('houseone-store-updated'));
  } catch {
    // ignore
  }
}

export function catalogueItemToPropertyDetail(item: CatalogueItem): PropertyDetail {
  const legalPct = item.legalFeePct ?? 10;
  const agencyPct = item.agencyFeePct ?? 0;
  const legalAmt = Math.round((item.price * legalPct) / 100);
  const agencyAmt = Math.round((item.price * agencyPct) / 100);
  const totalUpfront =
    item.purpose === 'sale'
      ? item.price + legalAmt + agencyAmt
      : item.price + (item.serviceCharge || 0) + (item.cautionFee || 0) + legalAmt + agencyAmt;
  const validImages = item.images.filter(Boolean);

  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    property_type: item.propertyType,
    listing_type: item.purpose,
    bedrooms: item.bedrooms,
    bathrooms: item.bathrooms,
    toilets: item.toilets,
    parking_spaces: item.parkingSpaces,
    unit_info: item.unitInfo,
    size_sqm: item.sizeSqm,
    state: item.state,
    lga: item.lga,
    area: item.area,
    street_address: item.address,
    landmark: item.landmark,
    rent_price: item.price,
    service_charge: item.serviceCharge,
    caution_fee: item.cautionFee,
    legal_fee_pct: legalPct,
    agency_fee_pct: agencyPct,
    total_upfront_estimate: totalUpfront,
    is_verified: item.status === 'published',
    is_featured: item.featured,
    description: item.description,
    amenities: item.amenities,
    legal_documents: item.legalDocuments,
    images: validImages.length > 0 ? validImages : item.image ? [item.image] : [],
    owner: {
      name: item.ownerName,
      capacity: item.ownerCapacity || item.ownerCac || 'Direct Mandate',
      is_verified: item.status === 'published',
      phone_masked: '+234 803 ••• ••18',
      whatsapp_phone: item.ownerPhone.replace(/\D/g, '') || '2348030000000',
    },
  };
}

export const HouseOneStore = {
  getMembers: (): MemberRecord[] => {
    const stored = read<MemberRecord[]>(KEYS.MEMBERS, INITIAL_MEMBERS);
    return stored.map((member) => {
      const normalizedMember: MemberRecord = {
        ...member,
        email: member.email.replace(/@(houseone|rentmadeeazy)\.ng$/i, '@myrentnest.com'),
        businessName: member.businessName?.replace(/HouseOne|RentMadeEazy/gi, 'MyRentNest'),
      };
      const initMatch = INITIAL_MEMBERS.find(
        (im) => im.id === normalizedMember.id || im.email.toLowerCase() === normalizedMember.email.toLowerCase()
      );
      if (initMatch) {
        return {
          ...initMatch,
          ...normalizedMember,
          listerType: normalizedMember.listerType || initMatch.listerType,
          phoneVerified: normalizedMember.phoneVerified ?? initMatch.phoneVerified,
          inspectionFeePledgeSigned:
            normalizedMember.inspectionFeePledgeSigned ?? initMatch.inspectionFeePledgeSigned,
          kycDocuments:
            normalizedMember.kycDocuments && normalizedMember.kycDocuments.length > 0
              ? normalizedMember.kycDocuments
              : initMatch.kycDocuments,
          adminAuditNotes: normalizedMember.adminAuditNotes || initMatch.adminAuditNotes,
        };
      }
      return normalizedMember;
    });
  },
  saveMembers: (items: MemberRecord[]) => write(KEYS.MEMBERS, items),

  updateMemberStatus: (memberId: string, status: MemberStatus) => {
    const list = HouseOneStore.getMembers();
    const next = list.map((m) => (m.id === memberId ? { ...m, status } : m));
    HouseOneStore.saveMembers(next);
  },

  addOrUpdateMember: (member: MemberRecord): MemberRecord => {
    const list = HouseOneStore.getMembers();
    const existingIdx = list.findIndex(
      (m) => m.id === member.id || m.email.toLowerCase() === member.email.toLowerCase()
    );
    if (existingIdx >= 0) {
      list[existingIdx] = { ...list[existingIdx], ...member };
      HouseOneStore.saveMembers([...list]);
      return list[existingIdx];
    }
    const updated = [member, ...list];
    HouseOneStore.saveMembers(updated);
    return member;
  },

  getCatalogue: (): CatalogueItem[] => read(KEYS.CATALOGUE, INITIAL_CATALOGUE),
  saveCatalogue: (items: CatalogueItem[]) => write(KEYS.CATALOGUE, items),

  getPublishedPropertyDetails: (): PropertyDetail[] => {
    return HouseOneStore.getCatalogue()
      .filter((item) => item.status === 'published')
      .map(catalogueItemToPropertyDetail);
  },

  getCatalogueItemBySlug: (slug: string): CatalogueItem | undefined => {
    return HouseOneStore.getCatalogue().find((item) => item.slug === slug);
  },

  getViewings: (): ViewingRequest[] => read(KEYS.VIEWINGS, INITIAL_VIEWINGS),
  saveViewings: (items: ViewingRequest[]) => write(KEYS.VIEWINGS, items),

  addViewing: (viewing: ViewingRequest): ViewingRequest => {
    const list = HouseOneStore.getViewings();
    const updated = [viewing, ...list];
    HouseOneStore.saveViewings(updated);
    return viewing;
  },

  updateViewingStatus: (
    viewingId: string,
    status: 'pending' | 'confirmed' | 'completed' | 'declined',
    note?: string
  ) => {
    const list = HouseOneStore.getViewings();
    const next = list.map((v) =>
      v.id === viewingId ? { ...v, status, ownerResponseNote: note ?? v.ownerResponseNote } : v
    );
    HouseOneStore.saveViewings(next);
  },

  updatePropertyStatus: (propertyId: string, status: CatalogueStatus) => {
    const list = HouseOneStore.getCatalogue();
    const next = list.map((item) =>
      item.id === propertyId ? { ...item, status } : item
    );
    HouseOneStore.saveCatalogue(next);
  },

  updateFileVerification: (
    propertyId: string,
    fileId: string,
    status: FileVerificationStatus,
    notes?: string
  ) => {
    const list = HouseOneStore.getCatalogue();
    const next = list.map((item) => {
      if (item.id !== propertyId) return item;
      const files = (item.attachedFiles || []).map((f) =>
        f.id === fileId ? { ...f, verificationStatus: status, adminNotes: notes ?? f.adminNotes } : f
      );
      return { ...item, attachedFiles: files };
    });
    HouseOneStore.saveCatalogue(next);
  },

  toggleSavedProperty: (userEmail: string, slug: string): string[] => {
    const members = HouseOneStore.getMembers();
    const targetIdx = members.findIndex(
      (m) => m.email.toLowerCase() === userEmail.toLowerCase()
    );
    if (targetIdx === -1) return [];
    const currentSaved = members[targetIdx].savedProperties || [];
    const isSaved = currentSaved.includes(slug);
    const nextSaved = isSaved
      ? currentSaved.filter((s) => s !== slug)
      : [...currentSaved, slug];
    members[targetIdx].savedProperties = nextSaved;
    HouseOneStore.saveMembers([...members]);
    return nextSaved;
  },

  getNotifications: (): AppNotification[] =>
    read<AppNotification[]>(KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS),

  saveNotifications: (items: AppNotification[]) =>
    write(KEYS.NOTIFICATIONS, items.slice(0, 120)),

  getNotificationsForRecipient: (opts: {
    email?: string;
    role?: MemberRole;
    isAdmin?: boolean;
  }): AppNotification[] => {
    const all = HouseOneStore.getNotifications();
    const normalizedEmail = (opts.email || '').trim().toLowerCase();
    return all
      .filter((n) => {
        if (opts.isAdmin && n.recipientRole === 'admin') return true;
        if (normalizedEmail && n.recipientEmail.toLowerCase() === normalizedEmail) return true;
        if (
          n.recipientEmail === '*' &&
          (n.recipientRole === 'all' || (opts.role && n.recipientRole === opts.role))
        ) {
          return true;
        }
        return false;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  addNotification: (
    input: Omit<AppNotification, 'id' | 'read' | 'createdAt'> & {
      id?: string;
      createdAt?: string;
      read?: boolean;
    }
  ): AppNotification => {
    const list = HouseOneStore.getNotifications();
    const record: AppNotification = {
      ...input,
      recipientEmail: (input.recipientEmail || '*').trim().toLowerCase() || '*',
      id: input.id || `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      read: Boolean(input.read ?? false),
      createdAt: input.createdAt || new Date().toISOString(),
    };
    HouseOneStore.saveNotifications([record, ...list]);
    return record;
  },

  markNotificationRead: (id: string) => {
    const list = HouseOneStore.getNotifications();
    const next = list.map((n) => (n.id === id ? { ...n, read: true } : n));
    HouseOneStore.saveNotifications(next);
  },

  markAllNotificationsRead: (opts: {
    email?: string;
    role?: MemberRole;
    isAdmin?: boolean;
  }) => {
    const visibleIds = new Set(
      HouseOneStore.getNotificationsForRecipient(opts).map((n) => n.id)
    );
    const next = HouseOneStore.getNotifications().map((n) =>
      visibleIds.has(n.id) ? { ...n, read: true } : n
    );
    HouseOneStore.saveNotifications(next);
  },

  emitToast: (toast: {
    title: string;
    message?: string;
    tone?: 'success' | 'info' | 'warning' | 'error';
    href?: string;
  }) => {
    if (typeof window === 'undefined') return;
    try {
      window.dispatchEvent(new CustomEvent('myrentnest-toast', { detail: toast }));
    } catch {
      // ignore
    }
  },

  getSupportTickets: (): SupportTicketRecord[] =>
    read<SupportTicketRecord[]>(KEYS.SUPPORT_TICKETS, INITIAL_SUPPORT_TICKETS),

  saveSupportTickets: (items: SupportTicketRecord[]) =>
    write(KEYS.SUPPORT_TICKETS, items.slice(0, 200)),

  addSupportTicket: (
    input: Omit<SupportTicketRecord, 'status' | 'createdAt'> & {
      status?: 'open' | 'replied' | 'resolved';
      createdAt?: string;
    }
  ): SupportTicketRecord => {
    const list = HouseOneStore.getSupportTickets();
    const record: SupportTicketRecord = {
      ...input,
      senderEmail: (input.senderEmail || '').trim().toLowerCase(),
      status: input.status || 'open',
      createdAt: input.createdAt || new Date().toISOString(),
    };
    HouseOneStore.saveSupportTickets([record, ...list]);
    return record;
  },

  replyToSupportTicket: (
    ticketId: string,
    adminReply: string,
    status: 'replied' | 'resolved' = 'replied',
    officerName = 'MyRentNest Compliance Desk'
  ): SupportTicketRecord | undefined => {
    const list = HouseOneStore.getSupportTickets();
    let updatedItem: SupportTicketRecord | undefined;
    const next = list.map((t) => {
      if (t.id !== ticketId) return t;
      updatedItem = {
        ...t,
        adminReply,
        status,
        repliedAt: new Date().toISOString(),
        repliedBy: officerName,
      };
      return updatedItem;
    });
    HouseOneStore.saveSupportTickets(next);
    return updatedItem;
  },

  findDuplicateCatalogueItem: (input: {
    state: string;
    area: string;
    address: string;
    bedrooms: number;
  }): CatalogueItem | undefined => {
    const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, ' ');
    const targetAddr = norm(input.address);
    const targetArea = norm(input.area);
    const targetState = norm(input.state);
    if (!targetAddr) return undefined;
    return HouseOneStore.getCatalogue().find(
      (item) =>
        item.status !== 'unpublished' &&
        norm(item.state) === targetState &&
        norm(item.area) === targetArea &&
        norm(item.address) === targetAddr &&
        Number(item.bedrooms) === Number(input.bedrooms)
    );
  },

  getSavedSearches: (userEmail?: string): SavedSearchRecord[] => {
    const all = read<SavedSearchRecord[]>(KEYS.SAVED_SEARCHES, []);
    if (!userEmail) return all;
    const target = userEmail.trim().toLowerCase();
    return all.filter((s) => s.userEmail === target);
  },

  addSavedSearch: (
    input: Omit<SavedSearchRecord, 'id' | 'createdAt'>
  ): SavedSearchRecord => {
    const all = read<SavedSearchRecord[]>(KEYS.SAVED_SEARCHES, []);
    const record: SavedSearchRecord = {
      ...input,
      id: `ss-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userEmail: input.userEmail.trim().toLowerCase(),
      createdAt: new Date().toISOString(),
    };
    write(KEYS.SAVED_SEARCHES, [record, ...all].slice(0, 100));
    return record;
  },

  deleteSavedSearch: (id: string) => {
    const all = read<SavedSearchRecord[]>(KEYS.SAVED_SEARCHES, []);
    write(
      KEYS.SAVED_SEARCHES,
      all.filter((s) => s.id !== id)
    );
  },

  getPropertyReviews: (propertySlug: string): PropertyReviewRecord[] => {
    const all = read<PropertyReviewRecord[]>(KEYS.REVIEWS, []);
    return all.filter((r) => r.propertySlug === propertySlug);
  },

  addPropertyReview: (
    input: Omit<PropertyReviewRecord, 'id' | 'createdAt'>
  ): PropertyReviewRecord => {
    const all = read<PropertyReviewRecord[]>(KEYS.REVIEWS, []);
    const record: PropertyReviewRecord = {
      ...input,
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      reviewerEmail: input.reviewerEmail.trim().toLowerCase(),
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      createdAt: new Date().toISOString(),
    };
    write(KEYS.REVIEWS, [record, ...all].slice(0, 300));
    return record;
  },
};
