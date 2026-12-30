import { NextRequest, NextResponse } from 'next/server';
import {
  ALL_EMAIL_TEMPLATES,
  buildPlatformEmail,
  EmailTemplateType,
} from '@/lib/email';
import { isAdminRequestAuthenticated } from '@/lib/auth/tokens';

const SAMPLE_DATA: Record<EmailTemplateType, Record<string, string | number>> = {
  welcome: {
    name: 'Chidinma Nwankwo',
    role: 'seeker',
    verifyUrl: 'https://myrentnest.com/verify-email?token=demo-verify-token',
  },
  verify_email: {
    name: 'Chidinma Nwankwo',
    verifyUrl: 'https://myrentnest.com/verify-email?token=demo-verify-token',
  },
  password_reset: { resetUrl: 'https://myrentnest.com/reset-password?token=demo-reset-token' },
  security_alert: {
    name: 'Chidinma Nwankwo',
    summary: 'Your account password was changed from Chrome on macOS.',
  },
  listing_submitted: {
    title: 'Executive 4-Bedroom Serviced Duplex',
    location: 'New Owerri, Imo',
    ownerName: 'Chief Obinna Nwosu',
    rentPrice: 4500000,
    serviceCharge: 350000,
    cautionFee: 450000,
    legalFeePct: 10,
    totalUpfrontEstimate: 5750000,
    powerSummary: 'Prepaid Meter · Band A',
    slug: 'executive-4-bed-duplex-new-owerri',
    imageUrl: '/images/owerri-new-duplex.jpg',
  },
  compliance_new_listing: {
    title: 'Executive 4-Bedroom Serviced Duplex',
    location: 'New Owerri, Imo',
    ownerName: 'Chief Obinna Nwosu',
    ownerEmail: 'obinna@myrentnest.com',
    ownerPhone: '+234 803 555 0199',
    rentPrice: 4500000,
    serviceCharge: 350000,
    legalFeePct: 10,
    photoCount: 6,
    docCount: 3,
  },
  compliance_doc_resubmitted: {
    title: '4-Bed Terrace Duplex, New Owerri',
    fileName: 'Signed_Authorization_Letter_2026.pdf',
    ownerName: 'Adaeze Eze',
  },
  compliance_fraud_alert: {
    propertyAddress: 'Plot 14 Valley Crescent, Enugu',
    agentNameOrPhone: '0803-000-0000 (External Caretaker)',
    amountDemanded: '₦10,000 Inspection Fee',
    reporterContact: 'seeker@myrentnest.com',
    incidentNotes: 'Requested transfer before releasing estate gate code.',
  },
  compliance_support_ticket: {
    ticketId: 'MRN-4821',
    senderEmail: 'emeka.oki@myrentnest.com',
    topic: 'Deed of Assignment Clarification',
    message: 'Uploaded updated survey plan page 2 for verification.',
  },
  listing_status_update: {
    title: 'Executive 4-Bedroom Serviced Duplex',
    location: 'New Owerri, Imo',
    ownerName: 'Chief Obinna Nwosu',
    rentPrice: 4500000,
    status: 'published',
    slug: 'executive-4-bed-duplex-new-owerri',
    note: 'Ownership letter & C of O verified by our review team.',
    imageUrl: '/images/owerri-new-duplex.jpg',
  },
  document_review_update: {
    title: '4-Bed Terrace Duplex, New Owerri',
    ownerName: 'Adaeze Eze',
    fileName: 'Owner_Authorization_Letter.pdf',
    status: 'needs_clarification',
    note: 'Signature page is cropped — please upload a full, clear A4 scan.',
  },
  viewing_requested: {
    propertyTitle: 'Contemporary 5-Bedroom Luxury Duplex',
    propertyArea: 'GRA Onitsha, Anambra',
    proposedDate: '2026-11-22',
    timeSlot: '11:00 AM – 1:00 PM',
    seekerName: 'Ngozi Okafor',
    propertySlug: 'contemporary-5-bed-duplex-gra-onitsha',
    imageUrl: '/images/onitsha-gra-luxury-duplex.jpg',
  },
  viewing_owner_alert: {
    propertyTitle: 'Contemporary 5-Bedroom Luxury Duplex',
    ownerName: 'Chief Chukwudi Obi',
    seekerName: 'Ngozi Okafor',
    seekerPhone: '+234 806 234 1190',
    seekerEmail: 'ngozi.okafor@myrentnest.com',
    proposedDate: '2026-11-22',
    timeSlot: '11:00 AM – 1:00 PM',
  },
  viewing_status_update: {
    propertyTitle: 'Contemporary 5-Bedroom Luxury Duplex',
    propertyArea: 'GRA Onitsha, Anambra',
    status: 'confirmed',
    seekerName: 'Ngozi Okafor',
    proposedDate: '2026-11-22',
    timeSlot: '11:00 AM – 1:00 PM',
    note: 'Security gate pass logged under Ngozi Okafor. Call 0803-xxx-xx18 on arrival.',
  },
  viewing_reminder: {
    propertyTitle: 'Contemporary 5-Bedroom Luxury Duplex',
    propertyArea: 'GRA Onitsha, Anambra',
    seekerName: 'Ngozi Okafor',
    proposedDate: '2026-11-22',
    timeSlot: '11:00 AM – 1:00 PM',
  },
  listing_availability_check: {
    propertyTitle: 'Contemporary 5-Bedroom Luxury Duplex',
    ownerName: 'Chief Chukwudi Obi',
  },
  saved_property_updated: {
    title: '3-Bedroom Serviced Flat',
    location: 'Independence Layout, Enugu',
    seekerName: 'Chidinma Nwankwo',
    slug: 'executive-3-bed-flat-enugu',
    rentPrice: 2800000,
    changeSummary: 'Annual rent was reduced by ₦200,000 by the owner.',
    imageUrl: '/images/enugu-flagship-mansion.jpg',
  },
  saved_search_match: {
    title: '4-Bedroom Duplex in Awka',
    location: 'Ngozika Estate, Awka',
    rentPrice: 3800000,
    slug: 'executive-4-bed-duplex-awka',
    imageUrl: '/images/awka-ngozika-duplex.jpg',
  },
  contact_unlocked: {
    title: 'Executive 4-Bedroom Serviced Duplex',
    area: 'New Owerri, Imo',
    slug: 'executive-4-bed-duplex-new-owerri',
    ownerName: 'Barrister Nnamdi Okereke & Co.',
    rentPrice: 4500000,
    serviceCharge: 600000,
    cautionFee: 350000,
    legalFeePct: 10,
    agencyFeePct: 0,
    totalUpfrontEstimate: 5900000,
    audience: 'seeker',
    imageUrl: '/images/owerri-new-duplex.jpg',
  },
  support_ticket_update: {
    ticketId: 'MRN-4821',
    heading: 'Report Received — Zero Inspection Fee Desk',
    message:
      'Our verification team has flagged the listing and contacted the property owner. We will keep you updated.',
  },
  account_status_update: {
    name: 'Chief Obinna Nwosu',
    status: 'active',
    note: 'Identity & direct owner verification complete.',
  },
};

const TEMPLATE_VARIANTS: Partial<
  Record<EmailTemplateType, Record<string, Record<string, string | number>>>
> = {
  welcome: {
    seeker: { role: 'seeker' },
    owner: { role: 'owner', name: 'Chief Obinna Nwosu' },
  },
  listing_status_update: {
    published: { status: 'published' },
    needs_changes: {
      status: 'needs_changes',
      note: 'Please upload a clearer photo of the prepaid meter and complete the caution fee field.',
    },
  },
  document_review_update: {
    needs_clarification: { status: 'needs_clarification' },
    verified: {
      status: 'verified',
      note: 'Ownership document matched and approved.',
    },
  },
  viewing_status_update: {
    confirmed: { status: 'confirmed' },
    rescheduled: {
      status: 'rescheduled',
      proposedDate: '2026-11-24',
      timeSlot: '2:00 PM – 4:00 PM',
      note: 'Owner requested Tuesday afternoon instead. Confirm in your dashboard.',
    },
  },
  contact_unlocked: {
    seeker: { audience: 'seeker' },
    owner: { audience: 'owner' },
  },
  account_status_update: {
    active: { status: 'active' },
    suspended: {
      status: 'suspended',
      note: 'Pending review of a reported inspection fee violation.',
    },
  },
};

export async function GET(request: NextRequest) {
  if (!isAdminRequestAuthenticated(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: admin verification required.' },
      { status: 401 }
    );
  }

  const rawType = request.nextUrl.searchParams.get('type') as EmailTemplateType | null;
  const templateType: EmailTemplateType =
    rawType && ALL_EMAIL_TEMPLATES.includes(rawType) ? rawType : 'listing_submitted';
  const variant = request.nextUrl.searchParams.get('variant') || '';

  const baseData = SAMPLE_DATA[templateType] || {};
  const variantOverrides =
    variant && TEMPLATE_VARIANTS[templateType]?.[variant]
      ? TEMPLATE_VARIANTS[templateType]![variant]
      : {};

  const rendered = buildPlatformEmail({
    to: 'preview@myrentnest.com',
    type: templateType,
    data: { ...baseData, ...variantOverrides },
  });

  if (request.nextUrl.searchParams.get('format') === 'json') {
    const availableVariants = TEMPLATE_VARIANTS[templateType]
      ? Object.keys(TEMPLATE_VARIANTS[templateType]!)
      : [];

    return NextResponse.json({
      success: true,
      type: templateType,
      variant: variant || availableVariants[0] || null,
      availableVariants,
      availableTypes: ALL_EMAIL_TEMPLATES,
      ...rendered,
    });
  }

  return new NextResponse(rendered.html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
