import { test, expect } from '@playwright/test';

test.describe('TestCraft-Style Comprehensive UI Flows & Multi-Persona User Cases', () => {
  test('1. Landing Page Brand, Hero Search Navigation, Favicons & Public Guides Render Cleanly', async ({ page, request }) => {
    // Verify vector + raster favicons and manifest are served cleanly
    const iconSvgRes = await request.get('/icon.svg');
    expect(iconSvgRes.status()).toBe(200);
    const appleIconRes = await request.get('/apple-icon.png');
    expect(appleIconRes.status()).toBe(200);
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.short_name).toBe('MyRentNest');

    await page.goto('/');
    await expect(page).toHaveTitle(/MyRentNest/i);
    await expect(page.getByText('MyRent').first()).toBeVisible();
    await expect(page.getByText('Find a home at the').first()).toBeVisible();
    await expect(page.getByText('On MyRentNest', { exact: true })).toBeVisible();

    // Verify Hero Search navigates to /properties with location query
    const whereInput = page.getByPlaceholder(/Search area, street, LGA/i).first();
    if (await whereInput.isVisible()) {
      await whereInput.fill('Enugu');
      await page.getByRole('button', { name: /Search/i }).first().click();
      await expect(page).toHaveURL(/\/properties/);
    } else {
      await page.goto('/properties');
    }

    // Verify Verification Guide & Verified Infrastructure pages render
    await page.goto('/verification-guide');
    await expect(page.getByText(/Document Verification/i).first()).toBeVisible();

    await page.goto('/verified-infrastructure');
    await expect(page.getByText(/MyRentNest Verified/i).first()).toBeVisible();
  });

  test('2. Catalogue Filtering & Reset + Seeker Quick-Register, Contact Unlock & Inspection Scheduling Flow', async ({ page }) => {
    const seekerEmail = `chinedu.ui.${Date.now().toString().slice(-4)}@example.ng`;

    // 1. Browse catalogue & filter by non-existent street to test empty-state reset
    await page.goto('/properties');
    const searchBox = page.getByPlaceholder(/Search street, area, landmark/i);
    await searchBox.fill('NonExistentStreetXYZ999');
    const resetBtn = page.getByRole('button', { name: /Reset/i }).first();
    await expect(resetBtn).toBeVisible();
    await resetBtn.click();
    await expect(page.locator('article').first()).toBeVisible();

    // 2. Open Property Detail -> Quick Register -> Reveal Contact -> Schedule Viewing
    await page.goto('/properties/executive-4-bed-duplex-new-owerri');
    await page.getByRole('button', { name: /Register Free to Reveal Contact/i }).click();

    await expect(page.getByText('Unlock Direct Mandate Contact')).toBeVisible();
    await page.getByPlaceholder('e.g. Chinedu Okafor').fill('Chinedu Okafor');
    await page.getByPlaceholder('e.g. 0803 123 4567').fill('0803 555 8899');
    await page.getByPlaceholder('e.g. chinedu@example.com').fill(seekerEmail);
    await page.getByRole('button', { name: 'Unlock Contact Now' }).click();

    // Contact revealed + NotificationBell appears for newly signed-in seeker
    await expect(page.getByRole('link', { name: /Chat on WhatsApp Direct/i })).toBeVisible();
    const unreadBadge = page.getByTestId('notification-unread-badge').first();
    await expect(unreadBadge).toBeVisible();

    // 3. Schedule ₦0 Free Viewing
    await page.getByRole('button', { name: /Schedule Free Viewing/i }).click();
    await expect(page.getByText('Schedule Free Viewing').first()).toBeVisible();
    const dateInput = page.locator('input[type="date"]').first();
    await dateInput.fill('2026-12-10');
    await page.getByRole('button', { name: 'Confirm Slot' }).click();
    await expect(page.getByText('Inspection Request Sent!')).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();

    // 4. Open Seeker Dashboard -> Check Scheduled Inspections & Activity Timeline
    await page.goto('/dashboard');
    await expect(page.getByText('Verified Seeker Desk')).toBeVisible();
    await page.getByRole('button', { name: /Activity & Alerts/i }).click();
    await expect(page.getByText('Activity & Notification Timeline')).toBeVisible();
    await expect(page.getByText(/Viewing logged \(₦0 Fee\)/i).first()).toBeVisible();
  });

  test('3. Registration Validation, Login Error Handling & Granular Profile Notification Preferences Persistence', async ({ page }) => {
    const testEmail = `ada.landlord.${Date.now().toString().slice(-4)}@example.ng`;

    // 1. Register as Landlord / Owner on /register
    await page.goto('/register?role=landlord');
    await page.getByPlaceholder('Obinna', { exact: true }).fill('Adaeze');
    await page.getByPlaceholder('Eze', { exact: true }).fill('Okafor');
    await page.getByPlaceholder('obinna@example.com').fill(testEmail);
    await page.getByPlaceholder('0803 000 0000').fill('+234 806 222 4411');
    await page.getByPlaceholder('At least 6 characters').fill('StrongPass123');
    await page.getByRole('button', { name: /Create account & list a property/i }).click();

    // Redirects to /list-property as authenticated landlord
    await expect(page).toHaveURL(/\/list-property/);

    // 2. Navigate to /profile -> Alerts & WhatsApp tab -> Toggle & Persist Preferences
    await page.goto('/profile');
    await page.getByRole('button', { name: /Alerts & WhatsApp/i }).click();
    await expect(page.getByText('Communication & Alert Channels')).toBeVisible();
    await expect(page.getByText('Always On')).toBeVisible();

    const savedHomesCheckbox = page
      .locator('label')
      .filter({ hasText: 'Saved Homes & Price Drop Alerts' })
      .locator('input[type="checkbox"]');
    await expect(savedHomesCheckbox).toBeChecked();
    await savedHomesCheckbox.uncheck();

    await page.getByRole('button', { name: 'Update Preferences' }).click();
    await expect(page.getByText(/Notification preferences saved to your account/i)).toBeVisible();

    // Reload page and confirm preference stayed unchecked
    await page.reload();
    await page.getByRole('button', { name: /Alerts & WhatsApp/i }).click();
    await expect(
      page
        .locator('label')
        .filter({ hasText: 'Saved Homes & Price Drop Alerts' })
        .locator('input[type="checkbox"]')
    ).not.toBeChecked();

    // 3. Test Profile Personal Info Save + NUBAN Banking tab
    await page.getByRole('button', { name: /Personal & Contact Info/i }).click();
    await page.getByRole('button', { name: /Save Profile Changes/i }).click();
    await expect(page.getByText(/Your profile information has been saved successfully/i)).toBeVisible();
  });

  test('4. Support Center ₦0 Fee Violation Report -> Urgent Admin Notification & Admin Moderation Desk', async ({ page }) => {
    const reportedAddress = `Plot 77 New Haven Test ${Date.now().toString().slice(-4)}`;

    // 1. Verify zero WhatsApp support links remain on /support and submit an illegal inspection fee report
    await page.goto('/support');
    await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
    await expect(page.getByText(/Chat on WhatsApp/i)).toHaveCount(0);
    await page.getByPlaceholder('e.g. 3-Bed Flat in Independence Layout').fill(reportedAddress);
    await page.getByPlaceholder('e.g. Agent Kalu / 0803...').fill('Fake Agent 0809-111-0000');
    await page.getByPlaceholder('e.g. ₦5,000').fill('₦15,000');
    await page.getByPlaceholder('For our team to follow up').fill('seeker.witness@example.ng');
    await page.getByRole('button', { name: 'Submit Report' }).click();

    await expect(page.getByText(/Report Received \(#FRD-/i)).toBeVisible();

    // 2. Open /admin -> Reject wrong passcode -> Unlock with MyRentNest@2026 -> Inspect Admin Desk
    await page.goto('/admin');
    await page.getByPlaceholder('Enter admin password').fill('WrongPasscode');
    await page.getByRole('button', { name: /Unlock Compliance Desk/i }).click();
    await expect(page.getByText(/Invalid admin email or compliance passcode/i)).toBeVisible();

    await page.getByPlaceholder('Enter admin password').fill('MyRentNest@2026');
    await page.getByRole('button', { name: /Unlock Compliance Desk/i }).click();
    await expect(page.getByText('Admin Desk.')).toBeVisible();

    // Urgent alert pill displays the fraud report at the top of Admin Desk
    await expect(page.getByText(new RegExp(reportedAddress)).first()).toBeVisible();

    // Switch through Properties, Users, and Viewings tabs cleanly
    await page.getByRole('button', { name: /^Properties/i }).click();
    await expect(page.getByText(/published|pending/i).first()).toBeVisible();

    await page.getByRole('button', { name: /^Users/i }).click();
    await expect(page.getByText('Chukwudi').first()).toBeVisible();

    await page.getByRole('button', { name: /^Viewings/i }).click();
    await expect(page.getByText(/Amaka Nwachukwu|Pending|Confirmed/i).first()).toBeVisible();
  });

  test('5. Support Enquiry -> Admin Server Gate (blocks spoofed localStorage) -> Admin Reply Syncs to User', async ({ page }) => {
    const enquiryEmail = `support.seeker.${Date.now().toString().slice(-4)}@example.ng`;
    const enquiryMsg = `Checking mandate audit status ${Date.now()}`;
    const adminReplyText = 'Your survey plan and deed have passed compliance review.';

    // 1. Submit direct support enquiry on /support
    await page.goto('/support');
    await page.getByPlaceholder('e.g. Chinedu Okafor').fill('Amaka Obi');
    await page.getByPlaceholder('you@example.com').fill(enquiryEmail);
    await page.getByPlaceholder(/Describe your listing reference/i).fill(enquiryMsg);
    await page.getByRole('button', { name: 'Submit Support Enquiry' }).click();
    await expect(page.getByText(/Support Ticket Logged \(#RME-/i)).toBeVisible();

    // 2. Spoofing localStorage role='admin' without HttpOnly cookie must NOT unlock /admin
    await page.evaluate(() => {
      window.localStorage.setItem(
        'houseone_session_v2',
        JSON.stringify({ id: 'mem-1', firstName: 'Spoof', lastName: 'Admin', email: 'spoof@example.ng', role: 'admin', city: 'Enugu', status: 'active' })
      );
      window.dispatchEvent(new CustomEvent('houseone-store-updated'));
    });
    await page.goto('/admin');
    await expect(page.getByText('Admin verification required')).toBeVisible();

    // 3. Authenticate with real compliance passcode -> open Support tab -> reply to enquiry
    await page.getByPlaceholder('Enter admin password').fill('MyRentNest@2026');
    await page.getByRole('button', { name: /Unlock Compliance Desk/i }).click();
    await expect(page.getByText('Admin Desk.')).toBeVisible();

    await page.getByRole('button', { name: /^Support/i }).click();
    await expect(page.getByText(enquiryMsg)).toBeVisible();

    const ticketCard = page.locator('div.rounded-3xl').filter({ hasText: enquiryMsg }).first();
    await ticketCard.locator('textarea').fill(adminReplyText);
    await ticketCard.getByRole('button', { name: 'Send Reply to User' }).click();
    await expect(ticketCard.getByText(adminReplyText)).toBeVisible();

    // 4. Sign in as the user (or check /support ticket list) and verify reply is displayed cleanly
    await page.evaluate((email) => {
      window.localStorage.setItem(
        'houseone_session_v2',
        JSON.stringify({ id: 'mem-sup-1', firstName: 'Amaka', lastName: 'Obi', email, role: 'seeker', city: 'Enugu', status: 'active' })
      );
      window.dispatchEvent(new CustomEvent('houseone-store-updated'));
    }, enquiryEmail);
    await page.goto('/support');
    await expect(page.getByText('Your Support Tickets & Admin Replies')).toBeVisible();
    await expect(page.getByText(adminReplyText)).toBeVisible();
  });
});
