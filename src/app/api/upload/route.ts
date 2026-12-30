import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  getAuthenticatedUserSession,
  isAdminRequestAuthenticated,
} from '@/lib/auth/tokens';
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

const ALLOWED_BUCKETS = new Set(['property-images', 'verification-documents']);
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/heic',
  'image/heif',
  'application/pdf',
]);
const DISALLOWED_EXTENSIONS = /\.(exe|sh|bat|cmd|js|mjs|html|htm|svg|php|py)$/i;

function hasValidMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 3) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // PDF: %PDF-
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  // ISO BMFF (HEIC / HEIF / AVIF): ....ftyp
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return true;
  }
  return false;
}

export async function POST(request: NextRequest) {
  try {
    if (!isAdminRequestAuthenticated(request) && !getAuthenticatedUserSession(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: please sign in to upload files.' },
        { status: 401 }
      );
    }

    const rl = checkRateLimit(request, {
      bucket: 'upload',
      limit: 40,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.retryAfterSec);
    }
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const bucket = (formData.get('bucket') as string) || 'property-images';
    const folder = (formData.get('folder') as string) || (bucket === 'property-images' ? 'photos' : 'documents');

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    if (!ALLOWED_BUCKETS.has(bucket)) {
      return NextResponse.json({ success: false, error: 'Invalid storage bucket' }, { status: 400 });
    }

    if (DISALLOWED_EXTENSIONS.test(file.name) || (file.type && !ALLOWED_MIME_TYPES.has(file.type.toLowerCase()))) {
      return NextResponse.json(
        { success: false, error: 'Unsupported or unsafe file format. Upload JPG, PNG, WebP, or PDF.' },
        { status: 400 }
      );
    }

    // Size limit: 15MB
    const MAX_SIZE = 15 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: 'File size exceeds 15MB limit' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Sanitize filename
    const timestamp = Date.now();
    const sanitizedName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '-')
      .replace(/-+/g, '-');
    const storagePath = `${folder}/${timestamp}-${sanitizedName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!hasValidMagicBytes(buffer)) {
      return NextResponse.json(
        {
          success: false,
          error: 'File content does not match an allowed image or PDF format.',
        },
        { status: 400 }
      );
    }

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(storagePath, buffer, {
        contentType: file.type || 'application/octet-stream',
        upsert: true,
      });

    if (uploadError) {
      console.error('[API /upload] Supabase storage upload error:', uploadError);
      return NextResponse.json(
        { success: false, error: uploadError.message },
        { status: 500 }
      );
    }

    let publicUrl = '';
    if (bucket === 'property-images') {
      const { data: pubData } = supabase.storage
        .from(bucket)
        .getPublicUrl(storagePath);
      publicUrl = pubData.publicUrl;
    } else {
      // For private verification documents, generate a short-lived signed URL (1 hour)
      const { data: signedData } = await supabase.storage
        .from(bucket)
        .createSignedUrl(storagePath, 60 * 60);
      publicUrl = signedData?.signedUrl || storagePath;
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      storagePath,
      fileName: file.name,
      sizeBytes: file.size,
      mimeType: file.type,
      bucket,
    });
  } catch (err: unknown) {
    console.error('[API /upload] Server error:', err);
    return NextResponse.json(
      { success: false, error: 'Upload failed. Please try again.' },
      { status: 500 }
    );
  }
}

