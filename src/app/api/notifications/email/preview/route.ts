import { NextRequest, NextResponse } from 'next/server';
import {
  ALL_EMAIL_TEMPLATES,
  buildPlatformEmail,
  EmailTemplateType,
} from '@/lib/email';

const SAMPLE_DATA: Record<EmailTemplateType, Record<string, string | number>> = {
  welcome: { name: 'Chidinma Nwankwo', role: 'seeker' },
  password_reset: { resetUrl: 'https://myrentnest.com/login?reset=demo-token' },
  security_alert: {
    name: 'Chidinma Nwankwo',
    summary: 'Your account password was changed from Chrome on macOS.',
  },
  listing_submitted: {
    title: 'Executive 4-Bedroom Detached Duplex with BQ',
    location: 'Independence Layout, Enugu',
    ownerName: 'Chief Obinna Nwosu',
    rentPrice: 4800000,
    serviceCharge: 350000,
    cautionFee: 450000,
    legalFeePct: 10,
    totalUpfrontEstimate: 6080000,
    powerSummary: 'Prepaid Meter · Band A',
    slug: 'executive-4-bed-duplex-independence-layout',
  },
  compliance_new_listing: {
    title: 'Executive 4-Bedroom Detached Duplex with BQ',
    location: 'Independence Layout, Enugu',
    ownerName: 'Chief Obinna Nwosu',
    ownerEmail: 'obinna@myrentnest.com',
    ownerPhone: '+234 803 555 0199',
    rentPrice: 4800000,
    serviceCharge: 350000,
    legalFeePct: 10,
    photoCount: 6,
    docCount: 3,
  },
  compliance_doc_resubmitted: {
    title: '4-Bed Terrace Duplex, New Owerri',
    fileName: 'Signed_Mandate_Authorization_2026.pdf',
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
    ticketId: 'RME-4821',
    senderEmail: 'emeka.oki@myrentnest.com',
    topic: 'Deed of Assignment Clarification',
    message: 'Uploaded updated survey plan page 2 for verification.',
  },
  listing_status_update: {
    title: 'Executive 4-Bedroom Detached Duplex with BQ',
    status: 'published',
    slug: 'executive-4-bed-duplex-new-owerri',
    note: 'Direct mandate letter & C of O verified by desk officer.',
  },
  document_review_update: {
    title: '4-Bed Terrace Duplex, New Owerri',
    fileName: 'Landlord_Mandate_Letter.pdf',
    status: 'needs_clarification',
    note: 'Signature page is cropped — please re-upload full A4 scan.',
  },
  viewing_requested: {
    propertyTitle: 'Contemporary 5-Bedroom Luxury Duplex',
    propertyArea: 'GRA Onitsha, Anambra',
    proposedDate: '2026-11-22',
    timeSlot: '11:00 AM – 1:00 PM',
    seekerName: 'Ngozi Okafor',
    propertySlug: 'contemporary-5-bed-duplex-gra-onitsha',
  },
  viewing_owner_alert: {
    propertyTitle: 'Contemporary 5-Bedroom Luxury Duplex',
    seekerName: 'Ngozi Okafor',
    seekerPhone: '+234 806 234 1190',
    seekerEmail: 'ngozi.okafor@myrentnest.com',
    proposedDate: '2026-11-22',
    timeSlot: '11:00 AM – 1:00 PM',
  },
  viewing_status_update: {
    propertyTitle: 'Contemporary 5-Bedroom Luxury Duplex',
    status: 'confirmed',
    seekerName: 'Ngozi Okafor',
    proposedDate: '2026-11-22',
    timeSlot: '11:00 AM – 1:00 PM',
    note: 'Security gate pass logged under Ngozi Okafor. Call 0803-xxx-xx18 at the gate.',
  },
  viewing_reminder: {
    propertyTitle: 'Contemporary 5-Bedroom Luxury Duplex',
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
    slug: 'executive-3-bed-flat-new-owerri',
    rentPrice: 2800000,
    changeSummary: 'Annual rent reduced by ₦200,000 by the landlord.',
  },
  saved_search_match: {
    title: '4-Bedroom Duplex in Awka',
    location: 'Ngozika Estate, Awka',
    rentPrice: 3800000,
    slug: 'executive-4-bed-duplex-new-owerri',
  },
  contact_unlocked: {
    title: 'Contemporary 5-Bedroom Luxury Duplex',
    area: 'GRA Onitsha, Anambra',
    slug: 'contemporary-5-bed-duplex-gra-onitsha',
    ownerName: 'Chief Chukwudi Obi',
    rentPrice: 6500000,
    totalUpfrontEstimate: 7850000,
    audience: 'seeker',
  },
  support_ticket_update: {
    ticketId: 'RME-4821',
    heading: 'Report Received — Zero Inspection Fee Desk',
    message: 'Our compliance officer has flagged the listing and contacted the owner.',
  },
  account_status_update: {
    name: 'Chief Obinna Nwosu',
    status: 'active',
    note: 'Identity & direct mandate pledge verified.',
  },
};

export async function GET(request: NextRequest) {
  const adminCookie = request.cookies.get('rme_admin_verified')?.value;
  if (adminCookie !== '1') {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: admin verification required.' },
      { status: 401 }
    );
  }

  const rawType = request.nextUrl.searchParams.get('type') as EmailTemplateType | null;
  const templateType: EmailTemplateType =
    rawType && ALL_EMAIL_TEMPLATES.includes(rawType) ? rawType : 'listing_submitted';

  const rendered = buildPlatformEmail({
    to: 'preview@myrentnest.com',
    type: templateType,
    data: SAMPLE_DATA[templateType] || {},
  });

  if (request.nextUrl.searchParams.get('format') === 'json') {
    return NextResponse.json({
      success: true,
      type: templateType,
      availableTypes: ALL_EMAIL_TEMPLATES,
      ...rendered,
    });
  }

  return new NextResponse(rendered.html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
