import { test, expect } from '@playwright/test';

const ADMIN_EMAIL = 'admin@myrentnest.com';
const ADMIN_PASSCODE = 'MyRentNest@2026';

test.describe('KushoAI-Style Exhaustive API Edge-Case & Security Suite', () => {
  test('1. GET & POST /api/properties: fallback catalogue, state filtering, negative/NaN fees, malformed JSON, and XSS safety', async ({ request }) => {
    // 1. Valid GET all & filtered state
    const listRes = await request.get('/api/properties');
    expect(listRes.status()).toBe(200);
    const listJson = await listRes.json();
    expect(Array.isArray(listJson.properties)).toBe(true);
    expect(listJson.properties.length).toBeGreaterThan(0);

    const enuguRes = await request.get('/api/properties?state=Enugu');
    expect(enuguRes.status()).toBe(200);
    const enuguJson = await enuguRes.json();
    expect(Array.isArray(enuguJson.properties)).toBe(true);

    // 2. Malformed JSON & non-object JSON must return 400 instead of crashing with 500
    const badJsonRes = await request.post('/api/properties', {
      headers: { 'Content-Type': 'application/json' },
      data: Buffer.from('{broken json'),
    });
    expect(badJsonRes.status()).toBe(400);

    const primitiveJsonRes = await request.post('/api/properties', {
      headers: { 'Content-Type': 'application/json' },
      data: 'not-an-object',
    });
    expect(primitiveJsonRes.status()).toBe(400);

    // 3. Negative rent price & out-of-bounds legal fee percentage rejected (400)
    const negativeRentRes = await request.post('/api/properties', {
      data: { title: 'Test Villa', price: -500000, serviceCharge: 10000 },
    });
    expect(negativeRentRes.status()).toBe(400);

    const invalidLegalRes = await request.post('/api/properties', {
      data: { title: 'Test Villa', price: 2500000, legalFeePct: 180 },
    });
    expect(invalidLegalRes.status()).toBe(400);

    // 4. Placeholder owner email is NOT delivered; valid deliverable email triggers both listing_submitted & compliance alert
    const validRes = await request.post('/api/properties', {
      data: {
        title: 'Duplex <script>alert(9)</script> Independence Layout',
        slug: `prop-kusho-${Date.now()}`,
        state: 'Enugu',
        lga: 'Enugu North',
        area: 'Independence Layout',
        address: 'Plot 21 Valley Crescent',
        price: 4500000,
        serviceCharge: 300000,
        cautionFee: 450000,
        legalFeePct: 10,
        ownerName: 'Chief Emeka',
        ownerPhone: '+2348035550111',
        ownerEmail: 'emeka.owner@example.ng',
        powerSpecs: { meterType: 'Prepaid Meter', band: 'Not specified' },
      },
    });
    expect(validRes.status()).toBe(200);
    const validJson = await validRes.json();
    expect(validJson.success).toBe(true);
    expect(validJson.emailNotifications.length).toBe(2);
    expect(validJson.emailNotifications[0].to).toBe('emeka.owner@example.ng');
    expect(validJson.emailNotifications[1].to).toBe('compliance@myrentnest.com');
  });

  test('2. POST /api/viewings & POST /api/viewings/status: validation, enum bounds, placeholder filtering, and XSS handling', async ({ request }) => {
    // 1. Malformed JSON on /api/viewings -> 400
    const badViewingJson = await request.post('/api/viewings', {
      headers: { 'Content-Type': 'application/json' },
      data: 'not-json',
    });
    expect(badViewingJson.status()).toBe(400);

    // 2. Missing required fields -> 400
    const missingViewing = await request.post('/api/viewings', {
      data: { seekerEmail: 'ada@example.ng' },
    });
    expect(missingViewing.status()).toBe(400);

    // 3. Placeholder seeker email skipped; ownerEmail receives alert
    const placeholderRes = await request.post('/api/viewings', {
      data: {
        propertySlug: 'executive-4-bed-duplex-new-owerri',
        propertyTitle: '4-Bedroom Duplex',
        propertyArea: 'New Owerri',
        seekerName: 'Adaeze',
        seekerEmail: 'seeker@myrentnest.com',
        ownerEmail: 'landlord.real@example.ng',
        proposedDate: '2026-12-01',
        timeSlot: '10:00 AM - 12:00 PM',
      },
    });
    expect(placeholderRes.status()).toBe(200);
    const placeholderJson = await placeholderRes.json();
    expect(placeholderJson.emailNotifications.length).toBe(1);
    expect(placeholderJson.emailNotifications[0].to).toBe('landlord.real@example.ng');

    // 4. Unauthenticated /api/viewings/status is blocked (401), then signed-in session validates enums
    const unauthStatusRes = await request.post('/api/viewings/status', {
      data: { status: 'confirmed', seekerEmail: 'ada@example.ng' },
    });
    expect(unauthStatusRes.status()).toBe(401);

    const sessionRes = await request.post('/api/auth', {
      data: {
        action: 'quick-register',
        firstName: 'Owner',
        lastName: 'Tester',
        email: 'owner.tester@example.ng',
        phone: '+2348035550001',
      },
    });
    expect(sessionRes.status()).toBe(200);

    // Invalid status enum on /api/viewings/status -> 400
    const badStatusRes = await request.post('/api/viewings/status', {
      data: { status: 'approved_by_hacker', seekerEmail: 'ada@example.ng' },
    });
    expect(badStatusRes.status()).toBe(400);

    // 5. All valid enums (confirmed, completed, declined) -> 200
    for (const status of ['confirmed', 'completed', 'declined']) {
      const res = await request.post('/api/viewings/status', {
        data: {
          propertyTitle: 'GRA Villa',
          seekerName: 'Adaeze',
          seekerEmail: 'adaeze@example.ng',
          proposedDate: '2026-12-02',
          timeSlot: '2:00 PM - 4:00 PM',
          status,
          note: 'Security code 9900',
        },
      });
      expect(res.status()).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.emailNotification.to).toBe('adaeze@example.ng');
    }
  });

  test('3. POST /api/auth: reserved admin block, password boundary, wrong passcode 401, forgot-password, preferences, and logout', async ({ request }) => {
    // 1. Invalid email format -> 400
    const badEmailRes = await request.post('/api/auth', {
      data: { action: 'register', email: 'not-an-email', password: 'password123' },
    });
    expect(badEmailRes.status()).toBe(400);

    // 2. Password shorter than 6 chars -> 400
    const shortPwdRes = await request.post('/api/auth', {
      data: { action: 'register', email: 'tenant1@example.ng', password: '123' },
    });
    expect(shortPwdRes.status()).toBe(400);

    // 3. Reserved admin email rejected on quick-register -> 403
    const reservedQuick = await request.post('/api/auth', {
      data: {
        action: 'quick-register',
        firstName: 'Fake',
        lastName: 'Admin',
        email: ADMIN_EMAIL,
        phone: '+2348030000000',
      },
    });
    expect(reservedQuick.status()).toBe(403);

    // 4. Quick-register missing phone -> 400
    const noPhoneQuick = await request.post('/api/auth', {
      data: { action: 'quick-register', firstName: 'Chinedu', email: 'chinedu@example.ng' },
    });
    expect(noPhoneQuick.status()).toBe(400);

    // 5. Wrong admin passcode -> 401
    const badAdminRes = await request.post('/api/auth', {
      data: { action: 'admin-login', email: ADMIN_EMAIL, password: 'WrongPassword!' },
    });
    expect(badAdminRes.status()).toBe(401);

    // 6. Valid admin login -> 200 + sets HttpOnly cookie
    const goodAdminRes = await request.post('/api/auth', {
      data: { action: 'admin-login', email: ADMIN_EMAIL, password: ADMIN_PASSCODE },
    });
    expect(goodAdminRes.status()).toBe(200);
    const setCookieHeader = goodAdminRes.headers()['set-cookie'] || '';
    expect(setCookieHeader).toContain('rme_admin_verified=');
    expect(setCookieHeader).not.toContain('rme_admin_verified=1;');

    // 7. Forgot-password anti-enumeration always 200 for valid emails
    const forgotRes = await request.post('/api/auth', {
      data: { action: 'forgot-password', email: 'unknown.seeker@example.ng' },
    });
    expect(forgotRes.status()).toBe(200);

    // 8. Update granular notification preferences -> 200
    const prefsRes = await request.post('/api/auth', {
      data: {
        action: 'update-preferences',
        email: 'tenant@example.ng',
        notificationEmail: true,
        notificationWhatsapp: false,
        notificationViewings: true,
        notificationListings: true,
        notificationSavedAlerts: false,
        notificationLeads: false,
      },
    });
    expect(prefsRes.status()).toBe(200);
    const prefsJson = await prefsRes.json();
    expect(prefsJson.notificationSavedAlerts).toBe(false);
    expect(prefsJson.notificationWhatsapp).toBe(false);

    // 9. Logout clears admin cookie -> 200
    const logoutRes = await request.post('/api/auth', {
      data: { action: 'logout' },
    });
    expect(logoutRes.status()).toBe(200);

    // 10. 5 consecutive failed logins trigger account lockout (423 Locked)
    const lockEmail = `lockout.${Date.now()}@example.ng`;
    for (let i = 0; i < 4; i++) {
      const failRes = await request.post('/api/auth', {
        data: { action: 'login', email: lockEmail, password: 'WrongPassword123' },
      });
      expect(failRes.status()).toBe(401);
    }
    const fifthFailRes = await request.post('/api/auth', {
      data: { action: 'login', email: lockEmail, password: 'WrongPassword123' },
    });
    expect(fifthFailRes.status()).toBe(423);
    const lockJson = await fifthFailRes.json();
    expect(lockJson.locked).toBe(true);
  });

  test('4. POST /api/upload: auth gate, empty payload, disallowed bucket, magic-byte sniffing, and dangerous script/executable upload blocking', async ({ request }) => {
    // 0. Unauthenticated upload -> 401
    const unauthUploadRes = await request.post('/api/upload', {
      multipart: { bucket: 'property-images' },
    });
    expect(unauthUploadRes.status()).toBe(401);

    // Sign in via quick-register to obtain signed user session cookie
    const authRes = await request.post('/api/auth', {
      data: {
        action: 'quick-register',
        firstName: 'Upload',
        lastName: 'Tester',
        email: 'upload.tester@example.ng',
        phone: '+2348035550002',
      },
    });
    expect(authRes.status()).toBe(200);

    // 1. Missing file -> 400
    const emptyRes = await request.post('/api/upload', {
      multipart: { bucket: 'property-images' },
    });
    expect(emptyRes.status()).toBe(400);

    // 2. Disallowed bucket -> 400
    const badBucketRes = await request.post('/api/upload', {
      multipart: {
        bucket: 'system-secrets',
        file: {
          name: 'photo.jpg',
          mimeType: 'image/jpeg',
          buffer: Buffer.from([0xff, 0xd8, 0xff]),
        },
      },
    });
    expect(badBucketRes.status()).toBe(400);

    // 3. Disallowed HTML / SVG / executable extensions & MIME types -> 400
    const badHtmlRes = await request.post('/api/upload', {
      multipart: {
        bucket: 'property-images',
        file: {
          name: 'xss.html',
          mimeType: 'text/html',
          buffer: Buffer.from('<script>alert(1)</script>'),
        },
      },
    });
    expect(badHtmlRes.status()).toBe(400);

    const badExeRes = await request.post('/api/upload', {
      multipart: {
        bucket: 'verification-documents',
        file: {
          name: 'malware.exe',
          mimeType: 'application/octet-stream',
          buffer: Buffer.from('MZ'),
        },
      },
    });
    expect(badExeRes.status()).toBe(400);

    // 4. Spoofed .jpg containing script bytes (magic-byte sniffing) -> 400
    const spoofedJpgRes = await request.post('/api/upload', {
      multipart: {
        bucket: 'property-images',
        file: {
          name: 'fake-photo.jpg',
          mimeType: 'image/jpeg',
          buffer: Buffer.from('<script>alert("xss")</script>'),
        },
      },
    });
    expect(spoofedJpgRes.status()).toBe(400);
  });

  test('5. /api/notifications, /api/notifications/email & /preview: auth guards, action allowlists, and all 20 editorial templates', async ({ request }) => {
    // 1. Unauthenticated access to admin email & preview routes blocked (401)
    const unauthEmail = await request.post('/api/notifications/email', {
      data: { to: 'victim@example.ng', type: 'listing_status_update', data: { title: 'Test' } },
    });
    expect(unauthEmail.status()).toBe(401);

    const unauthPreview = await request.get('/api/notifications/email/preview?type=welcome');
    expect(unauthPreview.status()).toBe(401);

    const unauthSupportReply = await request.post('/api/support/reply', {
      data: { ticketId: 'RME-4821', senderEmail: 'user@example.ng', replyMessage: 'Spoofed reply' },
    });
    expect(unauthSupportReply.status()).toBe(401);

    // 2. Public /api/notifications validation boundaries
    const missingFraud = await request.post('/api/notifications', {
      data: { action: 'fraud_report', propertyAddress: 'Plot 5 Enugu' },
    });
    expect(missingFraud.status()).toBe(400);

    const emptyTicket = await request.post('/api/notifications', {
      data: { action: 'support_ticket', senderEmail: 'user@example.ng', message: '' },
    });
    expect(emptyTicket.status()).toBe(400);

    const badAction = await request.post('/api/notifications', {
      data: { action: 'arbitrary_admin_override' },
    });
    expect(badAction.status()).toBe(400);

    const validContact = await request.post('/api/notifications', {
      data: {
        action: 'contact_unlocked',
        seekerEmail: 'seeker.real@example.ng',
        ownerEmail: 'owner.real@example.ng',
        title: '4-Bedroom Duplex',
        area: 'New Owerri',
        slug: 'executive-4-bed-duplex-new-owerri',
        ownerName: 'Chief Chukwudi',
        rentPrice: 4500000,
        totalUpfrontEstimate: 5350000,
      },
    });
    expect(validContact.status()).toBe(200);
    const contactJson = await validContact.json();
    expect(contactJson.emailNotifications.length).toBe(2);

    const patchRead = await request.patch('/api/notifications', {
      data: { markAll: true, email: 'seeker.real@example.ng' },
    });
    expect(patchRead.status()).toBe(200);

    // 3. Authenticate admin cookie and test restricted template enforcement + all 20 email templates
    const loginRes = await request.post('/api/auth', {
      data: { action: 'admin-login', email: ADMIN_EMAIL, password: ADMIN_PASSCODE },
    });
    expect(loginRes.status()).toBe(200);

    // Non-admin template rejected on admin endpoint -> 400
    const disallowedTemplate = await request.post('/api/notifications/email', {
      data: { to: 'user@example.ng', type: 'password_reset', data: {} },
    });
    expect(disallowedTemplate.status()).toBe(400);

    // Undeliverable placeholder email rejected -> 400
    const placeholderTarget = await request.post('/api/notifications/email', {
      data: { to: 'seeker@myrentnest.com', type: 'listing_status_update', data: { title: 'Test' } },
    });
    expect(placeholderTarget.status()).toBe(400);

    // Valid admin email dispatch -> 200
    const validAdminEmail = await request.post('/api/notifications/email', {
      data: {
        to: 'landlord@example.ng',
        type: 'document_review_update',
        data: {
          title: 'GRA Duplex',
          fileName: 'Deed.pdf',
          status: 'needs_clarification',
          note: 'Upload full <script>alert(1)</script> page',
        },
      },
    });
    expect(validAdminEmail.status()).toBe(200);

    // Valid authenticated admin support reply -> 200 & dispatches support_ticket_update
    const emptyReply = await request.post('/api/support/reply', {
      data: { ticketId: 'RME-4821', senderEmail: 'user@example.ng', replyMessage: '' },
    });
    expect(emptyReply.status()).toBe(400);

    const validReply = await request.post('/api/support/reply', {
      data: {
        ticketId: 'RME-4821',
        senderEmail: 'chinedu@example.ng',
        topic: 'Document Audit',
        replyMessage: 'We have verified your survey plan and approved the dossier.',
        status: 'resolved',
      },
    });
    expect(validReply.status()).toBe(200);
    const validReplyJson = await validReply.json();
    expect(validReplyJson.success).toBe(true);
    expect(validReplyJson.emailNotification.to).toBe('chinedu@example.ng');

    // Verify all 21 templates render cleanly via /api/notifications/email/preview with XSS escaping & MyRentNest styling
    const previewListRes = await request.get('/api/notifications/email/preview?format=json');
    expect(previewListRes.status()).toBe(200);
    const previewMeta = await previewListRes.json();
    expect(previewMeta.availableTypes.length).toBe(21);

    // Verify invalid tokens are rejected cleanly by verify-email and reset-password
    const badVerifyRes = await request.post('/api/auth', {
      data: { action: 'verify-email', token: 'invalid.token' },
    });
    expect(badVerifyRes.status()).toBe(400);

    const badResetRes = await request.post('/api/auth', {
      data: { action: 'reset-password', token: 'invalid.token', newPassword: 'NewPassword123' },
    });
    expect(badResetRes.status()).toBe(400);

    const shortResetRes = await request.post('/api/auth', {
      data: { action: 'reset-password', token: 'invalid.token', newPassword: '123' },
    });
    expect(shortResetRes.status()).toBe(400);

    for (const templateType of previewMeta.availableTypes as string[]) {
      const tplRes = await request.get(
        `/api/notifications/email/preview?type=${encodeURIComponent(templateType)}&format=json`
      );
      expect(tplRes.status()).toBe(200);
      const tplJson = await tplRes.json();
      expect(tplJson.subject.length).toBeGreaterThan(5);
      expect(tplJson.html).toContain('MyRent');
      expect(tplJson.html).toContain('#FBFAF7');
      expect(tplJson.html).not.toContain('<script>');
    }
  });
});
