import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAppBaseUrl, isDeliverableEmailAddress, isValidEmailAddress, sendPlatformEmail } from '@/lib/email';
import {
  ADMIN_SESSION_COOKIE,
  USER_SESSION_COOKIE,
  createAdminSessionToken,
  createAuthToken,
  createUserSessionToken,
  getAuthenticatedUserSession,
  isAdminRequestAuthenticated,
  isRequestFromHttps,
  safeCompareSecret,
  verifyAuthToken,
} from '@/lib/auth/tokens';
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';
import {
  clearFailedLogins,
  getLoginLockoutStatus,
  recordFailedLogin,
} from '@/lib/security/login-lockout';

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@myrentnest.com').toLowerCase();
const ADMIN_PASSCODE =
  process.env.ADMIN_PASSCODE ||
  (process.env.NODE_ENV === 'production' ? '' : 'MyRentNest@2026');

function attachUserSessionCookie(
  response: NextResponse,
  request: NextRequest,
  user: { email: string; userId?: string; role: 'seeker' | 'owner' | 'admin' }
) {
  response.cookies.set(USER_SESSION_COOKIE, createUserSessionToken(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: isRequestFromHttps(request),
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function GET(request: NextRequest) {
  const authenticatedAdmin = isAdminRequestAuthenticated(request);
  const userSession = getAuthenticatedUserSession(request);
  return NextResponse.json({
    authenticatedAdmin,
    authenticatedUser: Boolean(userSession),
    sessionEmail: userSession?.email || null,
    sessionRole: userSession?.role || null,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = String(body.action || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (action === 'logout') {
      const response = NextResponse.json({ success: true });
      response.cookies.delete(ADMIN_SESSION_COOKIE);
      response.cookies.delete(USER_SESSION_COOKIE);
      return response;
    }

    // Rate-limit sensitive auth endpoints per client IP
    if (
      action === 'login' ||
      action === 'admin-login' ||
      action === 'forgot-password' ||
      action === 'resend-verification' ||
      action === 'register'
    ) {
      const rl = checkRateLimit(request, {
        bucket: `auth:${action}`,
        limit: 30,
        windowMs: 15 * 60 * 1000,
      });
      if (!rl.allowed) {
        return rateLimitExceededResponse(rl.retryAfterSec);
      }
    }

    const supabaseAdmin = createAdminClient();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

    if (action === 'verify-email') {
      const token = String(body.token || '').trim();
      const verified = verifyAuthToken(token, 'verify_email');
      if (!verified.valid) {
        return NextResponse.json(
          { success: false, error: verified.reason },
          { status: 400 }
        );
      }

      const verifiedEmail = verified.payload.email;
      try {
        let targetUserId = verified.payload.userId;
        let existingMeta: Record<string, unknown> = {};
        if (!targetUserId || targetUserId.startsWith('mem-')) {
          const { data: listData } = await supabaseAdmin.auth.admin.listUsers({
            page: 1,
            perPage: 1000,
          });
          const found = listData?.users?.find(
            (u) => u.email?.toLowerCase() === verifiedEmail
          );
          if (found) {
            targetUserId = found.id;
            existingMeta = (found.user_metadata || {}) as Record<string, unknown>;
          }
        }
        if (targetUserId && !targetUserId.startsWith('mem-')) {
          await supabaseAdmin.auth.admin.updateUserById(targetUserId, {
            email_confirm: true,
            user_metadata: {
              ...existingMeta,
              emailVerified: true,
              emailVerifiedAt: new Date().toISOString(),
            },
          });
        }
      } catch (err) {
        console.warn('[API /auth verify-email] Supabase sync fallback:', err);
      }

      return NextResponse.json({
        success: true,
        email: verifiedEmail,
        emailVerified: true,
        message: 'Your email address has been confirmed.',
      });
    }

    if (action === 'reset-password') {
      const token = String(body.token || '').trim();
      const newPassword = String(body.newPassword || body.password || '');

      if (newPassword.length < 6) {
        return NextResponse.json(
          { success: false, error: 'New password must be at least 6 characters.' },
          { status: 400 }
        );
      }

      const verified = verifyAuthToken(token, 'password_reset');
      if (!verified.valid) {
        return NextResponse.json(
          { success: false, error: verified.reason },
          { status: 400 }
        );
      }

      const targetEmail = verified.payload.email;
      if (targetEmail === ADMIN_EMAIL) {
        return NextResponse.json(
          { success: false, error: 'Admin passcodes cannot be reset via public links.' },
          { status: 403 }
        );
      }

      let updatedName = 'Member';
      try {
        const { data: listData } = await supabaseAdmin.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        });
        const found = listData?.users?.find(
          (u) => u.email?.toLowerCase() === targetEmail
        );
        if (found) {
          const meta = (found.user_metadata || {}) as Record<string, unknown>;
          updatedName = String(meta.firstName || 'Member');
          await supabaseAdmin.auth.admin.updateUserById(found.id, {
            password: newPassword,
          });
        }
      } catch (err) {
        console.warn('[API /auth reset-password] Supabase password update fallback:', err);
      }

      if (isDeliverableEmailAddress(targetEmail)) {
        await sendPlatformEmail({
          to: targetEmail,
          type: 'security_alert',
          data: {
            name: updatedName,
            summary: 'Your MyRentNest password was successfully reset.',
          },
        });
      }

      return NextResponse.json({
        success: true,
        email: targetEmail,
        message: 'Your password has been updated. You can now sign in with your new password.',
      });
    }

    if (!isValidEmailAddress(email)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (action === 'resend-verification') {
      const name = String(body.name || '').trim();
      if (isDeliverableEmailAddress(email) && email !== ADMIN_EMAIL) {
        const token = createAuthToken({
          email,
          purpose: 'verify_email',
        });
        const verifyUrl = `${getAppBaseUrl()}/verify-email?token=${encodeURIComponent(token)}`;
        await sendPlatformEmail({
          to: email,
          type: 'verify_email',
          data: { name, verifyUrl },
        });
      }
      return NextResponse.json({
        success: true,
        message: 'Verification link sent. Please check your inbox.',
      });
    }

    if (action === 'forgot-password') {
      if (isDeliverableEmailAddress(email) && email !== ADMIN_EMAIL) {
        const token = createAuthToken({
          email,
          purpose: 'password_reset',
        });
        const resetUrl = `${getAppBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`;

        await sendPlatformEmail({
          to: email,
          type: 'password_reset',
          data: { resetUrl },
        });
      }

      return NextResponse.json({
        success: true,
        message: 'If an account matches this email, password reset instructions have been sent.',
      });
    }

    if (action === 'update-preferences') {
      const isAdmin = isAdminRequestAuthenticated(request);
      const userSession = getAuthenticatedUserSession(request);
      if (!isAdmin && (!userSession || userSession.email !== email)) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized: please sign in to update notification preferences.' },
          { status: 401 }
        );
      }

      const notificationEmail = Boolean(body.notificationEmail ?? true);
      const notificationWhatsapp = Boolean(body.notificationWhatsapp ?? true);
      const notificationViewings = Boolean(body.notificationViewings ?? true);
      const notificationListings = Boolean(body.notificationListings ?? true);
      const notificationSavedAlerts = Boolean(body.notificationSavedAlerts ?? true);
      const notificationLeads = Boolean(body.notificationLeads ?? true);
      try {
        await supabaseAdmin
          .from('profiles')
          .update({
            notification_email: notificationEmail,
            notification_whatsapp: notificationWhatsapp,
            notification_viewings: notificationViewings,
            notification_listings: notificationListings,
            notification_saved_alerts: notificationSavedAlerts,
            notification_leads: notificationLeads,
          })
          .eq('email', email);
      } catch (err) {
        console.warn('[API /auth update-preferences] Supabase sync skipped:', err);
      }
      return NextResponse.json({
        success: true,
        notificationEmail,
        notificationWhatsapp,
        notificationViewings,
        notificationListings,
        notificationSavedAlerts,
        notificationLeads,
      });
    }

    if (action === 'quick-register') {
      const firstName = String(body.firstName || '').trim() || 'Verified';
      const lastName = String(body.lastName || '').trim() || 'Seeker';
      const phone = String(body.phone || '').trim();
      const city = String(body.city || 'Enugu').trim();

      if (!phone) {
        return NextResponse.json(
          { success: false, error: 'Phone number is required.' },
          { status: 400 }
        );
      }

      if (email === ADMIN_EMAIL) {
        return NextResponse.json(
          { success: false, error: 'This reserved compliance email cannot be used here.' },
          { status: 403 }
        );
      }

      let userId = `mem-${Date.now()}`;
      try {
        const tempPassword = crypto.randomUUID();
        const { data: createdUser } = await supabaseAdmin.auth.admin.createUser({
          email,
          password: tempPassword,
          email_confirm: true,
          user_metadata: {
            first_name: firstName,
            last_name: lastName,
            firstName,
            lastName,
            phone,
            role: 'seeker',
            city,
            emailVerified: false,
          },
        });
        if (createdUser?.user?.id) {
          userId = createdUser.user.id;
          await supabaseAdmin.from('profiles').upsert({
            id: createdUser.user.id,
            first_name: firstName,
            last_name: lastName,
            email,
            phone,
            role: 'seeker',
            account_status: 'active',
            is_email_verified: false,
          });
        }
      } catch {
        // Fallback cleanly if user exists or Supabase is offline
      }

      const verifyToken = createAuthToken({
        email,
        purpose: 'verify_email',
        userId,
      });
      const verifyUrl = `${getAppBaseUrl()}/verify-email?token=${encodeURIComponent(verifyToken)}`;

      const emailResult = await sendPlatformEmail({
        to: email,
        type: 'welcome',
        data: { name: `${firstName} ${lastName}`.trim(), role: 'seeker', verifyUrl },
      });

      const response = NextResponse.json({
        success: true,
        emailNotification: emailResult,
        member: {
          id: userId,
          firstName,
          lastName,
          email,
          phone,
          role: 'seeker',
          city,
          status: 'active',
          joinedAt: new Date().toISOString().slice(0, 10),
          emailVerified: false,
          notificationEmail: true,
          notificationWhatsapp: true,
        },
      });
      attachUserSessionCookie(response, request, { email, userId, role: 'seeker' });
      return response;
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          error:
            action === 'register'
              ? 'Password must be at least 6 characters.'
              : 'Please enter your account password (minimum 6 characters).',
        },
        { status: 400 }
      );
    }

    if (action === 'register') {
      const firstName = String(body.firstName || '').trim();
      const lastName = String(body.lastName || '').trim();
      const phone = String(body.phone || '').trim();
      const city = String(body.city || 'Enugu').trim();
      // Public registration may only ever create seeker or owner accounts
      const appRole = body.role === 'owner' ? 'owner' : 'seeker';
      const dbRole = appRole === 'owner' ? (body.listerType === 'agent' ? 'agent' : 'landlord') : 'seeker';
      const listerType = appRole === 'owner' ? body.listerType || 'landlord' : undefined;
      const businessName = body.businessName ? String(body.businessName).trim() : undefined;

      if (!firstName || !lastName || !phone) {
        return NextResponse.json(
          { success: false, error: 'First name, last name, and phone number are required.' },
          { status: 400 }
        );
      }

      if (email === ADMIN_EMAIL) {
        return NextResponse.json(
          { success: false, error: 'This reserved compliance email cannot be registered publicly.' },
          { status: 403 }
        );
      }

      let userId = `mem-${Date.now()}`;
      try {
        const { data: createdUser, error: createErr } =
          await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: {
              first_name: firstName,
              last_name: lastName,
              firstName,
              lastName,
              phone,
              role: dbRole,
              appRole,
              listerType,
              business_name: businessName,
              businessName,
              city,
              emailVerified: false,
            },
          });

        if (createErr) {
          if (createErr.message?.toLowerCase().includes('already')) {
            return NextResponse.json(
              { success: false, error: 'An account with this email already exists. Please sign in.' },
              { status: 409 }
            );
          }
          console.warn('[API /auth register] Supabase auth createUser warning:', createErr.message);
        } else if (createdUser?.user?.id) {
          userId = createdUser.user.id;
          await supabaseAdmin.from('profiles').upsert({
            id: createdUser.user.id,
            first_name: firstName,
            last_name: lastName,
            business_name: businessName || null,
            email,
            phone,
            role: dbRole,
            account_status: 'active',
            is_email_verified: false,
          });
        }
      } catch (err) {
        console.warn('[API /auth register] Supabase persistence fallback:', err);
      }

      const verifyToken = createAuthToken({
        email,
        purpose: 'verify_email',
        userId,
      });
      const verifyUrl = `${getAppBaseUrl()}/verify-email?token=${encodeURIComponent(verifyToken)}`;

      const emailResult = await sendPlatformEmail({
        to: email,
        type: 'welcome',
        data: { name: `${firstName} ${lastName}`.trim(), role: appRole, verifyUrl },
      });

      const response = NextResponse.json({
        success: true,
        emailNotification: emailResult,
        member: {
          id: userId,
          firstName,
          lastName,
          email,
          phone,
          role: appRole,
          listerType,
          businessName,
          city,
          status: 'active',
          joinedAt: new Date().toISOString().slice(0, 10),
          emailVerified: false,
          phoneVerified: false,
          inspectionFeePledgeSigned: appRole === 'owner',
        },
      });
      attachUserSessionCookie(response, request, { email, userId, role: appRole });
      return response;
    }

    if (action === 'admin-login' || (action === 'login' && email === ADMIN_EMAIL)) {
      const lockState = getLoginLockoutStatus(email);
      if (lockState.locked) {
        const waitMins = Math.max(1, Math.ceil(lockState.retryAfterSec / 60));
        return NextResponse.json(
          {
            success: false,
            locked: true,
            retryAfterSec: lockState.retryAfterSec,
            error: `Account temporarily locked after 5 failed sign-in attempts. Please try again in ${waitMins} minute${waitMins === 1 ? '' : 's'}.`,
          },
          { status: 423, headers: { 'Retry-After': String(lockState.retryAfterSec) } }
        );
      }

      if (!ADMIN_PASSCODE && process.env.NODE_ENV === 'production') {
        console.error(
          '[API /auth admin-login] ADMIN_PASSCODE environment variable is not configured in production.'
        );
      }

      let adminAuthed = false;
      let adminMember = {
        id: 'mem-1',
        firstName: 'Admin',
        lastName: 'Desk',
        email,
        phone: '+234 803 100 0001',
        role: 'admin' as const,
        businessName: 'MyRentNest Desk',
        city: 'Enugu',
        status: 'active' as const,
        joinedAt: '2026-09-01',
      };

      if (email === ADMIN_EMAIL && ADMIN_PASSCODE && safeCompareSecret(password, ADMIN_PASSCODE)) {
        adminAuthed = true;
      } else if (supabaseUrl && supabaseAnonKey) {
        const client = createClient(supabaseUrl, supabaseAnonKey);
        const { data: signInData, error: signInErr } = await client.auth.signInWithPassword({
          email,
          password,
        });
        if (!signInErr && signInData?.user) {
          const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('first_name, last_name, business_name, phone, role')
            .eq('id', signInData.user.id)
            .maybeSingle();
          if (profile?.role === 'super_admin' || profile?.role === 'moderator' || email === ADMIN_EMAIL) {
            adminAuthed = true;
            const meta = signInData.user.user_metadata || {};
            adminMember = {
              id: signInData.user.id,
              firstName: profile?.first_name || meta.firstName || 'Admin',
              lastName: profile?.last_name || meta.lastName || 'Desk',
              email,
              phone: profile?.phone || meta.phone || '+234 803 100 0001',
              role: 'admin' as const,
              businessName: profile?.business_name || 'MyRentNest Super Admin',
              city: meta.city || 'Enugu',
              status: 'active' as const,
              joinedAt: signInData.user.created_at?.slice(0, 10) || '2026-09-01',
            };
          }
        }
      }

      if (!adminAuthed) {
        const failResult = recordFailedLogin(email);
        if (failResult.locked) {
          return NextResponse.json(
            {
              success: false,
              locked: true,
              retryAfterSec: failResult.retryAfterSec,
              error: 'Account locked after 5 consecutive failed sign-in attempts. Please try again in 15 minutes.',
            },
            { status: 423, headers: { 'Retry-After': String(failResult.retryAfterSec) } }
          );
        }
        return NextResponse.json(
          {
            success: false,
            remainingAttempts: failResult.remainingAttempts,
            error: 'Invalid admin email or compliance passcode.',
          },
          { status: 401 }
        );
      }

      clearFailedLogins(email);

      const response = NextResponse.json({
        success: true,
        member: adminMember,
      });
      const isHttps = isRequestFromHttps(request);
      response.cookies.set(ADMIN_SESSION_COOKIE, createAdminSessionToken(email), {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttps,
        path: '/',
        maxAge: 60 * 60 * 12,
      });
      attachUserSessionCookie(response, request, {
        email,
        userId: adminMember.id,
        role: 'admin',
      });
      return response;
    }

    if (action === 'login') {
      const lockState = getLoginLockoutStatus(email);
      if (lockState.locked) {
        const waitMins = Math.max(1, Math.ceil(lockState.retryAfterSec / 60));
        return NextResponse.json(
          {
            success: false,
            locked: true,
            retryAfterSec: lockState.retryAfterSec,
            error: `Account temporarily locked after 5 failed sign-in attempts. Please try again in ${waitMins} minute${waitMins === 1 ? '' : 's'} or reset your password.`,
          },
          { status: 423, headers: { 'Retry-After': String(lockState.retryAfterSec) } }
        );
      }

      if (supabaseUrl && supabaseAnonKey) {
        const client = createClient(supabaseUrl, supabaseAnonKey);
        const { data: signInData, error: signInErr } = await client.auth.signInWithPassword({
          email,
          password,
        });

        if (!signInErr && signInData?.user) {
          clearFailedLogins(email);
          const meta = signInData.user.user_metadata || {};
          const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('first_name, last_name, business_name, phone, role, account_status, is_email_verified')
            .eq('id', signInData.user.id)
            .maybeSingle();

          const resolvedRole =
            profile?.role === 'super_admin' || profile?.role === 'moderator'
              ? 'admin'
              : profile?.role === 'landlord' || profile?.role === 'agent' || meta.appRole === 'owner' || meta.role === 'owner'
                ? 'owner'
                : 'seeker';

          const response = NextResponse.json({
            success: true,
            source: 'supabase',
            member: {
              id: signInData.user.id,
              firstName: profile?.first_name || meta.firstName || meta.first_name || 'Member',
              lastName: profile?.last_name || meta.lastName || meta.last_name || '',
              email,
              phone: meta.phone || profile?.phone || '',
              role: resolvedRole,
              listerType: meta.listerType,
              businessName: profile?.business_name || meta.businessName || meta.business_name,
              city: meta.city || 'Enugu',
              status: profile?.account_status === 'suspended' ? 'suspended' : 'active',
              joinedAt: signInData.user.created_at?.slice(0, 10) || new Date().toISOString().slice(0, 10),
              emailVerified: profile?.is_email_verified ?? meta.emailVerified !== false,
            },
          });
          attachUserSessionCookie(response, request, {
            email,
            userId: signInData.user.id,
            role: resolvedRole,
          });
          if (resolvedRole === 'admin') {
            response.cookies.set(ADMIN_SESSION_COOKIE, createAdminSessionToken(email), {
              httpOnly: true,
              sameSite: 'lax',
              secure: isRequestFromHttps(request),
              path: '/',
              maxAge: 60 * 60 * 12,
            });
          }
          return response;
        }
      }

      const failResult = recordFailedLogin(email);
      if (failResult.justLocked && isDeliverableEmailAddress(email)) {
        await sendPlatformEmail({
          to: email,
          type: 'security_alert',
          data: {
            summary:
              'Your MyRentNest account was temporarily locked for 15 minutes after 5 consecutive failed sign-in attempts.',
          },
        }).catch(() => {});
      }

      if (failResult.locked) {
        return NextResponse.json(
          {
            success: false,
            locked: true,
            retryAfterSec: failResult.retryAfterSec,
            error:
              'Account locked for 15 minutes after 5 consecutive failed sign-in attempts. Please wait or reset your password.',
          },
          { status: 423, headers: { 'Retry-After': String(failResult.retryAfterSec) } }
        );
      }

      return NextResponse.json(
        {
          success: false,
          source: 'supabase',
          remainingAttempts: failResult.remainingAttempts,
          error: `Incorrect email or password. ${failResult.remainingAttempts} attempt${failResult.remainingAttempts === 1 ? '' : 's'} remaining before temporary lockout.`,
        },
        { status: 401 }
      );
    }

    if (action === 'logout') {
      const response = NextResponse.json({ success: true });
      response.cookies.delete(ADMIN_SESSION_COOKIE);
      response.cookies.delete(USER_SESSION_COOKIE);
      return response;
    }

    // Rate-limit sensitive auth endpoints per client IP
    if (
      action === 'login' ||
      action === 'admin-login' ||
      action === 'forgot-password' ||
      action === 'resend-verification' ||
      action === 'register'
    ) {
      const rl = checkRateLimit(request, {
        bucket: `auth:${action}`,
        limit: 30,
        windowMs: 15 * 60 * 1000,
      });
      if (!rl.allowed) {
        return rateLimitExceededResponse(rl.retryAfterSec);
      }
    }

    return NextResponse.json({ success: false, error: 'Invalid auth action.' }, { status: 400 });
  } catch (err: unknown) {
    console.error('[API /auth] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Authentication service error. Please try again.' },
      { status: 500 }
    );
  }
}
