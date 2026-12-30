export type EmailTemplateType =
  | 'welcome'
  | 'verify_email'
  | 'password_reset'
  | 'security_alert'
  | 'listing_submitted'
  | 'compliance_new_listing'
  | 'compliance_doc_resubmitted'
  | 'compliance_fraud_alert'
  | 'compliance_support_ticket'
  | 'listing_status_update'
  | 'document_review_update'
  | 'viewing_requested'
  | 'viewing_owner_alert'
  | 'viewing_status_update'
  | 'viewing_reminder'
  | 'listing_availability_check'
  | 'saved_property_updated'
  | 'saved_search_match'
  | 'contact_unlocked'
  | 'support_ticket_update'
  | 'account_status_update';

export const ALL_EMAIL_TEMPLATES: EmailTemplateType[] = [
  'welcome',
  'verify_email',
  'password_reset',
  'security_alert',
  'listing_submitted',
  'compliance_new_listing',
  'compliance_doc_resubmitted',
  'compliance_fraud_alert',
  'compliance_support_ticket',
  'listing_status_update',
  'document_review_update',
  'viewing_requested',
  'viewing_owner_alert',
  'viewing_status_update',
  'viewing_reminder',
  'listing_availability_check',
  'saved_property_updated',
  'saved_search_match',
  'contact_unlocked',
  'support_ticket_update',
  'account_status_update',
];

export interface EmailDispatchPayload {
  to: string;
  type: EmailTemplateType;
  data: Record<string, string | number | undefined>;
}

export interface EmailDispatchResult {
  success: boolean;
  delivered: boolean;
  channel: 'resend' | 'audit-log';
  providerMessageId?: string;
  to: string;
  subject: string;
  previewText: string;
  error?: string;
}

export interface RenderedPlatformEmail {
  subject: string;
  preheader: string;
  text: string;
  html: string;
}

const EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

const PLACEHOLDER_EMAILS = new Set([
  'seeker@myrentnest.com',
  'placeholder@myrentnest.com',
  'test@example.com',
]);

export function isValidEmailAddress(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return EMAIL_REGEX.test(normalized);
}

export function isDeliverableEmailAddress(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return isValidEmailAddress(normalized) && !PLACEHOLDER_EMAILS.has(normalized);
}

export function getComplianceAlertEmail(): string {
  return (process.env.COMPLIANCE_ALERT_EMAIL || 'compliance@myrentnest.com')
    .trim()
    .toLowerCase();
}

export function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'https://myrentnest.com').replace(/\/+$/, '');
}

export function escapeHtml(value: unknown): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeAppUrl(pathOrUrl: string): string {
  const baseUrl = getAppBaseUrl();
  const trimmed = String(pathOrUrl || '').trim();
  if (!trimmed) return baseUrl;
  if (trimmed.startsWith('/')) {
    return `${baseUrl}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fallback below
  }
  return baseUrl;
}

export function formatNaira(val: string | number | undefined): string {
  const num = Number(val || 0);
  return `₦${num.toLocaleString('en-NG')}`;
}

export function buildGoogleCalendarUrl({
  title,
  details,
  location,
  dateIso,
}: {
  title: string;
  details: string;
  location?: string;
  dateIso?: string;
}): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details,
  });
  if (location) {
    params.set('location', location);
  }
  if (dateIso && /^\d{4}-\d{2}-\d{2}/.test(dateIso.trim())) {
    const compact = dateIso.trim().slice(0, 10).replace(/-/g, '');
    // Default 1-hour slot at 11:00 WAT (10:00 UTC) when exact clock is freeform
    params.set('dates', `${compact}T100000Z/${compact}T110000Z`);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function getPreheaderPadding(): string {
  // Zero-width non-joiner + non-breaking space padding prevents Gmail/iOS Mail
  // from pulling masthead text into the inbox preview snippet.
  return '&#847;&zwnj;&nbsp;'.repeat(42);
}
