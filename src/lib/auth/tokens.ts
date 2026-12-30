import crypto from 'crypto';
import type { NextRequest } from 'next/server';

export type AuthTokenPurpose =
  | 'verify_email'
  | 'password_reset'
  | 'admin_session'
  | 'user_session';

export const ADMIN_SESSION_COOKIE = 'rme_admin_verified';
export const USER_SESSION_COOKIE = 'mrn_user_session';

export interface AuthTokenPayload {
  email: string;
  purpose: AuthTokenPurpose;
  userId?: string;
  role?: 'seeker' | 'owner' | 'admin';
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.AUTH_TOKEN_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.ADMIN_PASSCODE ||
    'myrentnest-local-auth-token-secret'
  );
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function createAuthToken({
  email,
  purpose,
  userId,
  role,
  ttlMs,
}: {
  email: string;
  purpose: AuthTokenPurpose;
  userId?: string;
  role?: 'seeker' | 'owner' | 'admin';
  ttlMs?: number;
}): string {
  const defaultTtl =
    purpose === 'password_reset'
      ? 60 * 60 * 1000 // 1 hour
      : purpose === 'admin_session'
      ? 12 * 60 * 60 * 1000 // 12 hours
      : purpose === 'user_session'
      ? 7 * 24 * 60 * 60 * 1000 // 7 days
      : 24 * 60 * 60 * 1000; // 24 hours

  const payload: AuthTokenPayload = {
    email: email.trim().toLowerCase(),
    purpose,
    userId,
    role,
    exp: Date.now() + (ttlMs ?? defaultTtl),
  };

  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = toBase64Url(
    crypto
      .createHmac('sha256', getSigningSecret())
      .update(encodedPayload)
      .digest()
  );

  return `${encodedPayload}.${signature}`;
}

export function verifyAuthToken(
  token: string,
  expectedPurpose: AuthTokenPurpose
): { valid: true; payload: AuthTokenPayload } | { valid: false; reason: string } {
  const raw = String(token || '').trim();
  const parts = raw.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: 'Invalid link format.' };
  }

  const [encodedPayload, providedSig] = parts;
  const expectedSig = toBase64Url(
    crypto
      .createHmac('sha256', getSigningSecret())
      .update(encodedPayload)
      .digest()
  );

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'This link is invalid or has been modified.' };
  }

  try {
    const parsed = JSON.parse(fromBase64Url(encodedPayload)) as AuthTokenPayload;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, reason: 'Invalid token payload.' };
    }
    if (parsed.purpose !== expectedPurpose) {
      return { valid: false, reason: 'This link cannot be used for this action.' };
    }
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return { valid: false, reason: 'This link has expired. Please request a new one.' };
    }
    if (!parsed.email || typeof parsed.email !== 'string') {
      return { valid: false, reason: 'Missing account email in token.' };
    }
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, reason: 'Unable to read verification link.' };
  }
}

export function createAdminSessionToken(email: string): string {
  return createAuthToken({
    email,
    purpose: 'admin_session',
    ttlMs: 12 * 60 * 60 * 1000,
  });
}

export function isAdminRequestAuthenticated(request: NextRequest): boolean {
  const cookieVal = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!cookieVal) return false;
  const verified = verifyAuthToken(cookieVal, 'admin_session');
  return verified.valid;
}

export function createUserSessionToken({
  email,
  userId,
  role,
}: {
  email: string;
  userId?: string;
  role: 'seeker' | 'owner' | 'admin';
}): string {
  return createAuthToken({
    email,
    userId,
    role,
    purpose: 'user_session',
    ttlMs: 7 * 24 * 60 * 60 * 1000,
  });
}

export function getAuthenticatedUserSession(
  request: NextRequest
): { email: string; userId?: string; role: 'seeker' | 'owner' | 'admin' } | null {
  const cookieVal = request.cookies.get(USER_SESSION_COOKIE)?.value;
  if (!cookieVal) return null;
  const verified = verifyAuthToken(cookieVal, 'user_session');
  if (!verified.valid) return null;
  return {
    email: verified.payload.email,
    userId: verified.payload.userId,
    role: verified.payload.role || 'seeker',
  };
}

export function isRequestFromHttps(request: NextRequest): boolean {
  return (
    request.nextUrl.protocol === 'https:' ||
    request.headers.get('x-forwarded-proto') === 'https'
  );
}

export function safeCompareSecret(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
