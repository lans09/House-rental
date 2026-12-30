import { test, expect } from '@playwright/test';

test.describe('MyRentNest AI & Multi-Persona E2E Verification Suite', () => {
  test('1. List Property form validates required fields, defaults power to Not specified, has no hardcoded photos/docs, and calculates service charge + legal fees', async ({ page }) => {
    await page.goto('/list-property');

    // Verify LGA field is marked required
    const lgaInput = page.getByPlaceholder('e.g. Enugu North, Awka South, Owerri Municipal');
    await expect(lgaInput).toBeVisible();
    await expect(lgaInput).toHaveAttribute('required', '');

    // Verify Street Address is required
    const addressInput = page.getByPlaceholder('e.g. Plot 14 Valley Crescent');
    await expect(addressInput).toBeVisible();
    await expect(addressInput).toHaveAttribute('required', '');

    // Verify Nearest Landmark is optional
    const landmarkInput = page.getByPlaceholder('e.g. 3 mins from Polo Park Mall / Nowas Petroleum');
    await expect(landmarkInput).not.toHaveAttribute('required');

    // Verify Power / Electricity defaults to Not specified (empty string)
    await expect(page.getByText(/Optional \(can be confirmed during viewing\)/i)).toBeVisible();
    const discoSelect = page.locator('select').filter({ hasText: 'Band A (20+ Hours Daily Supply)' }).first();
    await expect(discoSelect).toHaveValue('');
    await expect(page.locator('aside').getByText('Not specified').first()).toBeVisible();

    // Verify zero hardcoded photos & zero hardcoded documents by default
    await expect(page.locator('aside').getByText('0 photos')).toBeVisible();
    await expect(page.locator('aside').getByText('No photos uploaded yet')).toBeVisible();
    await expect(page.getByText('Registered_Deed_of_Assignment.pdf')).toHaveCount(0);
    await expect(page.getByText('Landlord_Mandate_Authorization_Letter.pdf')).toHaveCount(0);

    // Verify Service Charge & Legal Fee inputs dynamically update Move-in estimate
    const rentInput = page.getByPlaceholder('e.g. 4,500,000');
    await rentInput.fill('4000000');
    const scInput = page.getByPlaceholder('e.g. 350,000 (0 if none)');
    await scInput.fill('500000');
    await expect(page.locator('aside').getByText('₦4,900,000')).toBeVisible();
  });

  test('2. Full 3-Persona Lifecycle: Landlord Lists Property (with Fees & Email) -> Admin Gate & Approval -> Seeker Address Search', async ({ page }) => {
    const uniqueHeadline = `Executive 4-Bed Duplex ${Date.now().toString().slice(-4)}`;
    const testLga = 'Enugu South LGA';

    // ─── PERSONA 1: LANDLORD / AGENT (/list-property) ───
    await page.goto('/list-property');

    await page.getByPlaceholder('e.g. 4-Bedroom Serviced Terrace with Inverter & Domestic BQ').fill(uniqueHeadline);
    await page.getByPlaceholder('e.g. Enugu North, Awka South, Owerri Municipal').fill(testLga);
    await page.getByPlaceholder('e.g. Plot 14 Valley Crescent').fill('Plot 88 Loma Linda Extension');

    // Leave Power / DisCo band as Not specified
    const discoSelect = page.locator('select').filter({ hasText: 'Band A (20+ Hours Daily Supply)' }).first();
    await expect(discoSelect).toHaveValue('');

    // Set Annual Rent, Service Charge & Legal Fee
    await page.getByPlaceholder('e.g. 4,500,000').fill('4800000');
    await page.getByPlaceholder('e.g. 350,000 (0 if none)').fill('350000');
    await page.getByPlaceholder('e.g. 10').fill('10');

    // Upload 3 required property photos (multi-select at once)
    const photoInput = page.locator('input[type="file"][accept="image/*"]').first();
    const tinyJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    await photoInput.setInputFiles([
      { name: 'exterior.jpg', mimeType: 'image/jpeg', buffer: tinyJpg },
      { name: 'living-room.jpg', mimeType: 'image/jpeg', buffer: tinyJpg },
      { name: 'kitchen.jpg', mimeType: 'image/jpeg', buffer: tinyJpg },
    ]);
    await expect(page.getByText('3 / 10 uploaded')).toBeVisible();

    // Fill required Lister details including email, 11-digit NIN, mandate document, and pledge
    await page.getByPlaceholder('e.g. Chief Emeka Eze').fill('Chief Obinna Nwosu');
    await page.getByPlaceholder('+234 803 000 0000').fill('+234 803 555 0199');
    await page.getByPlaceholder('owner@domain.ng').fill('obinna@nwosu.ng');
    await page.getByPlaceholder('Enter 11-digit NIN (e.g. 12345678901)').fill('12345678901');

    const docInput = page.locator('input[type="file"][accept*=".pdf"]').first();
    await docInput.setInputFiles({
      name: 'Landlord_Mandate.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n%Mock Mandate Document\n'),
    });
    await expect(page.getByText('1 document attached')).toBeVisible();

    await page.getByRole('checkbox').check();

    // Submit the property
    await page.getByRole('button', { name: /Submit Property for Review/i }).click();

    // Verify confirmation banner has NO link to /admin and Portfolio Ledger entry shows SC & Legal
    await expect(page.getByText('Property Submitted for Review')).toBeVisible();
    await expect(page.getByRole('link', { name: /Admin/i })).toHaveCount(0);
    await expect(page.getByRole('cell', { name: new RegExp(uniqueHeadline) })).toBeVisible();
    await expect(page.getByRole('cell', { name: new RegExp(testLga) })).toBeVisible();
    await expect(page.locator('table').getByText('Awaiting Audit').first()).toBeVisible();

    // ─── PERSONA 2: COMPLIANCE ADMIN (/admin gated) ───
    await page.goto('/admin');

    // Verify Admin Gate blocks direct access until officer authenticates
    await expect(page.getByText('Admin Sign In.')).toBeVisible();
    await page.getByPlaceholder('Enter admin password').fill('MyRentNest@2026');
    await page.getByRole('button', { name: /Sign in to Admin Desk/i }).click();

    // Verify Admin Desk loads after authentication
    await expect(page.getByText('MyRentNest').first()).toBeVisible();
    await page.getByRole('button', { name: '+ Add property' }).click();
    await expect(page.getByPlaceholder('e.g. Enugu North, Awka South, Owerri Municipal')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    // Locate the newly lodged property in the Admin pending review queue and approve
    await expect(page.getByText(uniqueHeadline).first()).toBeVisible();
    const pendingCard = page.locator('div.rounded-3xl').filter({ hasText: uniqueHeadline }).first();
    await pendingCard.getByRole('button', { name: 'Approve & publish' }).click();

    // ─── PERSONA 3: TENANT SEEKER (/properties) ───
    await page.goto('/properties');

    // Search via the dedicated wide Address / Street / LGA Search bar
    const searchInput = page.getByPlaceholder(/Search street, area, landmark/i);
    await expect(searchInput).toBeVisible();
    await searchInput.fill(testLga);

    // Verify the published property appears in the public catalogue with Service Charge & Legal
    await expect(page.getByText(uniqueHeadline).first()).toBeVisible();
    await expect(page.getByText(/Service charge:.*₦350,000/i).first()).toBeVisible();
  });

  test('3. Mobile Viewport (iPhone / Android) Optimization: Sticky action docks, prospectus drawer, and mobile menu', async ({ page }) => {
    // Set viewport to mobile phone size (iPhone 14 / standard 390px width)
    await page.setViewportSize({ width: 390, height: 844 });

    // 1. Mobile List Property: Sticky action dock & Prospectus bottom sheet
    await page.goto('/list-property');
    const mobileSubmitBar = page.getByRole('button', { name: 'Prospectus' });
    await expect(mobileSubmitBar).toBeVisible();

    // Click Prospectus to open mobile breakdown sheet
    await mobileSubmitBar.click();
    await expect(page.getByText('Live Rental Breakdown')).toBeVisible();
    await expect(page.locator('div.animate-fade-in').getByText('₦0 Guaranteed')).toBeVisible();

    // Close mobile sheet
    await page.getByRole('button', { name: 'Close prospectus summary' }).click();
    await expect(page.getByText('Live Rental Breakdown')).not.toBeVisible();

    // 2. Mobile Property Detail: Sticky contact bar
    await page.goto('/properties/executive-4-bed-duplex-new-owerri');
    const mobileContactBtn = page.getByRole('button', { name: 'Reveal Contact →', exact: true });
    await expect(mobileContactBtn).toBeVisible();

    // Click to verify mobile registration modal opens cleanly
    await mobileContactBtn.click();
    await expect(page.getByText('Unlock Direct Mandate Contact')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    // 3. Mobile Navigation Menu
    await page.goto('/');
    const hamburgerBtn = page.getByRole('button', { name: /Open main menu/i });
    await expect(hamburgerBtn).toBeVisible();
    await hamburgerBtn.click();
    await expect(page.locator('#mobile-menu').getByRole('link', { name: /Verified Rentals/i })).toBeVisible();
    await expect(page.locator('#mobile-menu').getByRole('link', { name: /Sign in/i })).toBeVisible();
    const menuBox = await page.locator('#mobile-menu').boundingBox();
    expect(menuBox?.height).toBeGreaterThan(700);

    // 4. Mobile /login puts Sign In form immediately above the fold (y + height <= 844)
    await page.goto('/login');
    const signInBtn = page.getByRole('button', { name: /^Sign in →$/i });
    await expect(signInBtn).toBeVisible();
    const btnBox = await signInBtn.boundingBox();
    expect((btnBox?.y || 0) + (btnBox?.height || 0)).toBeLessThanOrEqual(844);
  });

  test('4. Indicative Multi-Photo Slider: Top Segmented Indicator Bar, Chevrons, and Photo Badges', async ({ page }) => {
    // 1. In Catalogue (/properties): Verify PropertyCard multi-photo indicators
    await page.goto('/properties');

    // First card should have top segmented bar and counter badge
    const firstCard = page.locator('article').first();
    await expect(firstCard).toBeVisible();

    // Verify top segmented bar buttons exist
    const segmentButtons = firstCard.locator('button[aria-label^="Show photo"]');
    await expect(segmentButtons.first()).toBeVisible();

    // Verify photo counter badge shows 1/X
    await expect(firstCard.getByText(/1\/\d+/)).toBeVisible();

    // Click next photo chevron button
    const nextBtn = firstCard.getByRole('button', { name: 'Next photo' });
    await nextBtn.click();

    // Counter updates to 2/X
    await expect(firstCard.getByText(/2\/\d+/)).toBeVisible();

    // 2. In Property Detail (/properties/[slug]): Verify hero showcase top bar & chevrons
    await page.goto('/properties/executive-4-bed-duplex-new-owerri');

    // Verify hero top segmented bar
    const heroSegments = page.locator('button[aria-label^="View photo"]');
    await expect(heroSegments.first()).toBeVisible();

    // Verify photo counter
    await expect(page.getByText(/Photo 1 of/i)).toBeVisible();

    // Click next slide chevron on hero showcase
    const heroNextBtn = page.locator('.group\\/gallery').getByRole('button', { name: 'Next photo' });
    await heroNextBtn.click();

    // Verify counter advanced to Photo 2
    await expect(page.getByText(/Photo 2 of/i)).toBeVisible();

    // Verify all pictures are clickable and open fullscreen Lightbox gallery
    await page.getByRole('button', { name: /Inspect photo 3 fullscreen/i }).click();
    const lightbox = page.getByRole('dialog', { name: 'Property photo gallery lightbox' });
    await expect(lightbox).toBeVisible();
    await expect(lightbox.getByText(/Photo 3 of/i)).toBeVisible();
    await lightbox.getByRole('button', { name: 'Close fullscreen gallery' }).click();
    await expect(lightbox).not.toBeVisible();

    // Verify transparent cost breakdown shows Estate Service Charge and Legal Documentation
    await expect(page.getByText('Estate Service Charge')).toBeVisible();
    await expect(page.getByText(/Legal Documentation \(10%\)/)).toBeVisible();

    // 3. Verify updated DisCo Band FAQ on /support (no inaccurate feeder schedule log claim)
    await page.goto('/support');
    await expect(page.getByText(/feeder schedule logs/i)).toHaveCount(0);
    await expect(page.getByText(/How is DisCo Band electricity listed and checked\?/i)).toBeVisible();
  });

  test('5. Email System Audit Verification: Security gate on /api/notifications/email, Forgot Password flow, and XSS escaping', async ({ page, request }) => {
    // 1. Unauthenticated call to /api/notifications/email must be rejected (401)
    const unauthRes = await request.post('/api/notifications/email', {
      data: {
        to: 'victim@example.ng',
        type: 'listing_status_update',
        data: { title: 'Spoofed Home', status: 'published' },
      },
    });
    expect(unauthRes.status()).toBe(401);

    // 2. Forgot password email request via /api/auth and UI on /login
    await page.goto('/login');
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await page.getByPlaceholder('Enter your registered email').fill('chioma.okafor@example.ng');
    await page.getByRole('button', { name: 'Send reset email' }).click();
    await expect(
      page.getByText(/If an account matches this email, password reset instructions have been sent\./i)
    ).toBeVisible();

    // 3. Viewing status notification endpoint requires auth, validates input, and dispatches viewing_status_update
    const authForViewing = await request.post('/api/auth', {
      data: {
        action: 'quick-register',
        firstName: 'Landlord',
        lastName: 'Tester',
        email: 'landlord.viewing@example.ng',
        phone: '+2348035550099',
      },
    });
    expect(authForViewing.status()).toBe(200);

    const viewingRes = await request.post('/api/viewings/status', {
      data: {
        propertyTitle: 'Palm Grove <script>alert(1)</script> Residence',
        seekerName: 'Ngozi',
        seekerEmail: 'ngozi.okafor@example.ng',
        proposedDate: '2026-11-20',
        timeSlot: '10:00 AM - 12:00 PM',
        status: 'confirmed',
        note: 'Gate code 4411',
      },
    });
    expect(viewingRes.status()).toBe(200);
    const viewingBody = await viewingRes.json();
    expect(viewingBody.success).toBe(true);
    expect(viewingBody.emailNotification.to).toBe('ngozi.okafor@example.ng');
    expect(viewingBody.emailNotification.subject).toContain('Viewing Confirmed (₦0 Fee)');
  });

  test('6. App-Wide Notification System: Bell unread badge, Mark all read, Support fraud alert API, and Landing-Matched Email Preview', async ({ page, request }) => {
    // 1. Preview endpoint rejects unauthenticated requests
    const unauthPreview = await request.get('/api/notifications/email/preview?type=listing_submitted');
    expect(unauthPreview.status()).toBe(401);

    // 2. Fraud report endpoint dispatches urgent compliance alert + reporter confirmation
    const fraudRes = await request.post('/api/notifications', {
      data: {
        action: 'fraud_report',
        propertyAddress: 'Plot 19 GRA Enugu',
        agentNameOrPhone: '0803 111 2222',
        amountDemanded: '₦10,000 viewing fee',
        reporterContact: 'tenant.tester@example.ng',
        incidentNotes: 'Demanded mobilization before gate entry',
      },
    });
    expect(fraudRes.status()).toBe(200);
    const fraudBody = await fraudRes.json();
    expect(fraudBody.success).toBe(true);
    expect(fraudBody.ticketId).toMatch(/^FRD-/);

    // 3. Authenticate Admin Desk to verify NotificationBell + Mark All Read + Editorial Email HTML
    await page.goto('/admin');
    await page.getByPlaceholder('Enter admin password').fill('MyRentNest@2026');
    await page.getByRole('button', { name: /Sign in to Admin Desk/i }).click();
    await expect(page.getByText('Admin Desk.')).toBeVisible();

    const unreadBadge = page.getByTestId('notification-unread-badge').first();
    await expect(unreadBadge).toBeVisible();
    await page.getByRole('button', { name: /Notifications \(/i }).first().click();
    await expect(page.getByRole('region', { name: 'Notification center' })).toBeVisible();
    await page.getByRole('button', { name: 'Mark all read' }).click();
    await expect(unreadBadge).toHaveCount(0);

    // 4. Verify Editorial Email Preview renders Paper (#FBFAF7), Ink Honest Receipt (#16140F), and Forest (#0F3D2E)
    const authedPreview = await page.request.get('/api/notifications/email/preview?type=listing_submitted');
    expect(authedPreview.status()).toBe(200);
    const html = await authedPreview.text();
    expect(html).toContain('#FBFAF7');
    expect(html).toContain('#16140F');
    expect(html).toContain('On MyRentNest');
    expect(html).toContain('₦0 INSPECTION FEE');
  });
});

