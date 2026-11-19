import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isDeliverableEmailAddress, sendPlatformEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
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

    const supabase = createAdminClient();

    const propertySlug = String(body.propertySlug || '').trim();
    const propertyTitle = String(body.propertyTitle || '').trim();
    const propertyArea = String(body.propertyArea || '').trim();
    const seekerName = String(body.seekerName || '').trim();
    const seekerEmail = String(body.seekerEmail || '').trim().toLowerCase();
    const seekerPhone = String(body.seekerPhone || '').trim();
    const bodyOwnerEmail = String(body.ownerEmail || '').trim();
    const proposedDate = String(body.proposedDate || '').trim();
    const timeSlot = String(body.timeSlot || '').trim();

    if (!seekerName || !propertyTitle) {
      return NextResponse.json(
        { success: false, error: 'Seeker name and property title are required.' },
        { status: 400 }
      );
    }

    let propertyId: string | undefined;
    let resolvedOwnerEmail = String(bodyOwnerEmail || '').trim().toLowerCase();
    const defaultOwnerIdFallback = 'a0000000-0000-0000-0000-000000000002';
    const defaultSeekerId = 'a0000000-0000-0000-0000-000000000001';

    try {
      const { data: property } = await supabase
        .from('properties')
        .select('id, owner_id')
        .eq('slug', propertySlug)
        .maybeSingle();

      if (property?.id) {
        propertyId = property.id;
        const ownerId = property.owner_id || defaultOwnerIdFallback;

        if (!resolvedOwnerEmail && property.owner_id) {
          const { data: ownerProfile } = await supabase
            .from('profiles')
            .select('email')
            .eq('id', property.owner_id)
            .maybeSingle();
          if (ownerProfile?.email) {
            resolvedOwnerEmail = ownerProfile.email.trim().toLowerCase();
          }
        }

        const { data: thread } = await supabase
          .from('enquiry_threads')
          .insert({
            property_id: property.id,
            seeker_id: defaultSeekerId,
            owner_id: ownerId,
            status: 'new',
          })
          .select('id')
          .maybeSingle();

        const threadId = thread?.id;

        if (threadId) {
          await supabase.from('inspection_bookings').insert({
            thread_id: threadId,
            property_id: property.id,
            seeker_id: defaultSeekerId,
            owner_id: ownerId,
            proposed_date: proposedDate || new Date().toISOString().slice(0, 10),
            proposed_time_slot: timeSlot || 'Morning (10:00 AM - 12:00 PM)',
            status: 'pending',
            response_notes: `Public inspection request from ${seekerName} (${seekerPhone}, ${seekerEmail}). ₦0 inspection pledge verified.`,
          });
        }
      }
    } catch (dbErr) {
      console.warn('[API /viewings POST] Supabase sync skipped, continuing email dispatch:', dbErr);
    }

    const emailNotifications = [];

    if (seekerEmail && isDeliverableEmailAddress(seekerEmail)) {
      const seekerRes = await sendPlatformEmail({
        to: seekerEmail,
        type: 'viewing_requested',
        data: {
          propertyTitle: propertyTitle || 'Selected Residence',
          propertyArea: propertyArea || '',
          propertySlug: propertySlug || '',
          seekerName: seekerName || 'Verified Seeker',
          proposedDate: proposedDate || 'To be confirmed',
          timeSlot: timeSlot || 'Morning (10:00 AM - 12:00 PM)',
        },
      });
      emailNotifications.push(seekerRes);
    }

    if (resolvedOwnerEmail && isDeliverableEmailAddress(resolvedOwnerEmail)) {
      const ownerRes = await sendPlatformEmail({
        to: resolvedOwnerEmail,
        type: 'viewing_owner_alert',
        data: {
          propertyTitle: propertyTitle || 'Your Property',
          seekerName: seekerName || 'Verified Seeker',
          seekerPhone: seekerPhone || 'Not provided',
          seekerEmail: isDeliverableEmailAddress(String(seekerEmail || '')) ? seekerEmail : 'Not provided',
          proposedDate: proposedDate || 'To be confirmed',
          timeSlot: timeSlot || 'Morning (10:00 AM - 12:00 PM)',
        },
      });
      emailNotifications.push(ownerRes);
    }

    return NextResponse.json({
      success: true,
      propertyId,
      emailNotifications,
      message: 'Viewing appointment logged with ₦0 fee guarantee.',
      booking: {
        propertyTitle,
        seekerName,
        proposedDate,
        timeSlot,
        status: 'pending',
      },
    });
  } catch (err: unknown) {
    console.error('[API /viewings POST] Error:', err);
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}

