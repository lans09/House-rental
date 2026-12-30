import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  getComplianceAlertEmail,
  isDeliverableEmailAddress,
  sendPlatformEmail,
} from '@/lib/email';
import { isAdminRequestAuthenticated } from '@/lib/auth/tokens';
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';

export async function GET(request: NextRequest) {
  const email = (request.nextUrl.searchParams.get('email') || '').trim().toLowerCase();
  const role = (request.nextUrl.searchParams.get('role') || 'seeker').trim().toLowerCase();
  const isAdmin = isAdminRequestAuthenticated(request);

  try {
    const supabase = createAdminClient();
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (isAdmin && role === 'admin') {
      query = query.or('recipient_role.eq.admin,recipient_role.eq.all');
    } else if (email) {
      query = query.or(
        `recipient_email.ilike.${email},and(recipient_email.eq.*,recipient_role.eq.${role}),and(recipient_email.eq.*,recipient_role.eq.all)`
      );
    } else {
      return NextResponse.json({ success: true, notifications: [] });
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ success: true, notifications: [] });
    }

    return NextResponse.json({
      success: true,
      notifications: (data || []).map((row) => ({
        id: row.id,
        recipientEmail: row.recipient_email,
        recipientRole: row.recipient_role,
        eventType: row.event_type,
        category: row.category,
        priority: row.priority,
        title: row.title,
        message: row.message,
        href: row.href || undefined,
        read: Boolean(row.is_read),
        createdAt: row.created_at,
        meta: row.meta || undefined,
      })),
    });
  } catch {
    return NextResponse.json({ success: true, notifications: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const rl = checkRateLimit(request, {
      bucket: 'notifications:post',
      limit: 30,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec);
    }

    const body = await request.json();
    const action = String(body.action || '').trim();
    const supabase = createAdminClient();

    if (action === 'fraud_report') {
      const propertyAddress = String(body.propertyAddress || '').trim();
      const agentNameOrPhone = String(body.agentNameOrPhone || '').trim();
      const amountDemanded = String(body.amountDemanded || '').trim();
      const incidentNotes = String(body.incidentNotes || '').trim();
      const reporterContact = String(body.reporterContact || '').trim();
      const ticketId = `FRD-${Date.now().toString().slice(-5)}`;

      if (!propertyAddress || !amountDemanded) {
        return NextResponse.json(
          { success: false, error: 'Property and demanded amount are required.' },
          { status: 400 }
        );
      }

      try {
        await supabase.from('notifications').insert({
          recipient_email: '*',
          recipient_role: 'admin',
          event_type: 'compliance_fraud_alert',
          category: 'security',
          priority: 'urgent',
          title: `₦0 Fee Violation Report: ${propertyAddress}`,
          message: `${amountDemanded} demanded by ${agentNameOrPhone || 'custodian'}.`,
          href: '/admin',
          meta: { ticketId, propertyAddress, amountDemanded },
        });
      } catch {
        // Fallback smoothly when Supabase is offline
      }

      const emailNotifications = [];
      emailNotifications.push(
        await sendPlatformEmail({
          to: getComplianceAlertEmail(),
          type: 'compliance_fraud_alert',
          data: {
            propertyAddress,
            agentNameOrPhone,
            amountDemanded,
            incidentNotes,
            reporterContact,
          },
        })
      );

      if (reporterContact && isDeliverableEmailAddress(reporterContact)) {
        emailNotifications.push(
          await sendPlatformEmail({
            to: reporterContact,
            type: 'support_ticket_update',
            data: {
              ticketId,
              heading: 'Report Received — Zero Inspection Fee Desk',
              message: `Thank you for reporting "${propertyAddress}". Our compliance team has logged reference #${ticketId} and is contacting the property custodian directly.`,
            },
          })
        );
      }

      return NextResponse.json({ success: true, ticketId, emailNotifications });
    }

    if (action === 'support_ticket') {
      const senderEmail = String(body.senderEmail || '').trim().toLowerCase();
      const topic = String(body.topic || 'General Verification Enquiry').trim();
      const message = String(body.message || '').trim();
      const ticketId = `RME-${Date.now().toString().slice(-5)}`;

      if (!message) {
        return NextResponse.json(
          { success: false, error: 'Please enter details for your enquiry.' },
          { status: 400 }
        );
      }

      try {
        await supabase.from('notifications').insert({
          recipient_email: '*',
          recipient_role: 'admin',
          event_type: 'compliance_support_ticket',
          category: 'support',
          priority: 'important',
          title: `Support Enquiry #${ticketId}: ${topic}`,
          message: message.slice(0, 180),
          href: '/admin',
          meta: { ticketId, senderEmail },
        });
      } catch {
        // graceful offline fallback
      }

      const emailNotifications = [];
      emailNotifications.push(
        await sendPlatformEmail({
          to: getComplianceAlertEmail(),
          type: 'compliance_support_ticket',
          data: { ticketId, senderEmail, topic, message },
        })
      );

      if (senderEmail && isDeliverableEmailAddress(senderEmail)) {
        emailNotifications.push(
          await sendPlatformEmail({
            to: senderEmail,
            type: 'support_ticket_update',
            data: {
              ticketId,
              heading: `Support Request Logged: ${topic}`,
              message:
                'Our verification desk has received your enquiry and typically replies within 24 hours.',
            },
          })
        );
      }

      return NextResponse.json({ success: true, ticketId, emailNotifications });
    }

    if (action === 'contact_unlocked') {
      const seekerEmail = String(body.seekerEmail || '').trim().toLowerCase();
      const ownerEmail = String(body.ownerEmail || '').trim().toLowerCase();
      const title = String(body.title || 'Verified Property').trim();
      const area = String(body.area || '').trim();
      const slug = String(body.slug || '').trim();
      const ownerName = String(body.ownerName || 'Property Owner').trim();
      const rentPrice = Number(body.rentPrice || 0);
      const serviceCharge = Number(body.serviceCharge || 0);
      const cautionFee = Number(body.cautionFee || 0);
      const legalFeePct = body.legalFeePct !== undefined ? Number(body.legalFeePct) : 0;
      const agencyFeePct = body.agencyFeePct !== undefined ? Number(body.agencyFeePct) : 0;
      const imageUrl = body.imageUrl ? String(body.imageUrl) : undefined;
      const computedMoveIn =
        rentPrice +
        serviceCharge +
        cautionFee +
        Math.round((rentPrice * legalFeePct) / 100) +
        Math.round((rentPrice * agencyFeePct) / 100);
      const totalUpfrontEstimate = Number(body.totalUpfrontEstimate || computedMoveIn || rentPrice);
      const notifyOwnerEmail = Boolean(body.notifyOwnerEmail ?? true);

      try {
        const rows = [];
        if (seekerEmail) {
          rows.push({
            recipient_email: seekerEmail,
            recipient_role: 'seeker',
            event_type: 'contact_unlocked',
            category: 'listing',
            priority: 'normal',
            title: `Unlocked direct mandate: ${title}`,
            message: `Direct contact with ${ownerName} unlocked with ₦0 viewing fee protection.`,
            href: slug ? `/properties/${slug}` : '/properties',
          });
        }
        if (ownerEmail) {
          rows.push({
            recipient_email: ownerEmail,
            recipient_role: 'owner',
            event_type: 'lead_contact_unlocked',
            category: 'listing',
            priority: 'normal',
            title: `Verified seeker unlocked your contact`,
            message: `A verified seeker revealed your WhatsApp contact for "${title}".`,
            href: '/dashboard',
          });
        }
        if (rows.length > 0) {
          await supabase.from('notifications').insert(rows);
        }
      } catch {
        // graceful fallback
      }

      const emailNotifications = [];
      if (seekerEmail && isDeliverableEmailAddress(seekerEmail)) {
        emailNotifications.push(
          await sendPlatformEmail({
            to: seekerEmail,
            type: 'contact_unlocked',
            data: {
              title,
              area,
              slug,
              ownerName,
              rentPrice,
              serviceCharge,
              cautionFee,
              legalFeePct,
              agencyFeePct,
              totalUpfrontEstimate,
              imageUrl,
              audience: 'seeker',
            },
          })
        );
      }
      if (notifyOwnerEmail && ownerEmail && isDeliverableEmailAddress(ownerEmail)) {
        emailNotifications.push(
          await sendPlatformEmail({
            to: ownerEmail,
            type: 'contact_unlocked',
            data: {
              title,
              area,
              slug,
              ownerName,
              rentPrice,
              totalUpfrontEstimate,
              audience: 'owner',
            },
          })
        );
      }

      return NextResponse.json({ success: true, emailNotifications });
    }

    if (action === 'doc_resubmitted') {
      const title = String(body.title || 'Property Dossier').trim();
      const fileName = String(body.fileName || 'Supporting Document').trim();
      const ownerName = String(body.ownerName || 'Property Owner').trim();

      try {
        await supabase.from('notifications').insert({
          recipient_email: '*',
          recipient_role: 'admin',
          event_type: 'compliance_doc_resubmitted',
          category: 'verification',
          priority: 'important',
          title: `Clarification uploaded: ${fileName}`,
          message: `${ownerName} uploaded a replacement file for "${title}".`,
          href: '/admin',
        });
      } catch {
        // fallback
      }

      const emailResult = await sendPlatformEmail({
        to: getComplianceAlertEmail(),
        type: 'compliance_doc_resubmitted',
        data: { title, fileName, ownerName },
      });

      return NextResponse.json({ success: true, emailNotification: emailResult });
    }

    return NextResponse.json(
      { success: false, error: 'Unsupported notification action.' },
      { status: 400 }
    );
  } catch (err) {
    console.error('[API /notifications POST] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Unable to dispatch notification.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const id = String(body.id || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const markAll = Boolean(body.markAll);

    const supabase = createAdminClient();
    if (markAll && email) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .ilike('recipient_email', email);
    } else if (id) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
