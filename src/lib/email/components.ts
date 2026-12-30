import {
  buildGoogleCalendarUrl,
  escapeHtml,
  getAppBaseUrl,
  getPreheaderPadding,
  safeAppUrl,
} from './types';

export type BadgeTone = 'forest' | 'amber' | 'alert' | 'neutral';

const BADGE_STYLES: Record<BadgeTone, { bg: string; border: string; color: string }> = {
  forest: { bg: '#F0F7F4', border: '#BCE0D1', color: '#14503C' },
  amber: { bg: '#FEF8E6', border: '#F6D98B', color: '#8A5A00' },
  alert: { bg: '#FEF2F2', border: '#FECACA', color: '#991B1B' },
  neutral: { bg: '#F3F1EC', border: '#DDD8CE', color: '#44403C' },
};

/**
 * Bulletproof table-based CTA button compatible with Outlook desktop,
 * Gmail, and Apple Mail.
 */
export function renderBulletproofButton({
  label,
  href,
  variant = 'forest',
}: {
  label: string;
  href: string;
  variant?: 'forest' | 'gold' | 'ink' | 'outline';
}): string {
  const styles =
    variant === 'gold'
      ? { bg: '#FBBF24', color: '#16140F', border: '#F59E0B' }
      : variant === 'ink'
      ? { bg: '#16140F', color: '#FFFFFF', border: '#16140F' }
      : variant === 'outline'
      ? { bg: '#FFFFFF', color: '#16140F', border: '#D6D3CD' }
      : { bg: '#0F3D2E', color: '#FFFFFF', border: '#14503C' };

  const safeHref = escapeHtml(safeAppUrl(href));
  return `
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:separate;">
      <tr>
        <td align="center" bgcolor="${styles.bg}" style="background:${styles.bg};border:1px solid ${styles.border};border-radius:999px;">
          <a href="${safeHref}" style="display:inline-block;padding:13px 26px;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;font-weight:600;line-height:1.2;color:${styles.color};text-decoration:none;border-radius:999px;">
            ${escapeHtml(label)}
          </a>
        </td>
      </tr>
    </table>
  `;
}

/**
 * Renders a 3-step horizontal progress bar (e.g., Submitted -> Reviewing -> Live).
 */
export function renderStatusStepper(
  steps: Array<{ label: string; state: 'done' | 'active' | 'upcoming' }>
): string {
  const widthPct = Math.floor(100 / Math.max(steps.length, 1));
  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px;background:#F9F8F5;border:1px solid #E7E5E4;border-radius:14px;border-collapse:separate;">
      <tr>
        ${steps
          .map((step, idx) => {
            const dotBg =
              step.state === 'done'
                ? '#0F3D2E'
                : step.state === 'active'
                ? '#FBBF24'
                : '#E7E5E4';
            const dotColor =
              step.state === 'done'
                ? '#FFFFFF'
                : step.state === 'active'
                ? '#16140F'
                : '#78716C';
            const textColor =
              step.state === 'upcoming' ? '#78716C' : '#16140F';
            const dotGlyph = step.state === 'done' ? '✓' : String(idx + 1);
            return `
              <td width="${widthPct}%" align="center" valign="top" style="padding:12px 6px;">
                <div style="display:inline-block;width:22px;height:22px;line-height:22px;border-radius:999px;background:${dotBg};color:${dotColor};font-size:11px;font-weight:700;text-align:center;">
                  ${dotGlyph}
                </div>
                <p style="margin:6px 0 0;font-size:11.5px;font-weight:${
                  step.state === 'active' ? '700' : '600'
                };line-height:1.25;color:${textColor};">
                  ${escapeHtml(step.label)}
                </p>
              </td>
            `;
          })
          .join('')}
      </tr>
    </table>
  `;
}

/**
 * Renders an editorial Property Hero Card with optional 16:9 cover image,
 * neighborhood location, and locked annual rent pill.
 */
export function renderPropertyHeroCard({
  title,
  location,
  priceLabel,
  imageUrl,
  metaTag = '₦0 Inspection Fee',
}: {
  title: string;
  location?: string;
  priceLabel?: string;
  imageUrl?: string;
  metaTag?: string;
}): string {
  const safeImage = imageUrl ? escapeHtml(safeAppUrl(imageUrl)) : '';
  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;background:#FBFAF7;border:1px solid #E7E5E4;border-radius:18px;overflow:hidden;border-collapse:separate;">
      ${
        safeImage
          ? `
        <tr>
          <td style="padding:0;line-height:0;font-size:0;">
            <img src="${safeImage}" alt="${escapeHtml(title)}" width="544" style="display:block;width:100%;max-width:544px;height:auto;max-height:240px;object-fit:cover;border:0;" />
          </td>
        </tr>
      `
          : ''
      }
      <tr>
        <td style="padding:16px 18px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
            <tr>
              <td valign="top" style="padding-right:10px;">
                ${
                  location
                    ? `<p style="margin:0 0 4px;font-size:11.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#14503C;">${escapeHtml(
                        location
                      )}</p>`
                    : ''
                }
                <p style="margin:0;font-family:'Fraunces',Georgia,serif;font-size:17px;line-height:1.3;font-weight:600;color:#16140F;">
                  ${escapeHtml(title)}
                </p>
              </td>
              ${
                priceLabel
                  ? `
                <td valign="top" align="right" style="white-space:nowrap;">
                  <span style="display:inline-block;background:#16140F;color:#FCD34D;border-radius:999px;padding:5px 11px;font-family:'Space Mono',ui-monospace,monospace;font-size:12px;font-weight:700;">
                    ${escapeHtml(priceLabel)}
                  </span>
                </td>
              `
                  : ''
              }
            </tr>
          </table>
          ${
            metaTag
              ? `<p style="margin:10px 0 0;padding-top:10px;border-top:1px solid #E7E5E4;font-size:12px;font-weight:600;color:#57524A;">${escapeHtml(
                  metaTag
                )}</p>`
              : ''
          }
        </td>
      </tr>
    </table>
  `;
}

/**
 * Renders the signature "On MyRentNest" dark Ink financial receipt ledger card
 * strictly for pricing & move-in totals (mobile-safe wrapping).
 */
export function renderHonestReceiptCard({
  caption = 'On MyRentNest',
  rows,
  totalLabel,
  totalValue,
  footnote,
}: {
  caption?: string;
  rows: Array<{ label: string; value: string; highlight?: boolean; mono?: boolean }>;
  totalLabel?: string;
  totalValue?: string;
  footnote?: string;
}): string {
  const rowHtml = rows
    .map(
      (r, idx) => `
      <tr>
        <td valign="top" style="padding:10px 10px 10px 0;font-size:13px;line-height:1.45;color:rgba(255,255,255,0.76);word-break:break-word;${
          idx > 0 ? 'border-top:1px solid rgba(255,255,255,0.10);' : ''
        }">
          ${escapeHtml(r.label)}
        </td>
        <td valign="top" align="right" style="padding:10px 0;font-size:13px;line-height:1.45;font-weight:600;${
          r.mono !== false ? "font-family:'Space Mono',ui-monospace,monospace;" : ''
        }color:${
          r.highlight ? '#FCD34D' : '#FFFFFF'
        };word-break:break-word;${idx > 0 ? 'border-top:1px solid rgba(255,255,255,0.10);' : ''}">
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
        <td valign="middle" style="padding:14px 10px 4px 0;font-size:14px;font-weight:700;color:#FFFFFF;border-top:1px solid rgba(255,255,255,0.20);">
          ${escapeHtml(totalLabel)}
        </td>
        <td valign="middle" align="right" style="padding:14px 0 4px;font-family:'Fraunces',Georgia,serif;font-size:21px;font-weight:600;color:#FCD34D;white-space:nowrap;border-top:1px solid rgba(255,255,255,0.20);">
          ${escapeHtml(totalValue)}
        </td>
      </tr>
    `
      : '';

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background:#16140F;border-radius:18px;border-collapse:separate;">
      <tr>
        <td style="padding:20px 22px;color:#FFFFFF;">
          <p style="margin:0 0 12px;font-size:11.5px;font-weight:700;color:#FCD34D;letter-spacing:0.06em;text-transform:uppercase;">
            ${escapeHtml(caption)}
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
            ${rowHtml}
            ${totalHtml}
          </table>
          ${
            footnote
              ? `<p style="margin:14px 0 0;padding-top:12px;border-top:1px solid rgba(255,255,255,0.12);font-size:12px;line-height:1.55;color:rgba(255,255,255,0.70);">${escapeHtml(
                  footnote
                )}</p>`
              : ''
          }
        </td>
      </tr>
    </table>
  `;
}

/**
 * Renders a dedicated Viewing Pass card for inspection requests, confirmations,
 * and reminders — complete with an Add to Google Calendar action.
 */
export function renderViewingPassCard({
  propertyTitle,
  location,
  dateLabel,
  timeSlot,
  statusLabel = '₦0 Inspection Fee Guaranteed',
  calendarDateIso,
  footnote,
}: {
  propertyTitle: string;
  location?: string;
  dateLabel: string;
  timeSlot?: string;
  statusLabel?: string;
  calendarDateIso?: string;
  footnote?: string;
}): string {
  const calendarUrl = buildGoogleCalendarUrl({
    title: `MyRentNest Viewing: ${propertyTitle}`,
    location: location || 'Nigeria',
    dateIso: calendarDateIso || dateLabel,
    details: `Free ₦0-fee property viewing via MyRentNest.${
      timeSlot ? ` Window: ${timeSlot}.` : ''
    } Never pay inspection or gate fees.`,
  });

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background:#F7FAF8;border:1px solid #C8E2D6;border-radius:18px;border-collapse:separate;">
      <tr>
        <td style="padding:20px 22px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
            <tr>
              <td valign="middle">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#14503C;">
                  Viewing Pass
                </p>
              </td>
              <td valign="middle" align="right">
                <span style="display:inline-block;background:#0F3D2E;color:#FCD34D;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;">
                  ${escapeHtml(statusLabel)}
                </span>
              </td>
            </tr>
          </table>

          <p style="margin:12px 0 4px;font-family:'Fraunces',Georgia,serif;font-size:18px;line-height:1.3;font-weight:600;color:#16140F;">
            ${escapeHtml(propertyTitle)}
          </p>
          ${
            location
              ? `<p style="margin:0 0 14px;font-size:13px;color:#57524A;">${escapeHtml(location)}</p>`
              : '<div style="height:10px;font-size:0;line-height:0;">&nbsp;</div>'
          }

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FFFFFF;border:1px solid #DCEBE4;border-radius:12px;border-collapse:separate;">
            <tr>
              <td width="50%" valign="top" style="padding:12px 14px;border-right:1px solid #EDF3F0;">
                <p style="margin:0 0 3px;font-size:10.5px;font-weight:700;letter-spacing:0.07em;text-transform:uppercase;color:#78716C;">
                  Date
                </p>
                <p style="margin:0;font-size:13.5px;font-weight:700;color:#16140F;">
                  ${escapeHtml(dateLabel)}
                </p>
              </td>
              <td width="50%" valign="top" style="padding:12px 14px;">
                <p style="margin:0 0 3px;font-size:10.5px;font-weight:700;letter-spacing:0.07em;text-transform:uppercase;color:#78716C;">
                  Time Window
                </p>
                <p style="margin:0;font-size:13.5px;font-weight:700;color:#16140F;">
                  ${escapeHtml(timeSlot || 'To be confirmed')}
                </p>
              </td>
            </tr>
          </table>

          <p style="margin:12px 0 0;font-size:12.5px;">
            <a href="${escapeHtml(calendarUrl)}" target="_blank" rel="noopener noreferrer" style="color:#0F3D2E;font-weight:700;text-decoration:underline;">
              Add to Google Calendar →
            </a>
          </p>

          ${
            footnote
              ? `<p style="margin:12px 0 0;padding-top:10px;border-top:1px solid #DCEBE4;font-size:12px;line-height:1.55;color:#57524A;">${escapeHtml(
                  footnote
                )}</p>`
              : ''
          }
        </td>
      </tr>
    </table>
  `;
}

/**
 * Renders a clean operational / metadata summary card on warm paper (#F9F8F5)
 * for compliance triage, incident reports, and seeker contact details.
 */
export function renderDetailListCard({
  caption,
  rows,
  tone = 'neutral',
  footnote,
}: {
  caption: string;
  rows: Array<{ label: string; value: string; emphasize?: boolean }>;
  tone?: 'neutral' | 'alert' | 'forest';
  footnote?: string;
}): string {
  const palette =
    tone === 'alert'
      ? { bg: '#FEF6F6', border: '#F5C2C2', captionColor: '#991B1B' }
      : tone === 'forest'
      ? { bg: '#F4FAF7', border: '#C8E2D6', captionColor: '#14503C' }
      : { bg: '#F9F8F5', border: '#E7E5E4', captionColor: '#57524A' };

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background:${palette.bg};border:1px solid ${palette.border};border-radius:16px;border-collapse:separate;">
      <tr>
        <td style="padding:18px 20px;">
          <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${palette.captionColor};">
            ${escapeHtml(caption)}
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
            ${rows
              .map(
                (r, idx) => `
              <tr>
                <td valign="top" width="38%" style="padding:8px 10px 8px 0;font-size:12.5px;line-height:1.45;color:#57524A;${
                  idx > 0 ? 'border-top:1px solid rgba(22,20,15,0.08);' : ''
                }">
                  ${escapeHtml(r.label)}
                </td>
                <td valign="top" align="right" style="padding:8px 0;font-size:13px;line-height:1.45;font-weight:${
                  r.emphasize ? '700' : '600'
                };color:${
                  r.emphasize && tone === 'alert' ? '#991B1B' : '#16140F'
                };word-break:break-word;${idx > 0 ? 'border-top:1px solid rgba(22,20,15,0.08);' : ''}">
                  ${escapeHtml(r.value)}
                </td>
              </tr>
            `
              )
              .join('')}
          </table>
          ${
            footnote
              ? `<p style="margin:12px 0 0;padding-top:10px;border-top:1px solid rgba(22,20,15,0.08);font-size:12.5px;line-height:1.55;color:#44403C;">${escapeHtml(
                  footnote
                )}</p>`
              : ''
          }
        </td>
      </tr>
    </table>
  `;
}

/**
 * Renders the Deep Forest callout block inspired by the homepage owner banner.
 */
export function renderForestBannerCard({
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
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background:#0F3D2E;border-radius:18px;border-collapse:separate;">
      <tr>
        <td style="padding:22px 24px;color:#FFFFFF;">
          <p style="margin:0 0 6px;font-size:11.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#FCD34D;">
            ${escapeHtml(eyebrow)}
          </p>
          <h2 style="margin:0 0 8px;font-family:'Fraunces',Georgia,serif;font-size:20px;line-height:1.25;font-weight:600;color:#FFFFFF;">
            ${escapeHtml(title)}
          </h2>
          <p style="margin:0;font-size:13.5px;line-height:1.65;color:rgba(255,255,255,0.86);">
            ${escapeHtml(message)}
          </p>
          ${
            ctaLabel && ctaHref
              ? `<div style="margin:18px 0 0;">${renderBulletproofButton({
                  label: ctaLabel,
                  href: ctaHref,
                  variant: 'gold',
                })}</div>`
              : ''
          }
        </td>
      </tr>
    </table>
  `;
}

export function renderPaperNoteCard(
  label: string,
  body: string,
  accent: 'amber' | 'forest' | 'alert' = 'amber'
): string {
  const borderColor =
    accent === 'alert' ? '#DC2626' : accent === 'forest' ? '#14503C' : '#F59E0B';
  const bgColor =
    accent === 'alert' ? '#FEF6F6' : accent === 'forest' ? '#F3F8F5' : '#F6F3EC';
  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;background:${bgColor};border-left:3px solid ${borderColor};border-radius:0 14px 14px 0;border-collapse:separate;">
      <tr>
        <td style="padding:14px 16px;">
          <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#57524A;">
            ${escapeHtml(label)}
          </p>
          <p style="margin:0;font-size:13.5px;line-height:1.6;color:#16140F;">
            ${escapeHtml(body)}
          </p>
        </td>
      </tr>
    </table>
  `;
}

export function renderNumberedSteps(
  steps: Array<{ title: string; body: string }>
): string {
  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0 6px;border-collapse:collapse;">
      ${steps
        .map(
          (step, idx) => `
        <tr>
          <td valign="top" width="32" style="padding:6px 0 12px;font-family:'Fraunces',Georgia,serif;font-style:italic;font-size:21px;line-height:1;font-weight:600;color:#D97706;">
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

export function wrapBrandedEmailShell({
  eyebrow,
  heading,
  headingAccent,
  badgeText = '₦0 INSPECTION FEE',
  badgeTone = 'forest',
  preheader,
  bodyHtml,
  ctaLabel,
  ctaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
  fallbackUrl,
}: {
  eyebrow: string;
  heading: string;
  headingAccent?: string;
  badgeText?: string;
  badgeTone?: BadgeTone;
  preheader?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  fallbackUrl?: string;
}): string {
  const appUrl = getAppBaseUrl();
  const displayDomain = appUrl.replace(/^https?:\/\//, '');
  const badge = BADGE_STYLES[badgeTone] || BADGE_STYLES.forest;

  const formattedHeading =
    headingAccent && heading.includes(headingAccent)
      ? escapeHtml(heading).replace(
          escapeHtml(headingAccent),
          `<span style="font-style:italic;border-bottom:3px solid #FBBF24;padding-bottom:1px;">${escapeHtml(
            headingAccent
          )}</span>`
        )
      : escapeHtml(heading);

  const ctaSection =
    ctaLabel && ctaHref
      ? `
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 4px;">
          <tr>
            <td valign="middle" style="padding-right:14px;">
              ${renderBulletproofButton({ label: ctaLabel, href: ctaHref, variant: 'forest' })}
            </td>
            ${
              secondaryCtaLabel && secondaryCtaHref
                ? `
              <td valign="middle" style="padding-top:4px;">
                <a href="${escapeHtml(
                  safeAppUrl(secondaryCtaHref)
                )}" style="font-size:13.5px;font-weight:600;color:#0F3D2E;text-decoration:underline;white-space:nowrap;">
                  ${escapeHtml(secondaryCtaLabel)}
                </a>
              </td>
            `
                : ''
            }
          </tr>
        </table>
      `
      : '';

  const fallbackBlock = fallbackUrl
    ? `
      <p style="margin:14px 0 0;font-size:12px;line-height:1.55;color:#78716C;word-break:break-all;">
        If the button above doesn’t work, copy and paste this link into your browser:<br />
        <a href="${escapeHtml(safeAppUrl(fallbackUrl))}" style="color:#0F3D2E;text-decoration:underline;">${escapeHtml(
        safeAppUrl(fallbackUrl)
      )}</a>
      </p>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${escapeHtml(heading)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
  <style>
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
    @media only screen and (max-width: 600px) {
      .email-outer { padding: 14px 8px !important; }
      .email-sheet { border-radius: 18px !important; }
      .email-pad { padding: 20px 18px !important; }
      .hero-title { font-size: 23px !important; }
      .masthead-badge { font-size: 9.5px !important; padding: 4px 9px !important; }
    }
    @media (prefers-color-scheme: dark) {
      body, .email-bg { background-color: #12110E !important; }
      .email-sheet { background-color: #1C1A16 !important; border-color: #2E2B25 !important; }
      .email-masthead, .email-footer { background-color: #16140F !important; border-color: #2E2B25 !important; }
      .hero-title, .brand-wordmark { color: #F5F2EB !important; }
      .brand-nest { color: #6EE7B7 !important; }
    }
  </style>
</head>
<body class="email-bg" style="margin:0;padding:0;background:#FBFAF7;color:#16140F;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;">
  ${
    preheader
      ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#FBFAF7;mso-hide:all;">${escapeHtml(
          preheader
        )}${getPreheaderPadding()}</div>`
      : ''
  }
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="email-bg email-outer" style="background:#FBFAF7;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="email-sheet" style="max-width:600px;background:#FFFFFF;border:1px solid #E7E5E4;border-radius:24px;overflow:hidden;box-shadow:0 12px 36px -16px rgba(22,20,15,0.08);">
          <!-- Editorial Paper Masthead -->
          <tr>
            <td class="email-pad email-masthead" style="background:#FBFAF7;padding:18px 28px;border-bottom:1px solid #E7E5E4;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle">
                    <a href="${escapeHtml(appUrl)}" style="text-decoration:none;">
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                          <td valign="middle" width="34" height="34" align="center" style="background:#0F3D2E;border:1.5px solid #FBBF24;border-radius:10px;color:#FBBF24;font-family:'Fraunces',Georgia,serif;font-size:17px;font-weight:700;line-height:32px;">
                            M
                          </td>
                          <td valign="middle" class="brand-wordmark" style="padding-left:10px;font-family:'Fraunces',Georgia,serif;font-size:21px;font-weight:600;letter-spacing:-0.02em;color:#16140F;">
                            MyRent<span class="brand-nest" style="color:#14503C;">Nest</span>
                          </td>
                        </tr>
                      </table>
                    </a>
                  </td>
                  <td valign="middle" align="right">
                    <span class="masthead-badge" style="display:inline-block;background:${badge.bg};border:1px solid ${badge.border};border-radius:999px;padding:5px 11px;font-size:10.5px;font-weight:700;letter-spacing:0.06em;color:${badge.color};white-space:nowrap;">
                      ${escapeHtml(badgeText)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Architectural Gold Accent Hairline -->
          <tr>
            <td style="background:#FBBF24;height:3px;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td class="email-pad" style="padding:30px 28px 28px;">
              <p style="margin:0 0 8px;font-size:11.5px;font-weight:700;letter-spacing:0.11em;text-transform:uppercase;color:#14503C;">
                ${escapeHtml(eyebrow)}
              </p>
              <h1 class="hero-title" style="margin:0 0 18px;font-family:'Fraunces',Georgia,serif;font-size:26px;line-height:1.18;letter-spacing:-0.02em;color:#16140F;font-weight:600;">
                ${formattedHeading}
              </h1>
              ${bodyHtml}
              ${ctaSection}
              ${fallbackBlock}
            </td>
          </tr>

          <!-- Editorial Paper Footer -->
          <tr>
            <td class="email-pad email-footer" style="background:#F3F1EC;padding:20px 28px;border-top:1px solid #E7E5E4;font-size:12px;color:#57524A;line-height:1.65;">
              <p style="margin:0 0 4px;color:#16140F;font-weight:600;">
                MyRentNest Technologies Nigeria Ltd · Direct Owner Rates · ₦0 Inspection Fees
              </p>
              <p style="margin:0 0 8px;color:#57524A;">
                Enugu · Owerri · Awka · Onitsha · Port Harcourt · Lagos · Abuja
              </p>
              <p style="margin:0;">
                <a href="${escapeHtml(safeAppUrl('/support'))}" style="color:#0F3D2E;font-weight:600;text-decoration:none;">Help Center (${escapeHtml(displayDomain)}/support)</a> ·
                <a href="mailto:support@myrentnest.com" style="color:#0F3D2E;font-weight:600;text-decoration:none;">support@myrentnest.com</a> ·
                <a href="${escapeHtml(safeAppUrl('/profile'))}" style="color:#16140F;text-decoration:underline;">Notification preferences</a>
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
