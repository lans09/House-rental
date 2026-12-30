import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isDeliverableEmailAddress, sendPlatformEmail } from '@/lib/email';
import { isAdminRequestAuthenticated } from '@/lib/auth/tokens';

export async function POST(request: NextRequest) {
  if (!isAdminRequestAuthenticated(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: admin verification required.' },
      { status: 401 }
    );
  }

  try {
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

    const ticketId = String(body.ticketId || '').trim();
    const senderEmail = String(body.senderEmail || '').trim().toLowerCase();
    const topic = String(body.topic || 'Support Desk Reply').trim();
    const replyMessage = String(body.replyMessage || '').trim();
    const status = String(body.status || 'replied') === 'resolved' ? 'resolved' : 'replied';

    if (!ticketId || !replyMessage) {
      return NextResponse.json(
        { success: false, error: 'Ticket ID and reply message are required.' },
        { status: 400 }
      );
    }

    if (senderEmail) {
      try {
        const supabase = createAdminClient();
        await supabase.from('notifications').insert({
          recipient_email: senderEmail,
          recipient_role: 'all',
          event_type: 'support_ticket_update',
          category: 'support',
          priority: 'important',
          title: `Admin Reply on #${ticketId}: ${topic}`,
          message: replyMessage.slice(0, 220),
          href: '/support',
          meta: { ticketId, status },
        });
      } catch {
        // Fallback smoothly when Supabase is offline
      }
    }

    let emailNotification = null;
    if (senderEmail && isDeliverableEmailAddress(senderEmail)) {
      emailNotification = await sendPlatformEmail({
        to: senderEmail,
        type: 'support_ticket_update',
        data: {
          ticketId,
          heading: `Response from MyRentNest Desk: ${topic}`,
          message: replyMessage,
        },
      });
    }

    return NextResponse.json({
      success: true,
      ticketId,
      status,
      emailNotification,
    });
  } catch (err) {
    console.error('[API /support/reply POST] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Unable to send support reply.' },
      { status: 500 }
    );
  }
}
