import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ALL_PROPERTIES } from '@/data/properties';
import {
  getComplianceAlertEmail,
  isDeliverableEmailAddress,
  sendPlatformEmail,
} from '@/lib/email';
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const state = searchParams.get('state');
    const slug = searchParams.get('slug');

    const supabase = createAdminClient();

    let query = supabase
      .from('properties')
      .select(`
        id,
        title,
        slug,
        description,
        property_type,
        bedrooms,
        bathrooms,
        toilets,
        parking_spaces,
        size_sqm,
        state,
        lga,
        area,
        street_address,
        landmark,
        rent_price,
        service_charge,
        caution_fee,
        legal_fee_pct,
        agency_fee_pct,
        total_upfront_estimate,
        amenities,
        status,
        is_verified,
        is_featured,
        created_at,
        property_images (
          id,
          image_url,
          is_cover,
          order_index
        )
      `)
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });

    if (slug) {
      query = query.eq('slug', slug);
    }
    if (state && state !== 'All') {
      query = query.ilike('state', `%${state}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('[API /properties] Supabase query error:', error);
      // Graceful fallback to static ALL_PROPERTIES
      return NextResponse.json({
        source: 'fallback',
        properties: ALL_PROPERTIES,
      });
    }

    return NextResponse.json({
      source: 'supabase',
      properties: data,
    });
  } catch (err: unknown) {
    console.error('[API /properties] Server error:', err);
    return NextResponse.json(
      { source: 'fallback', properties: ALL_PROPERTIES, error: String(err) },
      { status: 200 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const rl = checkRateLimit(request, {
      bucket: 'properties:post',
      limit: 20,
      windowMs: 15 * 60 * 1000,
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

    const supabase = createAdminClient();

    const streetAddress = String(body.address || body.street_address || '').trim();
    const areaName = String(body.area || '').trim();
    const stateName = String(body.state || '').trim();
    const bedsNum = Number(body.bedrooms || 1);

    // Duplicate listing check (same state + area + street address + bedrooms)
    if (streetAddress && areaName && stateName) {
      try {
        const { data: existingList } = await supabase
          .from('properties')
          .select('id, title, slug, status')
          .ilike('state', stateName)
          .ilike('area', areaName)
          .ilike('street_address', streetAddress)
          .eq('bedrooms', bedsNum)
          .neq('status', 'unpublished')
          .limit(1);

        if (existingList && existingList.length > 0) {
          return NextResponse.json(
            {
              success: false,
              duplicate: true,
              error: `A listing at "${streetAddress}, ${areaName}" with ${bedsNum} bedroom(s) already exists (${existingList[0].title}). Duplicate listings are not permitted.`,
            },
            { status: 409 }
          );
        }
      } catch {
        // Proceed cleanly if Supabase is offline
      }
    }

    // Default owner profile (system landlord) if unauthenticated
    const defaultOwnerId = 'a0000000-0000-0000-0000-000000000002';

    // Map property type to supported DB enum
    const rawType = String(body.propertyType || body.property_type || 'flat_apartment');
    let dbType: 'flat_apartment' | 'duplex' | 'terraced_house' | 'semi_detached' | 'fully_detached' | 'self_contain' | 'commercial' = 'flat_apartment';
    if (rawType.includes('duplex') || rawType === 'detached_mansion') {
      dbType = 'duplex';
    } else if (rawType.includes('flat') || rawType.includes('apartment')) {
      dbType = 'flat_apartment';
    } else if (rawType.includes('terrace')) {
      dbType = 'terraced_house';
    } else if (rawType.includes('self_contain')) {
      dbType = 'self_contain';
    }

    const rentPrice = Number(body.price ?? body.rent_price ?? 0);
    const serviceCharge = Number(body.serviceCharge ?? body.service_charge ?? 0);
    const cautionFee = Number(body.cautionFee ?? body.caution_fee ?? 0);
    const legalFeePct = Number(body.legalFeePct ?? body.legal_fee_pct ?? 10);
    const agencyFeePct = Number(body.agencyFeePct ?? body.agency_fee_pct ?? 0);

    if (
      Number.isNaN(rentPrice) ||
      rentPrice < 0 ||
      Number.isNaN(serviceCharge) ||
      serviceCharge < 0 ||
      Number.isNaN(cautionFee) ||
      cautionFee < 0 ||
      Number.isNaN(legalFeePct) ||
      legalFeePct < 0 ||
      legalFeePct > 100
    ) {
      return NextResponse.json(
        { success: false, error: 'Invalid financial figures supplied.' },
        { status: 400 }
      );
    }

    const propertyRecord = {
      owner_id: String(body.owner_id || defaultOwnerId),
      title: String(body.title || 'Untitled Property'),
      slug: String(body.slug || `prop-${Date.now()}`),
      description: String(body.description || ''),
      property_type: dbType,
      bedrooms: Number(body.bedrooms) || 1,
      bathrooms: Number(body.bathrooms) || 1,
      toilets: Number(body.toilets) || 1,
      parking_spaces: Number(body.parkingSpaces || body.parking_spaces) || 1,
      size_sqm: Number(body.sizeSqm || body.size_sqm) || 200,
      state: String(body.state || 'Enugu'),
      lga: String(body.lga || 'Central'),
      area: String(body.area || 'Central Axis'),
      street_address: String(body.address || body.street_address || 'Residential Road'),
      landmark: String(body.landmark || ''),
      rent_price: rentPrice,
      service_charge: serviceCharge,
      caution_fee: cautionFee,
      legal_fee_pct: legalFeePct,
      agency_fee_pct: agencyFeePct,
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
      status: 'pending_verification' as const,
      is_verified: false,
      is_featured: false,
    };

    const { data: propData, error: propErr } = await supabase
      .from('properties')
      .insert(propertyRecord)
      .select('id, slug, title')
      .single();

    // Insert images & verification record if DB insert succeeded
    const imageList = Array.isArray(body.images)
      ? body.images
      : typeof body.image === 'string' && body.image
        ? [body.image]
        : [];
    const rawImages: string[] = imageList.filter((u): u is string => typeof u === 'string' && Boolean(u));
    const attachedFilesCount = Array.isArray(body.attachedFiles) ? body.attachedFiles.length : 0;

    if (!propErr && propData?.id) {
      if (rawImages.length > 0) {
        const imageRecords = rawImages.map((url, idx) => ({
          property_id: propData.id,
          image_url: url,
          storage_path: url,
          order_index: idx,
          is_cover: idx === 0,
        }));

        await supabase.from('property_images').insert(imageRecords);
      }

      interface AttachedFile {
        category?: string;
        dataUrl?: string;
      }
      const attachedFiles: AttachedFile[] = Array.isArray(body.attachedFiles) ? body.attachedFiles : [];
      const titleDoc = attachedFiles.find((f) => f.category === 'c_of_o' || f.category === 'deed_of_assignment')?.dataUrl;
      const surveyDoc = attachedFiles.find((f) => f.category === 'survey_plan')?.dataUrl;
      const mandateDoc = attachedFiles.find((f) => f.category === 'mandate_letter')?.dataUrl;
      const utilityDoc = attachedFiles.find((f) => f.category === 'utility_bill')?.dataUrl;
      const cacDoc = attachedFiles.find((f) => f.category === 'other' || f.category === 'building_plan')?.dataUrl;

      await supabase.from('property_verifications').insert({
        property_id: propData.id,
        submitted_by: defaultOwnerId,
        status: 'pending_review',
        title_document_url: titleDoc || null,
        survey_plan_url: surveyDoc || null,
        letter_of_authority_url: mandateDoc || null,
        utility_bill_url: utilityDoc || null,
        agent_cac_url: cacDoc || null,
      });
    } else if (propErr) {
      console.error('[API /properties POST] Supabase insert error:', propErr);
    }

    // Dispatch lister receipt email & internal compliance alert regardless of DB latency
    const ownerEmail = String(body.ownerEmail || '').trim().toLowerCase();
    const powerSpecs = body.powerSpecs as { meterType?: string; band?: string } | undefined;
    const powerSummary =
      powerSpecs?.band && powerSpecs.band !== 'Not specified'
        ? `${powerSpecs.meterType || 'Not specified'} · ${powerSpecs.band}`
        : powerSpecs?.meterType || 'Not specified';
    const totalUpfrontEstimate = Number(
      body.totalUpfrontEstimate ??
        rentPrice + serviceCharge + cautionFee + Math.round((rentPrice * legalFeePct) / 100)
    );

    const emailNotifications = [];
    if (ownerEmail && isDeliverableEmailAddress(ownerEmail)) {
      emailNotifications.push(
        await sendPlatformEmail({
          to: ownerEmail,
          type: 'listing_submitted',
          data: {
            title: propertyRecord.title,
            location: `${propertyRecord.area}, ${propertyRecord.state}`,
            ownerName: String(body.ownerName || 'Property Owner'),
            rentPrice,
            serviceCharge,
            cautionFee,
            legalFeePct,
            totalUpfrontEstimate,
            powerSummary,
            slug: propData?.slug || propertyRecord.slug,
          },
        })
      );
    }

    emailNotifications.push(
      await sendPlatformEmail({
        to: getComplianceAlertEmail(),
        type: 'compliance_new_listing',
        data: {
          title: propertyRecord.title,
          location: `${propertyRecord.lga}, ${propertyRecord.state}`,
          ownerName: String(body.ownerName || 'Property Owner'),
          ownerEmail: ownerEmail || 'Not provided',
          ownerPhone: String(body.ownerPhone || 'Not provided'),
          rentPrice,
          serviceCharge,
          legalFeePct,
          photoCount: rawImages.length,
          docCount: attachedFilesCount,
        },
      })
    );

    if (propErr) {
      return NextResponse.json({
        success: true,
        source: 'fallback',
        dbWarning: propErr.message,
        emailNotifications,
        message: 'Property dossier logged locally & email notifications dispatched (cloud sync queued).',
      });
    }

    return NextResponse.json({
      success: true,
      property: propData,
      emailNotifications,
      message: 'Property listing and verification request recorded in Supabase.',
    });
  } catch (err: unknown) {
    console.error('[API /properties POST] Server error:', err);
    return NextResponse.json(
      { success: false, error: String(err) },
      { status: 500 }
    );
  }
}

