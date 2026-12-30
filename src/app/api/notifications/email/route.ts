import { NextRequest, NextResponse } from 'next/server';
import { EmailTemplateType, isDeliverableEmailAddress, sendPlatformEmail } from '@/lib/email';
import { isAdminRequestAuthenticated } from '@/lib/auth/tokens';

const ADMIN_ONLY_TEMPLATES: EmailTemplateType[] = [
  'listing_status_update',
  'account_status_update',
  'viewing_status_update',
  'document_review_update',
  'viewing_reminder',
  'listing_availability_check',
  'saved_property_updated',
  'saved_search_match',
  'support_ticket_update',
];

export async function POST(request: NextRequest) {
  try {
    // Only authenticated admin officers may invoke notification dispatch directly via HTTP.
    // All user-facing emails (welcome, password_reset, listing_submitted, viewing_requested)
    // are dispatched strictly server-side from their corresponding action routes.
    if (!isAdminRequestAuthenticated(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: admin verification required.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const to = String(body.to || '').trim().toLowerCase();
    const type = body.type as EmailTemplateType;
    const data = (body.data || {}) as Record<string, string | number | undefined>;

    if (!isDeliverableEmailAddress(to)) {
      return NextResponse.json(
        { success: false, error: 'Please provide a valid deliverable email address.' },
        { status: 400 }
      );
    }

    if (!type || !ADMIN_ONLY_TEMPLATES.includes(type)) {
      return NextResponse.json(
        { success: false, error: 'Unsupported or restricted email template type.' },
        { status: 400 }
      );
    }

    const result = await sendPlatformEmail({ to, type, data });
    return NextResponse.json(result);
  } catch (err: unknown) {
    console.error('[API /notifications/email] Error:', err);
    return NextResponse.json(
      { success: false, error: String(err) },
      { status: 500 }
    );
  }
}
