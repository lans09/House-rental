export type EmailTemplateType =
  | 'welcome'
  | 'password_reset'
  | 'security_alert'
  | 'listing_submitted'
  | 'compliance_new_listing'
  | 'compliance_doc_resubmitted'
  | 'compliance_fraud_alert'
  | 'compliance_support_ticket'
  | 'listing_status_update'
  | 'document_review_update'
  | 'viewing_requested'
  | 'viewing_owner_alert'
  | 'viewing_status_update'
  | 'viewing_reminder'
  | 'listing_availability_check'
  | 'saved_property_updated'
  | 'saved_search_match'
  | 'contact_unlocked'
  | 'support_ticket_update'
  | 'account_status_update';

export const ALL_EMAIL_TEMPLATES: EmailTemplateType[] = [
  'welcome',
  'password_reset',
  'security_alert',
  'listing_submitted',
  'compliance_new_listing',
  'compliance_doc_resubmitted',
  'compliance_fraud_alert',
  'compliance_support_ticket',
  'listing_status_update',
  'document_review_update',
  'viewing_requested',
  'viewing_owner_alert',
  'viewing_status_update',
  'viewing_reminder',
  'listing_availability_check',
  'saved_property_updated',
  'saved_search_match',
  'contact_unlocked',
  'support_ticket_update',
  'account_status_update',
];

export interface EmailDispatchPayload {
  to: string;
  type: EmailTemplateType;
  data: Record<string, string | number | undefined>;
}

export interface EmailDispatchResult {
  success: boolean;
  delivered: boolean;
  channel: 'resend' | 'audit-log';
  providerMessageId?: string;
  to: string;
  subject: string;
  previewText: string;
  error?: string;
}

const EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

const PLACEHOLDER_EMAILS = new Set([
  'seeker@myrentnest.com',
  'placeholder@myrentnest.com',
  'test@example.com',
]);

export function isValidEmailAddress(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return EMAIL_REGEX.test(normalized);
}

export function isDeliverableEmailAddress(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return isValidEmailAddress(normalized) && !PLACEHOLDER_EMAILS.has(normalized);
}

export function getComplianceAlertEmail(): string {
  return (process.env.COMPLIANCE_ALERT_EMAIL || 'compliance@myrentnest.com')
    .trim()
    .toLowerCase();
}

export function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'https://myrentnest.com').replace(/\/+$/, '');
}

export function escapeHtml(value: unknown): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeAppUrl(pathOrUrl: string): string {
  const baseUrl = getAppBaseUrl();
  const trimmed = String(pathOrUrl || '').trim();
  if (!trimmed) return baseUrl;
  if (trimmed.startsWith('/')) {
    return `${baseUrl}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fallback below
  }
  return baseUrl;
}

function formatNaira(val: string | number | undefined): string {
  const num = Number(val || 0);
  return `₦${num.toLocaleString('en-NG')}`;
}

/**
 * Renders the signature "On MyRentNest" dark Ink receipt ledger card
 * matching the homepage comparison module.
 */
function renderHonestReceiptCard({
  caption = 'On MyRentNest',
  rows,
  totalLabel,
  totalValue,
  footnote,
}: {
  caption?: string;
  rows: Array<{ label: string; value: string; highlight?: boolean }>;
  totalLabel?: string;
  totalValue?: string;
  footnote?: string;
}): string {
  const rowHtml = rows
    .map(
      (r, idx) => `
      <tr>
        <td style="padding:10px 0;font-size:13px;color:rgba(255,255,255,0.72);${
          idx > 0 ? 'border-top:1px solid rgba(255,255,255,0.10);' : ''
        }">
          ${escapeHtml(r.label)}
        </td>
        <td align="right" style="padding:10px 0;font-size:13px;font-weight:600;font-family:'Space Mono',ui-monospace,monospace;white-space:nowrap;color:${
          r.highlight ? '#FCD34D' : '#FFFFFF'
        };${idx > 0 ? 'border-top:1px solid rgba(255,255,255,0.10);' : ''}">
          ${escapeHtml(r.value)}
        </td>
      </tr>
    `
    )
    .join('');

  const totalHtml =
    totalLabel && totalValue
      ? `
      <tr>
        <td style="padding:14px 0 4px;font-size:14px;font-weight:700;color:#FFFFFF;border-top:1px solid rgba(255,255,255,0.18);">
          ${escapeHtml(totalLabel)}
        </td>
        <td align="right" style="padding:14px 0 4px;font-family:'Fraunces',Georgia,serif;font-size:22px;font-weight:600;color:#FCD34D;white-space:nowrap;border-top:1px solid rgba(255,255,255,0.18);">
          ${escapeHtml(totalValue)}
        </td>
      </tr>
    `
      : '';

  return `
    <div style="background:#16140F;border-radius:20px;padding:20px 22px;margin:18px 0;color:#FFFFFF;">
      <p style="margin:0 0 12px;font-size:12px;font-weight:700;color:#FCD34D;letter-spacing:0.02em;">
        ${escapeHtml(caption)}
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
        ${rowHtml}
        ${totalHtml}
      </table>
      ${
        footnote
          ? `<p style="margin:14px 0 0;padding-top:12px;border-top:1px solid rgba(255,255,255,0.12);font-size:12px;line-height:1.55;color:rgba(255,255,255,0.68);">${escapeHtml(
              footnote
            )}</p>`
          : ''
      }
    </div>
  `;
}

/**
 * Renders the Deep Forest callout block inspired by the homepage owner & agent banner.
 */
function renderForestBannerCard({
  eyebrow,
  title,
  message,
  ctaLabel,
  ctaHref,
}: {
  eyebrow: string;
  title: string;
  message: string;
  ctaLabel?: string;
  ctaHref?: string;
}): string {
  return `
    <div style="background:#0F3D2E;border-radius:20px;padding:22px 24px;margin:18px 0;color:#FFFFFF;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#FCD34D;">
        ${escapeHtml(eyebrow)}
      </p>
      <h2 style="margin:0 0 8px;font-family:'Fraunces',Georgia,serif;font-size:20px;line-height:1.25;font-weight:600;color:#FFFFFF;">
        ${escapeHtml(title)}
      </h2>
      <p style="margin:0;font-size:13.5px;line-height:1.65;color:rgba(255,255,255,0.84);">
        ${escapeHtml(message)}
      </p>
      ${
        ctaLabel && ctaHref
          ? `
        <div style="margin:18px 0 0;">
          <a href="${escapeHtml(safeAppUrl(ctaHref))}" style="display:inline-block;background:#FBBF24;color:#16140F;text-decoration:none;font-weight:700;font-size:13px;padding:11px 22px;border-radius:999px;">
            ${escapeHtml(ctaLabel)}
          </a>
        </div>
      `
          : ''
      }
    </div>
  `;
}

function renderPaperNoteCard(label: string, body: string, accent: 'amber' | 'forest' | 'alert' = 'amber'): string {
  const borderColor =
    accent === 'alert' ? '#D97706' : accent === 'forest' ? '#14503C' : '#FBBF24';
  return `
    <div style="background:#F3F1EC;border-left:3px solid ${borderColor};border-radius:0 14px 14px 0;padding:14px 16px;margin:16px 0;">
      <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#57524A;">
        ${escapeHtml(label)}
      </p>
      <p style="margin:0;font-size:13.5px;line-height:1.6;color:#16140F;">
        ${escapeHtml(body)}
      </p>
    </div>
  `;
}

function renderNumberedSteps(steps: Array<{ title: string; body: string }>): string {
  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 6px;border-collapse:collapse;">
      ${steps
        .map(
          (step, idx) => `
        <tr>
          <td valign="top" width="32" style="padding:6px 0 12px;font-family:'Fraunces',Georgia,serif;font-style:italic;font-size:22px;line-height:1;font-weight:600;color:#F59E0B;">
            ${idx + 1}
          </td>
          <td valign="top" style="padding:4px 0 12px;">
            <p style="margin:0;font-size:13.5px;font-weight:700;color:#16140F;">
              ${escapeHtml(step.title)}
            </p>
            <p style="margin:3px 0 0;font-size:13px;line-height:1.55;color:#57524A;">
              ${escapeHtml(step.body)}
            </p>
          </td>
        </tr>
      `
        )
        .join('')}
    </table>
  `;
}

function wrapBrandedEmailShell({
  eyebrow,
  heading,
  headingAccent,
  badgeText = '₦0 INSPECTION FEE',
  preheader,
  bodyHtml,
  ctaLabel,
  ctaHref,
}: {
  eyebrow: string;
  heading: string;
  headingAccent?: string;
  badgeText?: string;
  preheader?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaHref?: string;
}): string {
  const appUrl = getAppBaseUrl();
  const formattedHeading =
    headingAccent && heading.includes(headingAccent)
      ? escapeHtml(heading).replace(
          escapeHtml(headingAccent),
          `<span style="font-style:italic;border-bottom:3px solid #FBBF24;padding-bottom:1px;">${escapeHtml(
            headingAccent
          )}</span>`
        )
      : escapeHtml(heading);

  const ctaBlock =
    ctaLabel && ctaHref
      ? `
        <div style="margin:24px 0 6px;">
          <a href="${escapeHtml(safeAppUrl(ctaHref))}" style="display:inline-block;background:#0F3D2E;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:13px 26px;border-radius:999px;border:1px solid #14503C;">
            ${escapeHtml(ctaLabel)}
          </a>
        </div>
      `
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(heading)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
  <style>
    @media only screen and (max-width: 600px) {
      .email-sheet { border-radius: 18px !important; }
      .email-pad { padding: 22px 18px !important; }
      .hero-title { font-size: 23px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#FBFAF7;color:#16140F;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  ${
    preheader
      ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#FBFAF7;">${escapeHtml(
          preheader
        )}</div>`
      : ''
  }
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FBFAF7;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="email-sheet" style="max-width:600px;background:#FFFFFF;border:1px solid #E7E5E4;border-radius:24px;overflow:hidden;box-shadow:0 10px 35px -15px rgba(22,20,15,0.08);">
          <!-- Editorial Paper Masthead -->
          <tr>
            <td class="email-pad" style="background:#FBFAF7;padding:20px 28px;border-bottom:1px solid #E7E5E4;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td valign="middle" width="34" height="34" align="center" style="background:#0F3D2E;border:1.5px solid #FBBF24;border-radius:10px;color:#FBBF24;font-family:'Fraunces',Georgia,serif;font-size:17px;font-weight:700;line-height:32px;">
                          M
                        </td>
                        <td valign="middle" style="padding-left:10px;font-family:'Fraunces',Georgia,serif;font-size:21px;font-weight:600;letter-spacing:-0.02em;color:#16140F;">
                          MyRent<span style="color:#14503C;">Nest</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td valign="middle" align="right">
                    <span style="display:inline-block;background:#F0F7F4;border:1px solid #BCE0D1;border-radius:999px;padding:5px 11px;font-size:10.5px;font-weight:700;letter-spacing:0.06em;color:#14503C;white-space:nowrap;">
                      ${escapeHtml(badgeText)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Uli-Inspired Architectural Accent Hairline -->
          <tr>
            <td style="background:#FBBF24;height:3px;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td class="email-pad" style="padding:30px 28px 28px;">
              <p style="margin:0 0 8px;font-size:11.5px;font-weight:700;letter-spacing:0.11em;text-transform:uppercase;color:#14503C;">
                ${escapeHtml(eyebrow)}
              </p>
              <h1 class="hero-title" style="margin:0 0 18px;font-family:'Fraunces',Georgia,serif;font-size:26px;line-height:1.18;letter-spacing:-0.02em;color:#16140F;font-weight:600;">
                ${formattedHeading}
              </h1>
              ${bodyHtml}
              ${ctaBlock}
            </td>
          </tr>

          <!-- Editorial Paper Footer -->
          <tr>
            <td class="email-pad" style="background:#F3F1EC;padding:20px 28px;border-top:1px solid #E7E5E4;font-size:12px;color:#57524A;line-height:1.6;">
              <p style="margin:0 0 6px;color:#16140F;font-weight:600;">
                MyRentNest Technologies Nigeria Ltd · Direct Mandates at Locked Owner Rates
              </p>
              <p style="margin:0 0 6px;">
                Enugu · Onitsha · Awka · Owerri · Port Harcourt · Lagos · Abuja
              </p>
              <p style="margin:0;">
                Support Desk: <a href="${escapeHtml(safeAppUrl(`${appUrl}/support`))}" style="color:#0F3D2E;font-weight:600;text-decoration:none;">myrentnest.com/support</a> ·
                Email: <a href="mailto:support@myrentnest.com" style="color:#0F3D2E;font-weight:600;text-decoration:none;">support@myrentnest.com</a> ·
                <a href="${escapeHtml(safeAppUrl(`${appUrl}/profile`))}" style="color:#16140F;text-decoration:underline;">Notification preferences</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildPlatformEmail(payload: EmailDispatchPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const { type, data } = payload;

  if (type === 'welcome') {
    const name = String(data.name || 'Member').trim();
    const isOwner = data.role === 'owner';
    const accountType = isOwner ? 'Landlord / Registered Agent' : 'Home Seeker';

    const subject = isOwner
      ? 'Welcome to MyRentNest — List Your Verified Property for ₦0'
      : 'Welcome to MyRentNest — Verified Nigerian Rentals at Owner Rates';

    const text = [
      `Hello ${name},`,
      '',
      `Welcome to MyRentNest. Your ${accountType} account (${payload.to}) is now active.`,
      isOwner
        ? 'Submit property mandates with transparent annual rent, service charge, and legal fees. Our compliance desk reviews mandates within 24–48 hours.'
        : 'Every listing on MyRentNest carries locked landlord rates, verified ownership papers, and a strict ₦0 inspection fee guarantee.',
      '',
      `Open your dashboard: ${safeAppUrl('/dashboard')}`,
      '— MyRentNest Concierge',
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Account Activated',
      heading: `Welcome to MyRentNest, ${name}`,
      headingAccent: name,
      preheader: isOwner
        ? 'List verified property mandates for free with 48-hour document review.'
        : 'Browse verified Nigerian rentals at the owner’s locked price.',
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          Your <strong>${escapeHtml(accountType)}</strong> profile (<code>${escapeHtml(payload.to)}</code>) is ready.
        </p>
        ${
          isOwner
            ? renderForestBannerCard({
                eyebrow: 'For landlords and agents',
                title: 'Got a house to rent or sell?',
                message:
                  'Submit your mandate papers for free, lock your direct owner price, get vetted within 48 hours, and connect with serious tenants directly.',
                ctaLabel: 'Submit Your First Mandate →',
                ctaHref: '/list-property',
              })
            : renderNumberedSteps([
                {
                  title: 'Browse document-vetted rentals',
                  body: 'Every property displays upfront annual rent, service charge, legal, and caution fees before you travel.',
                },
                {
                  title: 'Book inspections at ₦0 fee',
                  body: 'Schedule physical viewings online or reveal direct landlord WhatsApp details without tout markups.',
                },
                {
                  title: 'Pay the owner’s locked rate',
                  body: 'The price listed on MyRentNest is signed and locked — never inflated at the gate.',
                },
              ])
        }
      `,
      ctaLabel: isOwner ? undefined : 'Explore Verified Rentals →',
      ctaHref: isOwner ? undefined : '/properties',
    });

    return { subject, text, html };
  }

  if (type === 'password_reset') {
    const resetLink = safeAppUrl(String(data.resetUrl || '/login'));
    const subject = 'Reset your MyRentNest password';
    const text = [
      'Hello,',
      '',
      'We received a request to reset the password for your MyRentNest account.',
      'Use the link below to set a new password (valid for 1 hour):',
      resetLink,
      '',
      'If you did not request a password reset, you can safely ignore this email.',
      '— MyRentNest Account Security',
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Account Security',
      heading: 'Reset your MyRentNest password',
      headingAccent: 'password',
      badgeText: 'SECURITY NOTICE',
      preheader: 'Use your secure 1-hour link to set a new MyRentNest password.',
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          We received a request to reset the password for <strong>${escapeHtml(payload.to)}</strong>.
        </p>
        ${renderPaperNoteCard(
          'Validity Window',
          'This link expires in 1 hour. If you did not request a password reset, ignore this email and your credentials remain unchanged.',
          'forest'
        )}
      `,
      ctaLabel: 'Set a New Password →',
      ctaHref: resetLink,
    });

    return { subject, text, html };
  }

  if (type === 'security_alert') {
    const name = String(data.name || 'Member');
    const summary = String(data.summary || 'Your MyRentNest account credentials were updated.');
    const subject = 'Security Notice: Your MyRentNest account was updated';
    const text = [
      `Hello ${name},`,
      '',
      summary,
      'If you did not authorize this change, contact support immediately at compliance@myrentnest.com.',
      `Review your profile: ${safeAppUrl('/profile')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Account Security Alert',
      heading: 'Account credentials updated',
      badgeText: 'SECURITY',
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          Hello <strong>${escapeHtml(name)}</strong>, ${escapeHtml(summary)}
        </p>
        ${renderPaperNoteCard(
          'Didn’t make this change?',
          'Reset your password immediately on /login or reach our security desk via compliance@myrentnest.com.',
          'alert'
        )}
      `,
      ctaLabel: 'Review Account Profile →',
      ctaHref: '/profile',
    });

    return { subject, text, html };
  }

  if (type === 'listing_submitted') {
    const title = String(data.title || 'Property Listing');
    const location = String(data.location || 'Nigeria');
    const ownerName = String(data.ownerName || 'Property Owner');
    const rentVal = Number(data.rentPrice ?? data.annualRent ?? 0);
    const serviceVal = Number(data.serviceCharge || 0);
    const cautionVal = Number(data.cautionFee || 0);
    const legalPct = Number(data.legalFeePct ?? data.legalFeePercent ?? 10);
    const legalAmt = Math.round((rentVal * legalPct) / 100);
    const moveInTotal = Number(data.totalUpfrontEstimate ?? rentVal + serviceVal + cautionVal + legalAmt);
    const slug = String(data.slug || 'pending-audit');
    const powerSummary = String(data.powerSummary || 'Not specified');

    const subject = `Mandate Received: ${title} (${location})`;
    const text = [
      `Hello ${ownerName},`,
      '',
      `We have received your rental dossier for "${title}" in ${location} (Ref: ${slug}).`,
      '',
      `Declared Annual Rent: ${formatNaira(rentVal)}`,
      `Estate Service Charge: ${formatNaira(serviceVal)}`,
      `Legal Documentation Fee (${legalPct}%): ${formatNaira(legalAmt)}`,
      cautionVal > 0 ? `Refundable Caution Deposit: ${formatNaira(cautionVal)}` : '',
      `Estimated Move-In Total: ${formatNaira(moveInTotal)}`,
      `Power / Meter Declaration: ${powerSummary}`,
      'Inspection Fee Policy: ₦0 Guaranteed',
      '',
      'Our compliance team typically audits submissions within 24–48 hours before publishing.',
      `Track your submission: ${safeAppUrl('/list-property')}`,
      '— MyRentNest Verification Desk',
    ]
      .filter(Boolean)
      .join('\n');

    const receiptRows: Array<{ label: string; value: string; highlight?: boolean }> = [
      { label: 'Annual base rent', value: formatNaira(rentVal) },
      { label: 'Estate service charge', value: formatNaira(serviceVal) },
      { label: `Legal documentation (${legalPct}%)`, value: formatNaira(legalAmt) },
    ];
    if (cautionVal > 0) {
      receiptRows.push({ label: 'Caution deposit (refundable)', value: formatNaira(cautionVal) });
    }
    receiptRows.push({ label: 'Inspection / viewing fee', value: '₦0', highlight: true });

    const html = wrapBrandedEmailShell({
      eyebrow: 'Mandate Queued for Audit',
      heading: title,
      preheader: `Locked owner terms recorded (${formatNaira(moveInTotal)} total move-in). Review takes 24–48h.`,
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          Hello <strong>${escapeHtml(ownerName)}</strong>, we have logged your rental dossier for <strong>${escapeHtml(location)}</strong>. Every naira below is recorded upfront so seekers see honest move-in figures.
        </p>
        ${renderHonestReceiptCard({
          caption: `On MyRentNest · Ref: ${slug}`,
          rows: receiptRows,
          totalLabel: 'Total to move in',
          totalValue: formatNaira(moveInTotal),
          footnote: `Power / Meter: ${powerSummary} · Terms locked by landlord before publishing.`,
        })}
        ${renderNumberedSteps([
          {
            title: 'Compliance document audit (24–48h)',
            body: 'Our desk verifies ownership records, mandate authority, and fee transparency.',
          },
          {
            title: 'Approved & published live',
            body: 'Verified seekers can inspect your photos and schedule ₦0-fee viewings directly.',
          },
        ])}
      `,
      ctaLabel: 'Open Submitted Rentals →',
      ctaHref: '/list-property',
    });

    return { subject, text, html };
  }

  if (type === 'compliance_new_listing') {
    const title = String(data.title || 'New Listing');
    const location = String(data.location || 'Nigeria');
    const ownerName = String(data.ownerName || 'Unknown Lister');
    const ownerEmail = String(data.ownerEmail || 'Not provided');
    const ownerPhone = String(data.ownerPhone || 'Not provided');
    const rentVal = Number(data.rentPrice || 0);
    const serviceVal = Number(data.serviceCharge || 0);
    const legalPct = Number(data.legalFeePct ?? 10);
    const photoCount = Number(data.photoCount || 0);
    const docCount = Number(data.docCount || 0);

    const subject = `[Action Required] New Listing Submitted: ${title} (${location})`;
    const text = [
      'New rental dossier submitted for verification review:',
      `Property: ${title}`,
      `Location: ${location}`,
      `Lister: ${ownerName} | Phone: ${ownerPhone} | Email: ${ownerEmail}`,
      `Annual Rent: ${formatNaira(rentVal)} | Service Charge: ${formatNaira(serviceVal)} | Legal: ${legalPct}%`,
      `Attachments: ${photoCount} photos, ${docCount} documents`,
      '',
      `Review in Admin Compliance Desk: ${safeAppUrl('/admin')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Internal Compliance Alert',
      heading: `Pending Audit: ${title}`,
      badgeText: 'COMPLIANCE QUEUE',
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          A new rental dossier in <strong>${escapeHtml(location)}</strong> requires document and mandate verification.
        </p>
        ${renderHonestReceiptCard({
          caption: 'Dossier Summary',
          rows: [
            { label: 'Lister', value: ownerName },
            { label: 'Phone / Email', value: `${ownerPhone} · ${ownerEmail}` },
            { label: 'Annual rent', value: formatNaira(rentVal) },
            { label: 'Service charge · Legal', value: `${formatNaira(serviceVal)} · ${legalPct}%` },
            { label: 'Evidence attached', value: `${photoCount} photos · ${docCount} docs`, highlight: true },
          ],
        })}
      `,
      ctaLabel: 'Review in Compliance Desk →',
      ctaHref: '/admin',
    });

    return { subject, text, html };
  }

  if (type === 'compliance_doc_resubmitted') {
    const title = String(data.title || 'Property Dossier');
    const fileName = String(data.fileName || 'Supporting Document');
    const ownerName = String(data.ownerName || 'Property Owner');
    const subject = `[Clarification Uploaded] ${title} — ${fileName}`;
    const text = [
      `Lister ${ownerName} uploaded a replacement verification document for "${title}": ${fileName}.`,
      `Inspect file in Admin Desk: ${safeAppUrl('/admin')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Verification Resubmission',
      heading: `Updated document ready: ${fileName}`,
      badgeText: 'ACTION REQUIRED',
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          <strong>${escapeHtml(ownerName)}</strong> uploaded a new verification record for <strong>${escapeHtml(title)}</strong>.
        </p>
        ${renderPaperNoteCard('Uploaded File', fileName, 'forest')}
      `,
      ctaLabel: 'Inspect Document in Admin →',
      ctaHref: '/admin',
    });

    return { subject, text, html };
  }

  if (type === 'compliance_fraud_alert') {
    const prop = String(data.propertyAddress || data.propertyTitle || 'Reported Listing');
    const agent = String(data.agentNameOrPhone || 'Unspecified');
    const amount = String(data.amountDemanded || 'Unspecified');
    const notes = String(data.incidentNotes || 'No additional notes provided.');
    const reporter = String(data.reporterContact || 'Anonymous reporter');

    const subject = `[URGENT ₦0 Violation] Report on ${prop}`;
    const text = [
      'A user reported an inspection fee / overpricing violation:',
      `Property: ${prop}`,
      `Agent / Gatekeeper: ${agent}`,
      `Amount Demanded: ${amount}`,
      `Reporter: ${reporter}`,
      `Notes: ${notes}`,
      '',
      `Investigate immediately: ${safeAppUrl('/admin')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Urgent Policy Violation',
      heading: `Fee / Fraud Report: ${prop}`,
      badgeText: 'URGENT REVIEW',
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          A prospective tenant reported a potential breach of the ₦0 Inspection Fee or Locked Owner Price policy.
        </p>
        ${renderHonestReceiptCard({
          caption: 'Incident Dossier',
          rows: [
            { label: 'Property / Location', value: prop },
            { label: 'Reported Party', value: agent },
            { label: 'Amount Demanded', value: amount, highlight: true },
            { label: 'Reporter Contact', value: reporter },
          ],
          footnote: notes,
        })}
      `,
      ctaLabel: 'Open Compliance Desk →',
      ctaHref: '/admin',
    });

    return { subject, text, html };
  }

  if (type === 'compliance_support_ticket') {
    const refId = String(data.ticketId || `TKT-${Date.now().toString().slice(-5)}`);
    const sender = String(data.senderEmail || data.reporterContact || 'User');
    const topic = String(data.topic || 'General Support / Verification Enquiry');
    const message = String(data.message || '');

    const subject = `[Support Desk #${refId}] ${topic}`;
    const text = [
      `New support request from ${sender} (Ref: ${refId})`,
      `Topic: ${topic}`,
      `Details: ${message}`,
      `Manage in Admin: ${safeAppUrl('/admin')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Support Desk Queue',
      heading: topic,
      badgeText: `TICKET #${refId}`,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14px;color:#2A2620;">
          Submitted by <strong>${escapeHtml(sender)}</strong>.
        </p>
        ${renderPaperNoteCard('Message', message || 'No message details provided.', 'forest')}
      `,
      ctaLabel: 'Review in Compliance Desk →',
      ctaHref: '/admin',
    });

    return { subject, text, html };
  }

  if (type === 'listing_status_update') {
    const title = String(data.title || 'Your Listing');
    const status = String(data.status || 'updated');
    const note = String(data.note || '');
    const slug = String(data.slug || '');
    const isPublished = status === 'published';

    const subject = isPublished
      ? `Approved & Live: "${title}" is now published on MyRentNest`
      : `Review Update: Action needed for "${title}"`;

    const text = [
      'Hello,',
      '',
      isPublished
        ? `Great news! "${title}" has passed compliance verification and is now live in the MyRentNest catalogue.`
        : `Your submission "${title}" currently has status: ${status}.`,
      note ? `Compliance Note: ${note}` : '',
      isPublished && slug ? `View Live Listing: ${safeAppUrl(`/properties/${slug}`)}` : '',
      '',
      '— MyRentNest Compliance Desk',
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: isPublished ? 'Mandate Approved' : 'Compliance Review Note',
      heading: isPublished ? `"${title}" is now live` : `Update on "${title}"`,
      headingAccent: isPublished ? 'now live' : undefined,
      badgeText: isPublished ? 'VERIFIED MANDATE' : 'REVIEW UPDATE',
      bodyHtml: isPublished
        ? renderForestBannerCard({
            eyebrow: '✓ Document & Mandate Verified',
            title: 'Your listing is open to verified seekers',
            message:
              'Your direct owner pricing is now locked in the public catalogue with ₦0 inspection guarantees.',
            ctaLabel: slug ? 'View Live Listing →' : 'Open Dashboard →',
            ctaHref: slug ? `/properties/${slug}` : '/dashboard',
          }) + (note ? renderPaperNoteCard('Compliance Note', note, 'forest') : '')
        : `
          <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
            Your listing <strong>${escapeHtml(title)}</strong> currently has status: <strong>${escapeHtml(status)}</strong>.
          </p>
          ${note ? renderPaperNoteCard('Reviewer Note', note, 'amber') : ''}
        `,
      ctaLabel: isPublished ? undefined : 'Manage Submitted Rentals →',
      ctaHref: isPublished ? undefined : '/list-property',
    });

    return { subject, text, html };
  }

  if (type === 'document_review_update') {
    const title = String(data.title || 'Property Dossier');
    const fileName = String(data.fileName || 'Submitted Document');
    const status = String(data.status || 'needs_clarification');
    const note = String(data.note || '');
    const isVerified = status === 'verified';

    const subject = isVerified
      ? `Document Verified: ${fileName} (${title})`
      : `Document Clarification Needed: ${fileName} (${title})`;

    const text = [
      'Hello,',
      '',
      `Compliance reviewed "${fileName}" for "${title}" and marked it: ${status.replace('_', ' ')}.`,
      note ? `Reviewer Note: ${note}` : '',
      `Open your listings & documents: ${safeAppUrl('/list-property')}`,
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Document Verification Audit',
      heading: isVerified ? `${fileName} verified` : `Action needed on ${fileName}`,
      badgeText: isVerified ? 'DOC VERIFIED' : 'CLARIFICATION',
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          Your attachment for <strong>${escapeHtml(title)}</strong> has been marked <strong>${escapeHtml(
            status.replace('_', ' ')
          )}</strong>.
        </p>
        ${
          note
            ? renderPaperNoteCard('Compliance Officer Note', note, isVerified ? 'forest' : 'alert')
            : ''
        }
      `,
      ctaLabel: 'Open Rental Dossier →',
      ctaHref: '/list-property',
    });

    return { subject, text, html };
  }

  if (type === 'viewing_requested') {
    const propTitle = String(data.propertyTitle || 'Property Viewing');
    const proposedDate = String(data.proposedDate || 'To be confirmed');
    const timeSlot = String(data.timeSlot || '');
    const seekerName = String(data.seekerName || 'Verified Seeker');
    const propertyArea = String(data.propertyArea || '');
    const propertySlug = String(data.propertySlug || '');

    const subject = `Viewing Request Logged (₦0 Fee): ${propTitle}`;
    const text = [
      `Hello ${seekerName},`,
      '',
      `Your inspection request for "${propTitle}"${propertyArea ? ` (${propertyArea})` : ''} has been logged with MyRentNest.`,
      `Preferred Date: ${proposedDate}${timeSlot ? ` · ${timeSlot}` : ''}`,
      'Inspection Fee: ₦0 Guaranteed (Never pay gate, mobilization, or agent viewing fees.)',
      '',
      propertySlug ? `Listing details: ${safeAppUrl(`/properties/${propertySlug}`)}` : '',
      '— MyRentNest Viewing Concierge',
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: '₦0 Inspection Guarantee',
      heading: `Viewing request logged for ${propTitle}`,
      preheader: `Requested slot: ${proposedDate} ${timeSlot}. Always ₦0 inspection fee.`,
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          Hello <strong>${escapeHtml(seekerName)}</strong>, we have alerted the property custodian of your requested inspection window:
        </p>
        ${renderHonestReceiptCard({
          caption: 'Inspection Schedule & Fee Pledge',
          rows: [
            { label: 'Property', value: propTitle },
            ...(propertyArea ? [{ label: 'Location', value: propertyArea }] : []),
            { label: 'Requested Date', value: proposedDate },
            ...(timeSlot ? [{ label: 'Window', value: timeSlot }] : []),
            { label: 'Inspection / viewing fee', value: '₦0 Guaranteed', highlight: true },
          ],
          footnote:
            'Never pay cash or transfer mobilization fees to inspect a MyRentNest property. Report demands immediately at myrentnest.com/support.',
        })}
      `,
      ctaLabel: propertySlug ? 'View Property Dossier →' : 'Track in Dashboard →',
      ctaHref: propertySlug ? `/properties/${propertySlug}` : '/dashboard',
    });

    return { subject, text, html };
  }

  if (type === 'viewing_owner_alert') {
    const propTitle = String(data.propertyTitle || 'Your Property');
    const seekerName = String(data.seekerName || 'Verified Seeker');
    const seekerPhone = String(data.seekerPhone || 'Not provided');
    const seekerEmail = String(data.seekerEmail || 'Not provided');
    const proposedDate = String(data.proposedDate || 'To be confirmed');
    const timeSlot = String(data.timeSlot || '');

    const subject = `New Viewing Request for ${propTitle} — ${proposedDate}`;
    const text = [
      'Hello,',
      '',
      `A prospective tenant has requested a free (₦0 fee) inspection for "${propTitle}":`,
      `Seeker: ${seekerName} (${seekerPhone} · ${seekerEmail})`,
      `Preferred Slot: ${proposedDate}${timeSlot ? ` · ${timeSlot}` : ''}`,
      '',
      `Confirm or reschedule from your dashboard: ${safeAppUrl('/dashboard')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'New Seeker Tour Request',
      heading: propTitle,
      badgeText: 'CONFIRM SLOT',
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          A verified seeker would like to inspect your property. Confirm or decline this appointment in one click from your dashboard.
        </p>
        ${renderHonestReceiptCard({
          caption: 'Seeker Inspection Request',
          rows: [
            { label: 'Prospective Tenant', value: seekerName },
            { label: 'Phone / WhatsApp', value: seekerPhone },
            { label: 'Email', value: seekerEmail },
            { label: 'Preferred Date', value: proposedDate, highlight: true },
            ...(timeSlot ? [{ label: 'Time Slot', value: timeSlot }] : []),
          ],
        })}
      `,
      ctaLabel: 'Confirm Viewing in Dashboard →',
      ctaHref: '/dashboard',
    });

    return { subject, text, html };
  }

  if (type === 'viewing_status_update') {
    const propTitle = String(data.propertyTitle || 'Property Viewing');
    const status = String(data.status || 'updated');
    const seekerName = String(data.seekerName || 'Seeker');
    const proposedDate = String(data.proposedDate || '');
    const timeSlot = String(data.timeSlot || '');
    const note = String(data.note || '');
    const isConfirmed = status === 'confirmed' || status === 'completed';

    const subject =
      status === 'confirmed'
        ? `Viewing Confirmed (₦0 Fee): ${propTitle}`
        : status === 'completed'
        ? `Inspection Completed: ${propTitle}`
        : `Viewing Schedule Update: ${propTitle}`;

    const text = [
      `Hello ${seekerName},`,
      '',
      `Your inspection request for "${propTitle}" has been marked as ${status}.`,
      proposedDate ? `Date / Slot: ${proposedDate}${timeSlot ? ` (${timeSlot})` : ''}` : '',
      note ? `Custodian Note: ${note}` : '',
      '',
      'Remember: all MyRentNest viewings carry a strict ₦0 inspection fee policy.',
      `Open your dashboard: ${safeAppUrl('/dashboard')}`,
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: isConfirmed ? 'Viewing Confirmed' : 'Schedule Update',
      heading: `${propTitle} — ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      headingAccent: status === 'confirmed' ? 'Confirmed' : undefined,
      badgeText: isConfirmed ? '₦0 FEE CONFIRMED' : 'SCHEDULE UPDATE',
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          Hello <strong>${escapeHtml(seekerName)}</strong>, your inspection request is now <strong>${escapeHtml(status)}</strong>.
        </p>
        ${renderHonestReceiptCard({
          caption: 'Appointment Details',
          rows: [
            { label: 'Property', value: propTitle },
            ...(proposedDate ? [{ label: 'Date', value: proposedDate, highlight: true }] : []),
            ...(timeSlot ? [{ label: 'Time Slot', value: timeSlot }] : []),
            { label: 'Inspection Fee', value: '₦0 Guaranteed', highlight: true },
          ],
        })}
        ${note ? renderPaperNoteCard('Custodian / Gate Instructions', note, isConfirmed ? 'forest' : 'amber') : ''}
      `,
      ctaLabel: 'View Appointments in Dashboard →',
      ctaHref: '/dashboard',
    });

    return { subject, text, html };
  }

  if (type === 'viewing_reminder') {
    const propTitle = String(data.propertyTitle || 'Upcoming Inspection');
    const seekerName = String(data.seekerName || 'Seeker');
    const proposedDate = String(data.proposedDate || 'Tomorrow');
    const timeSlot = String(data.timeSlot || '');
    const subject = `Inspection Reminder (₦0 Fee): ${propTitle} on ${proposedDate}`;
    const text = [
      `Hello ${seekerName},`,
      '',
      `Reminder: your confirmed ₦0-fee inspection for "${propTitle}" is scheduled for ${proposedDate}${timeSlot ? ` (${timeSlot})` : ''}.`,
      'Remember: MyRentNest inspections never carry gate or viewing fees.',
      `Dashboard: ${safeAppUrl('/dashboard')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Inspection Reminder',
      heading: `Ready for your tour at ${propTitle}?`,
      badgeText: '₦0 VIEWING',
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          Hello <strong>${escapeHtml(seekerName)}</strong>, here is your upcoming verified inspection summary:
        </p>
        ${renderHonestReceiptCard({
          caption: 'Checklist Before Arrival',
          rows: [
            { label: 'Date', value: proposedDate, highlight: true },
            ...(timeSlot ? [{ label: 'Time Window', value: timeSlot }] : []),
            { label: 'Inspection Fee', value: '₦0', highlight: true },
          ],
          footnote: 'Confirm power meter band, water flow, and flood clearance directly during inspection.',
        })}
      `,
      ctaLabel: 'Open Inspection Dossier →',
      ctaHref: '/dashboard',
    });

    return { subject, text, html };
  }

  if (type === 'listing_availability_check') {
    const propTitle = String(data.propertyTitle || 'Your Property');
    const ownerName = String(data.ownerName || 'Property Owner');
    const subject = `Status Check: Is "${propTitle}" still available?`;
    const text = [
      `Hello ${ownerName},`,
      '',
      `A physical inspection was recently completed for "${propTitle}".`,
      'If a tenant has taken the unit, please pause/unpublish it from your dashboard so seekers only tour available homes.',
      `Manage listing: ${safeAppUrl('/dashboard')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Post-Inspection Check',
      heading: `Keep "${propTitle}" up to date`,
      bodyHtml: renderForestBannerCard({
        eyebrow: 'Direct Mandate Accuracy',
        title: 'Still available, or already let?',
        message:
          'Marking let properties unavailable keeps verified seekers focused on active units and protects your landlord trust rating.',
        ctaLabel: 'Update Availability in Dashboard →',
        ctaHref: '/dashboard',
      }),
    });

    return { subject, text, html };
  }

  if (type === 'saved_property_updated') {
    const title = String(data.title || 'Saved Property');
    const slug = String(data.slug || '');
    const changeSummary = String(data.changeSummary || 'Owner updated pricing or availability details.');
    const rentPrice = Number(data.rentPrice || 0);
    const subject = `Saved Home Update: ${title}`;
    const text = [
      'Hello,',
      '',
      `A property you saved on MyRentNest ("${title}") has an update: ${changeSummary}`,
      rentPrice > 0 ? `Current Locked Annual Rent: ${formatNaira(rentPrice)}` : '',
      slug ? `View property: ${safeAppUrl(`/properties/${slug}`)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Saved Home Alert',
      heading: title,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          ${escapeHtml(changeSummary)}
        </p>
        ${
          rentPrice > 0
            ? renderHonestReceiptCard({
                caption: 'Current Locked Rate',
                rows: [
                  { label: 'Annual Rent', value: formatNaira(rentPrice), highlight: true },
                  { label: 'Inspection Fee', value: '₦0' },
                ],
              })
            : ''
        }
      `,
      ctaLabel: 'View Property Dossier →',
      ctaHref: slug ? `/properties/${slug}` : '/properties',
    });

    return { subject, text, html };
  }

  if (type === 'saved_search_match') {
    const title = String(data.title || 'New Verified Home');
    const location = String(data.location || 'Nigeria');
    const rentPrice = Number(data.rentPrice || 0);
    const slug = String(data.slug || '');
    const subject = `New Verified Match in ${location}: ${title}`;
    const text = [
      `A new verified listing matching your interest is live in ${location}:`,
      `${title} — ${formatNaira(rentPrice)} / year (₦0 inspection fee)`,
      slug ? `Inspect online: ${safeAppUrl(`/properties/${slug}`)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'New Verified Mandate',
      heading: `${title} in ${location}`,
      bodyHtml: renderHonestReceiptCard({
        caption: 'Just Verified on MyRentNest',
        rows: [
          { label: 'Location', value: location },
          { label: 'Locked Annual Rent', value: formatNaira(rentPrice), highlight: true },
          { label: 'Inspection Fee', value: '₦0 Guaranteed' },
        ],
      }),
      ctaLabel: 'View Home Dossier →',
      ctaHref: slug ? `/properties/${slug}` : '/properties',
    });

    return { subject, text, html };
  }

  if (type === 'contact_unlocked') {
    const title = String(data.title || 'Verified Property');
    const area = String(data.area || '');
    const slug = String(data.slug || '');
    const ownerName = String(data.ownerName || 'Property Custodian');
    const rentPrice = Number(data.rentPrice || 0);
    const totalUpfront = Number(data.totalUpfrontEstimate || rentPrice);
    const isOwnerAlert = data.audience === 'owner';

    const subject = isOwnerAlert
      ? `Verified Seeker Unlocked Your Contact: ${title}`
      : `Direct Mandate Unlocked: ${title}`;

    const text = isOwnerAlert
      ? `A verified seeker unlocked your direct WhatsApp/phone contact for "${title}"${area ? ` (${area})` : ''}.`
      : `You unlocked direct contact with ${ownerName} for "${title}" (${formatNaira(rentPrice)}/yr, est. ${formatNaira(totalUpfront)} total move-in). Never pay inspection fees.`;

    const html = wrapBrandedEmailShell({
      eyebrow: isOwnerAlert ? 'Seeker Lead Activity' : 'Direct Mandate Unlocked',
      heading: title,
      bodyHtml: isOwnerAlert
        ? renderForestBannerCard({
            eyebrow: 'Verified Seeker Interest',
            title: 'A seeker just unlocked your WhatsApp contact',
            message: `Expect an enquiry regarding ${title}${area ? ` (${area})` : ''}. Please maintain your locked owner rates and ₦0 inspection fee pledge.`,
            ctaLabel: 'Open Dashboard →',
            ctaHref: '/dashboard',
          })
        : `
          <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
            Here is your locked price receipt for <strong>${escapeHtml(title)}</strong> while speaking with <strong>${escapeHtml(ownerName)}</strong>:
          </p>
          ${renderHonestReceiptCard({
            caption: 'Locked Mandate Summary',
            rows: [
              { label: 'Annual Rent', value: formatNaira(rentPrice) },
              { label: 'Inspection Fee', value: '₦0 Guaranteed', highlight: true },
            ],
            totalLabel: 'Estimated Move-In',
            totalValue: formatNaira(totalUpfront),
            footnote: 'If any custodian quotes higher than the locked receipt or requests viewing money, report it immediately.',
          })}
        `,
      ctaLabel: isOwnerAlert ? undefined : 'Return to Property Dossier →',
      ctaHref: isOwnerAlert ? undefined : slug ? `/properties/${slug}` : '/properties',
    });

    return { subject, text, html };
  }

  if (type === 'support_ticket_update') {
    const refId = String(data.ticketId || 'RME-SUPPORT');
    const headingText = String(data.heading || 'Support Request Logged');
    const message = String(data.message || 'Our verification desk received your submission.');
    const subject = `[MyRentNest #${refId}] ${headingText}`;
    const text = [
      'Hello,',
      '',
      `${headingText} (Reference: #${refId})`,
      message,
      `Support Center: ${safeAppUrl('/support')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: `Support Reference #${refId}`,
      heading: headingText,
      badgeText: 'SUPPORT DESK',
      bodyHtml: renderPaperNoteCard('Update from Verification Desk', message, 'forest'),
      ctaLabel: 'Open Support Center →',
      ctaHref: '/support',
    });

    return { subject, text, html };
  }

  // account_status_update
  const memberName = String(data.name || 'Member');
  const status = String(data.status || 'active');
  const note = String(data.note || '');
  const isSuspended = status === 'suspended';
  const subject = isSuspended
    ? 'Important: Your MyRentNest account status'
    : 'Your MyRentNest account is active and verified';

  const text = [
    `Hello ${memberName},`,
    '',
    isSuspended
      ? 'Your MyRentNest account has been placed under compliance review / suspension.'
      : 'Your MyRentNest member account is active and in good standing.',
    note ? `Compliance Note: ${note}` : '',
    '',
    'For assistance, contact compliance@myrentnest.com.',
  ]
    .filter(Boolean)
    .join('\n');

  const html = wrapBrandedEmailShell({
    eyebrow: 'Account Compliance Notice',
    heading: isSuspended ? 'Account Suspended' : 'Account Active & Verified',
    badgeText: isSuspended ? 'REVIEW REQUIRED' : 'ACCOUNT ACTIVE',
    bodyHtml: isSuspended
      ? `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          Hello <strong>${escapeHtml(memberName)}</strong>, your MyRentNest account has been marked <strong>suspended</strong> pending compliance review.
        </p>
        ${note ? renderPaperNoteCard('Compliance Note', note, 'alert') : ''}
      `
      : renderForestBannerCard({
          eyebrow: '✓ Verified Account Standing',
          title: `Welcome aboard, ${memberName}`,
          message:
            'Your MyRentNest account is active. You can submit property mandates, reveal direct owner numbers, and manage ₦0-fee viewings.',
          ctaLabel: 'Open Dashboard →',
          ctaHref: '/dashboard',
        }) + (note ? renderPaperNoteCard('Compliance Note', note, 'forest') : ''),
    ctaLabel: isSuspended ? 'Contact Support Desk →' : undefined,
    ctaHref: isSuspended ? '/support' : undefined,
  });

  return { subject, text, html };
}

export async function sendPlatformEmail(
  payload: EmailDispatchPayload
): Promise<EmailDispatchResult> {
  const recipient = payload.to?.trim().toLowerCase();
  if (!recipient || !isDeliverableEmailAddress(recipient)) {
    return {
      success: false,
      delivered: false,
      channel: 'audit-log',
      to: payload.to || '',
      subject: '',
      previewText: '',
      error: 'Invalid or placeholder recipient email address',
    };
  }

  const { subject, text, html } = buildPlatformEmail({ ...payload, to: recipient });
  const resendKey = process.env.RESEND_API_KEY;
  const isDryRun =
    process.env.EMAIL_DRY_RUN === 'true' ||
    /@(example\.(com|org|net|ng)|.*\.(test|local))$/i.test(recipient);
  const fromAddress =
    process.env.EMAIL_FROM || 'MyRentNest <no-reply@myrentnest.com>';
  const replyTo =
    process.env.EMAIL_REPLY_TO || 'support@myrentnest.com';

  if (resendKey && !isDryRun) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          reply_to: replyTo,
          to: [recipient],
          subject,
          text,
          html,
        }),
      });

      if (res.ok) {
        const json = (await res.json().catch(() => ({}))) as { id?: string };
        return {
          success: true,
          delivered: true,
          channel: 'resend',
          providerMessageId: json.id,
          to: recipient,
          subject,
          previewText: text,
        };
      }
      const errBody = await res.text();
      console.warn('[Email] Resend provider error, falling back to audit log:', errBody);
    } catch (err) {
      console.warn('[Email] Resend request failed, falling back to audit log:', err);
    }
  }

  console.info(
    `[Email Audit Log] Type: ${payload.type} | To: ${recipient} | Subject: ${subject}`
  );
  return {
    success: true,
    delivered: false,
    channel: 'audit-log',
    to: recipient,
    subject,
    previewText: text,
  };
}
