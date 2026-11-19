import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAppBaseUrl, isDeliverableEmailAddress, isValidEmailAddress, sendPlatformEmail } from '@/lib/email';

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@myrentnest.com').toLowerCase();
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'MyRentNest@2026';

export async function GET(request: NextRequest) {
  const authenticatedAdmin = request.cookies.get('rme_admin_verified')?.value === '1';
  return NextResponse.json({ authenticatedAdmin });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = String(body.action || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (action === 'logout') {
      const response = NextResponse.json({ success: true });
      response.cookies.delete('rme_admin_verified');
      return response;
    }

    if (!isValidEmailAddress(email)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const supabaseAdmin = createAdminClient();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

    if (action === 'forgot-password') {
      if (isDeliverableEmailAddress(email) && email !== ADMIN_EMAIL) {
        let resetUrl = `${getAppBaseUrl()}/login`;
        try {
          const { data: linkData } = await supabaseAdmin.auth.admin.generateLink({
            type: 'recovery',
            email,
            options: {
              redirectTo: `${getAppBaseUrl()}/login`,
            },
          });
          if (linkData?.properties?.action_link) {
            resetUrl = linkData.properties.action_link;
          }
        } catch (err) {
          console.warn('[API /auth forgot-password] Supabase link fallback:', err);
        }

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
          user_metadata: { firstName, lastName, phone, role: 'seeker', city },
        });
        if (createdUser?.user?.id) {
          userId = createdUser.user.id;
          await supabaseAdmin.from('profiles').upsert({
            id: createdUser.user.id,
            full_name: `${firstName} ${lastName}`.trim(),
            email,
            phone,
            role: 'seeker',
            state: city,
            account_status: 'active',
          });
        }
      } catch {
        // Fallback cleanly if user exists or Supabase is offline
      }

      const emailResult = await sendPlatformEmail({
        to: email,
        type: 'welcome',
        data: { name: `${firstName} ${lastName}`.trim(), role: 'seeker' },
      });

      return NextResponse.json({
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
          notificationEmail: true,
          notificationWhatsapp: true,
        },
      });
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
              firstName,
              lastName,
              phone,
              role: appRole,
              listerType,
              businessName,
              city,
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
            full_name: `${firstName} ${lastName}`.trim(),
            email,
            phone,
            role: dbRole,
            state: city,
            account_status: 'active',
          });
        }
      } catch (err) {
        console.warn('[API /auth register] Supabase persistence fallback:', err);
      }

      const emailResult = await sendPlatformEmail({
        to: email,
        type: 'welcome',
        data: { name: `${firstName} ${lastName}`.trim(), role: appRole },
      });

      return NextResponse.json({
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
          phoneVerified: false,
          inspectionFeePledgeSigned: appRole === 'owner',
        },
      });
    }

    if (action === 'admin-login' || (action === 'login' && email === ADMIN_EMAIL)) {
      let adminAuthed = false;
      if (password === ADMIN_PASSCODE) {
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
            .select('role')
            .eq('id', signInData.user.id)
            .maybeSingle();
          if (profile?.role === 'super_admin' || profile?.role === 'moderator' || email === ADMIN_EMAIL) {
            adminAuthed = true;
          }
        }
      }

      if (!adminAuthed) {
        return NextResponse.json(
          { success: false, error: 'Invalid admin email or compliance passcode.' },
          { status: 401 }
        );
      }

      const response = NextResponse.json({
        success: true,
        member: {
          id: 'mem-1',
          firstName: 'Chukwudi',
          lastName: 'Nnamani',
          email: ADMIN_EMAIL,
          phone: '+234 803 100 0001',
          role: 'admin',
          businessName: 'MyRentNest Desk',
          city: 'Enugu',
          status: 'active',
          joinedAt: '2026-09-01',
        },
      });
      response.cookies.set('rme_admin_verified', '1', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 12,
      });
      return response;
    }

    if (action === 'login') {
      if (supabaseUrl && supabaseAnonKey) {
        const client = createClient(supabaseUrl, supabaseAnonKey);
        const { data: signInData, error: signInErr } = await client.auth.signInWithPassword({
          email,
          password,
        });

        if (!signInErr && signInData?.user) {
          const meta = signInData.user.user_metadata || {};
          const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('full_name, phone, role, state, account_status')
            .eq('id', signInData.user.id)
            .maybeSingle();

          const fullName = String(profile?.full_name || '').trim();
          const nameParts = fullName ? fullName.split(' ') : [];
          const resolvedRole =
            profile?.role === 'super_admin' || profile?.role === 'moderator'
              ? 'admin'
              : profile?.role === 'landlord' || profile?.role === 'agent' || meta.role === 'owner'
                ? 'owner'
                : 'seeker';

          return NextResponse.json({
            success: true,
            source: 'supabase',
            member: {
              id: signInData.user.id,
              firstName: meta.firstName || nameParts[0] || 'Member',
              lastName: meta.lastName || nameParts.slice(1).join(' ') || '',
              email,
              phone: meta.phone || profile?.phone || '',
              role: resolvedRole,
              listerType: meta.listerType,
              businessName: meta.businessName,
              city: meta.city || profile?.state || 'Enugu',
              status: profile?.account_status === 'suspended' ? 'suspended' : 'active',
              joinedAt: signInData.user.created_at?.slice(0, 10) || new Date().toISOString().slice(0, 10),
            },
          });
        }
      }

      return NextResponse.json(
        {
          success: false,
          source: 'supabase',
          error: 'No matching account found or incorrect password.',
        },
        { status: 401 }
      );
    }

    if (action === 'logout') {
      const response = NextResponse.json({ success: true });
      response.cookies.delete('rme_admin_verified');
      return response;
    }

    return NextResponse.json({ success: false, error: 'Invalid auth action.' }, { status: 400 });
  } catch (err: unknown) {
    console.error('[API /auth] Error:', err);
    return NextResponse.json(
      { success: false, error: String(err) },
      { status: 500 }
    );
  }
}
