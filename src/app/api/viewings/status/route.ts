import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isDeliverableEmailAddress, sendPlatformEmail } from '@/lib/email';
import {
  getAuthenticatedUserSession,
  isAdminRequestAuthenticated,
} from '@/lib/auth/tokens';
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';

const ALLOWED_STATUSES = ['confirmed', 'completed', 'declined'] as const;

export async function POST(request: NextRequest) {
  try {
    if (!isAdminRequestAuthenticated(request) && !getAuthenticatedUserSession(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: please sign in to update viewing status.' },
        { status: 401 }
      );
    }

    const rl = checkRateLimit(request, {
      bucket: 'viewings:status',
      limit: 30,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec);
    }
    let body: Record<string, unknown>;
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return NextResponse.json(
          { success: false, error: 'Request body must be a JSON object.' },
          { status: 400 }
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }
    const status = String(body.status || '') as (typeof ALLOWED_STATUSES)[number];
    const seekerEmail = String(body.seekerEmail || '').trim().toLowerCase();
    const seekerName = String(body.seekerName || 'Verified Seeker').trim();
    const propertyTitle = String(body.propertyTitle || 'Selected Residence').trim();
    const proposedDate = String(body.proposedDate || '').trim();
    const timeSlot = String(body.timeSlot || '').trim();
    const note = String(body.note || '').trim();
    const bookingId = body.bookingId ? String(body.bookingId) : undefined;

    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid viewing status.' },
        { status: 400 }
      );
    }

    // Attempt Supabase update if bookingId is a UUID
    if (bookingId && /^[0-9a-f-]{36}$/i.test(bookingId)) {
      try {
        const supabase = createAdminClient();
        await supabase
          .from('inspection_bookings')
          .update({ status, response_notes: note || undefined })
          .eq('id', bookingId);
      } catch (err) {
        console.warn('[API /viewings/status] Supabase update skipped:', err);
      }
    }

    let emailResult = null;
    if (seekerEmail && isDeliverableEmailAddress(seekerEmail)) {
      emailResult = await sendPlatformEmail({
        to: seekerEmail,
        type: 'viewing_status_update',
        data: {
          propertyTitle,
          seekerName,
          status,
          proposedDate,
          timeSlot,
          note,
        },
      });
    }

    return NextResponse.json({
      success: true,
      emailNotification: emailResult,
    });
  } catch (err: unknown) {
    console.error('[API /viewings/status] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Unable to update viewing status right now.' },
      { status: 500 }
    );
  }
}
