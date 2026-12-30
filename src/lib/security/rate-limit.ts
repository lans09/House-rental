import { NextRequest, NextResponse } from 'next/server';

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();
let lastPruneAt = Date.now();
const PRUNE_INTERVAL_MS = 5 * 60 * 1000;

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local';
}

function pruneOldBuckets(now: number, maxAgeMs: number): void {
  if (now - lastPruneAt < PRUNE_INTERVAL_MS) return;
  lastPruneAt = now;
  for (const [key, entry] of buckets.entries()) {
    const recent = entry.timestamps.filter((t) => now - t < maxAgeMs);
    if (recent.length === 0) {
      buckets.delete(key);
    } else {
      entry.timestamps = recent;
    }
  }
}

export function checkRateLimit(
  request: NextRequest,
  {
    bucket,
    limit,
    windowMs,
  }: {
    bucket: string;
    limit: number;
    windowMs: number;
  }
): { allowed: true; remaining: number } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  pruneOldBuckets(now, Math.max(windowMs, 15 * 60 * 1000));

  const ip = getClientIp(request);
  const key = `${bucket}:${ip}`;
  const existing = buckets.get(key)?.timestamps || [];
  const valid = existing.filter((t) => now - t < windowMs);

  if (valid.length >= limit) {
    const oldest = valid[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, { timestamps: valid });
    return { allowed: false, retryAfterSec };
  }

  valid.push(now);
  buckets.set(key, { timestamps: valid });
  return { allowed: true, remaining: Math.max(0, limit - valid.length) };
}

export function rateLimitExceededResponse(retryAfterSec: number): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: 'Too many requests. Please wait a moment and try again.',
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSec),
      },
    }
  );
}
