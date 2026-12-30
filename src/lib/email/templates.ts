import {
  renderDetailListCard,
  renderForestBannerCard,
  renderHonestReceiptCard,
  renderNumberedSteps,
  renderPaperNoteCard,
  renderPropertyHeroCard,
  renderStatusStepper,
  renderViewingPassCard,
  wrapBrandedEmailShell,
} from './components';
import {
  EmailDispatchPayload,
  RenderedPlatformEmail,
  escapeHtml,
  formatNaira,
  safeAppUrl,
} from './types';

function greeting(name?: unknown): string {
  const clean = String(name || '').trim();
  return clean ? `Hi ${clean},` : 'Hello,';
}

function greetingHtml(name?: unknown): string {
  const clean = String(name || '').trim();
  return clean ? `Hi <strong>${escapeHtml(clean)}</strong>,` : 'Hello,';
}

export function buildPlatformEmail(
  payload: EmailDispatchPayload
): RenderedPlatformEmail {
  const { type, data } = payload;

  // 1. WELCOME (Seeker & Owner variants, with optional email confirmation link)
  if (type === 'welcome') {
    const name = String(data.name || 'Member').trim();
    const isOwner = data.role === 'owner';
    const accountLabel = isOwner ? 'Owner Account' : 'Seeker Account';
    const verifyUrl = data.verifyUrl ? safeAppUrl(String(data.verifyUrl)) : '';

    const subject = verifyUrl
      ? isOwner
        ? 'Welcome to MyRentNest — Confirm your email to list for ₦0'
        : 'Welcome to MyRentNest — Confirm your email address'
      : isOwner
      ? 'Welcome to MyRentNest — List your property for ₦0'
      : 'Welcome to MyRentNest — Verified Nigerian rentals at owner rates';
    const preheader = verifyUrl
      ? 'Confirm your email address in one click (valid for 24 hours).'
      : isOwner
      ? 'List verified properties for free with 24–48 hour document review.'
      : 'Browse verified Nigerian homes with locked prices and ₦0 inspection fees.';

    const text = [
      `Hi ${name},`,
      '',
      `Welcome to MyRentNest. Your ${accountLabel} (${payload.to}) is ready.`,
      verifyUrl ? `Confirm your email address (valid for 24 hours): ${verifyUrl}` : '',
      isOwner
        ? 'List your property with upfront annual rent, service charge, and legal fees. Our review team verifies ownership papers within 24–48 hours.'
        : 'Every home on MyRentNest shows the owner’s locked annual rent upfront, verified ownership documents, and a strict ₦0 inspection fee policy.',
      '',
      isOwner
        ? `List your first property: ${safeAppUrl('/list-property')}`
        : `Explore verified homes: ${safeAppUrl('/properties')}`,
      `Open your dashboard: ${safeAppUrl('/dashboard')}`,
      '',
      '— The MyRentNest Team',
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: verifyUrl ? 'Confirm Your Email' : 'Account Ready',
      heading: `Welcome to MyRentNest, ${name}`,
      headingAccent: name,
      badgeText: isOwner ? 'OWNER ACCOUNT' : '₦0 INSPECTION FEE',
      badgeTone: 'forest',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          Your <strong>${escapeHtml(accountLabel)}</strong> (<code>${escapeHtml(
            payload.to
          )}</code>) is active. ${
            verifyUrl
              ? 'Please confirm your email address so owners and our verification desk can reach you reliably.'
              : 'You’re ready to explore verified rentals across Nigeria.'
          }
        </p>
        ${
          verifyUrl
            ? renderPaperNoteCard(
                'One-Click Verification',
                'Tap the button below to confirm your email address. This confirmation link is valid for 24 hours.',
                'forest'
              )
            : ''
        }
        ${
          isOwner
            ? renderForestBannerCard({
                eyebrow: 'For landlords & direct representatives',
                title: 'Have a home ready to rent or sell?',
                message:
                  'Submit your property for free, publish your exact price and fee breakdown, pass our 24–48 hour document check, and connect directly with serious renters.',
                ctaLabel: 'List Your First Property →',
                ctaHref: '/list-property',
              })
            : renderNumberedSteps([
                {
                  title: 'Browse document-vetted homes',
                  body: 'Every listing shows annual rent, service charge, legal, and caution fees upfront—before you travel.',
                },
                {
                  title: 'Book viewings at ₦0 fee',
                  body: 'Schedule physical tours online or unlock the owner’s direct WhatsApp with zero viewing charges.',
                },
                {
                  title: 'Pay the owner’s locked price',
                  body: 'The rate you see on MyRentNest is signed off by the owner—never inflated at the gate.',
                },
              ])
        }
      `,
      ctaLabel: verifyUrl
        ? 'Confirm Email Address →'
        : isOwner
        ? undefined
        : 'Explore Verified Homes →',
      ctaHref: verifyUrl ? verifyUrl : isOwner ? undefined : '/properties',
      secondaryCtaLabel: verifyUrl
        ? isOwner
          ? 'Open dashboard'
          : 'Explore verified homes'
        : isOwner
        ? undefined
        : 'Open dashboard',
      secondaryCtaHref: verifyUrl
        ? isOwner
          ? '/dashboard'
          : '/properties'
        : isOwner
        ? undefined
        : '/dashboard',
      fallbackUrl: verifyUrl || undefined,
    });

    return { subject, preheader, text, html };
  }

  // 1b. VERIFY EMAIL (Standalone confirmation / resend)
  if (type === 'verify_email') {
    const name = String(data.name || '').trim();
    const verifyUrl = safeAppUrl(String(data.verifyUrl || '/verify-email'));
    const subject = 'Confirm your MyRentNest email address';
    const preheader = 'Tap to confirm your email address (link valid for 24 hours).';

    const text = [
      greeting(name),
      '',
      `Please confirm your email address (${payload.to}) for your MyRentNest account:`,
      verifyUrl,
      '',
      'This link expires in 24 hours. If you did not create a MyRentNest account, you can safely ignore this email.',
      '— The MyRentNest Team',
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Email Verification',
      heading: 'Confirm your email address',
      headingAccent: 'email address',
      badgeText: 'VERIFY EMAIL',
      badgeTone: 'forest',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(name)} please confirm <strong>${escapeHtml(
            payload.to
          )}</strong> to activate your verified email badge and receive viewing and listing updates reliably.
        </p>
        ${renderPaperNoteCard(
          'Valid for 24 hours',
          'If you didn’t request this confirmation link, you can safely ignore this email.',
          'forest'
        )}
      `,
      ctaLabel: 'Confirm Email Address →',
      ctaHref: verifyUrl,
      fallbackUrl: verifyUrl,
    });

    return { subject, preheader, text, html };
  }

  // 2. PASSWORD RESET
  if (type === 'password_reset') {
    const resetLink = safeAppUrl(String(data.resetUrl || '/login'));
    const subject = 'Reset your MyRentNest password';
    const preheader = 'Use this secure 1-hour link to choose a new password.';

    const text = [
      'Hello,',
      '',
      `We received a request to reset the password for your MyRentNest account (${payload.to}).`,
      'Use the link below to set a new password (valid for 1 hour):',
      resetLink,
      '',
      'If you did not request this, you can safely ignore this email and your password will stay the same.',
      '— MyRentNest Account Security',
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Account Security',
      heading: 'Reset your MyRentNest password',
      headingAccent: 'password',
      badgeText: 'SECURITY NOTICE',
      badgeTone: 'neutral',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          We received a request to reset the password for <strong>${escapeHtml(
            payload.to
          )}</strong>.
        </p>
        ${renderPaperNoteCard(
          'Link expires in 1 hour',
          'If you didn’t ask for a password reset, you can safely ignore this email—your account remains secure.',
          'forest'
        )}
      `,
      ctaLabel: 'Set a New Password →',
      ctaHref: resetLink,
      fallbackUrl: resetLink,
    });

    return { subject, preheader, text, html };
  }

  // 3. SECURITY ALERT
  if (type === 'security_alert') {
    const name = String(data.name || '').trim();
    const summary = String(
      data.summary || 'Your MyRentNest account credentials were updated.'
    );
    const subject = 'Security notice: Your MyRentNest account was updated';
    const preheader = summary;

    const text = [
      greeting(name),
      '',
      summary,
      'If you did not authorize this change, reset your password right away or contact our support team at support@myrentnest.com.',
      `Review your account: ${safeAppUrl('/profile')}`,
      `Reset password: ${safeAppUrl('/login')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Account Security',
      heading: 'Your account credentials were updated',
      badgeText: 'SECURITY ALERT',
      badgeTone: 'alert',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(name)} ${escapeHtml(summary)}
        </p>
        ${renderPaperNoteCard(
          'Didn’t make this change?',
          'Reset your password immediately from the sign-in page or reach our support team at support@myrentnest.com so we can secure your account.',
          'alert'
        )}
      `,
      ctaLabel: 'Review Account Security →',
      ctaHref: '/profile',
      secondaryCtaLabel: 'Reset password',
      secondaryCtaHref: '/login',
    });

    return { subject, preheader, text, html };
  }

  // 4. LISTING SUBMITTED
  if (type === 'listing_submitted') {
    const title = String(data.title || 'Property Listing');
    const location = String(data.location || 'Nigeria');
    const ownerName = String(data.ownerName || '').trim();
    const rentVal = Number(data.rentPrice ?? data.annualRent ?? 0);
    const serviceVal = Number(data.serviceCharge || 0);
    const cautionVal = Number(data.cautionFee || 0);
    const legalPct = Number(data.legalFeePct ?? data.legalFeePercent ?? 10);
    const legalAmt = Math.round((rentVal * legalPct) / 100);
    const moveInTotal = Number(
      data.totalUpfrontEstimate ?? rentVal + serviceVal + cautionVal + legalAmt
    );
    const slug = String(data.slug || 'pending-review');
    const powerSummary = String(data.powerSummary || 'Not specified');
    const imageUrl = data.imageUrl ? String(data.imageUrl) : undefined;

    const subject = `Property Submitted for Review: ${title} (${location})`;
    const preheader = `Move-in total recorded at ${formatNaira(moveInTotal)}. Verification takes 24–48 hours.`;

    const text = [
      greeting(ownerName),
      '',
      `We’ve received your property submission for "${title}" in ${location} (Ref: ${slug}).`,
      '',
      `Annual Rent: ${formatNaira(rentVal)}`,
      `Estate Service Charge: ${formatNaira(serviceVal)}`,
      `Legal & Agreement Fee (${legalPct}%): ${formatNaira(legalAmt)}`,
      cautionVal > 0 ? `Refundable Caution Deposit: ${formatNaira(cautionVal)}` : '',
      `Estimated Move-In Total: ${formatNaira(moveInTotal)}`,
      `Power & Meter: ${powerSummary}`,
      'Inspection Fee Policy: ₦0 Guaranteed',
      '',
      'Our verification team typically reviews documents within 24–48 hours before publishing.',
      `Track your listing: ${safeAppUrl('/list-property')}`,
      '— MyRentNest Verification Team',
    ]
      .filter(Boolean)
      .join('\n');

    const receiptRows: Array<{ label: string; value: string; highlight?: boolean }> = [
      { label: 'Annual base rent', value: formatNaira(rentVal) },
      { label: 'Estate service charge', value: formatNaira(serviceVal) },
      { label: `Legal & agreement (${legalPct}%)`, value: formatNaira(legalAmt) },
    ];
    if (cautionVal > 0) {
      receiptRows.push({
        label: 'Caution deposit (refundable)',
        value: formatNaira(cautionVal),
      });
    }
    receiptRows.push({
      label: 'Inspection / viewing fee',
      value: '₦0',
      highlight: true,
    });

    const html = wrapBrandedEmailShell({
      eyebrow: 'Listing Received',
      heading: title,
      badgeText: '₦0 INSPECTION FEE',
      badgeTone: 'forest',
      preheader,
      bodyHtml: `
        ${renderStatusStepper([
          { label: 'Submitted', state: 'done' },
          { label: 'Document Review', state: 'active' },
          { label: 'Live on Site', state: 'upcoming' },
        ])}
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(ownerName)} we’ve logged your listing in <strong>${escapeHtml(
            location
          )}</strong>. Every fee below is recorded upfront so prospective tenants see transparent move-in numbers.
        </p>
        ${
          imageUrl
            ? renderPropertyHeroCard({
                title,
                location,
                priceLabel: `${formatNaira(rentVal)} / yr`,
                imageUrl,
                metaTag: `Ref: ${slug} · Power: ${powerSummary}`,
              })
            : ''
        }
        ${renderHonestReceiptCard({
          caption: `On MyRentNest · Ref: ${slug}`,
          rows: receiptRows,
          totalLabel: 'Total to move in',
          totalValue: formatNaira(moveInTotal),
          footnote: `Power & Meter: ${powerSummary} · Direct owner pricing recorded before publishing.`,
        })}
        ${renderNumberedSteps([
          {
            title: 'Document & ownership review (24–48h)',
            body: 'Our team confirms ownership records, authorization papers, and upfront fee clarity.',
          },
          {
            title: 'Published to verified seekers',
            body: 'Once approved, serious renters can inspect your photos and book free ₦0 viewings directly.',
          },
        ])}
      `,
      ctaLabel: 'Track Your Submission →',
      ctaHref: '/list-property',
      secondaryCtaLabel: 'Open dashboard',
      secondaryCtaHref: '/dashboard',
    });

    return { subject, preheader, text, html };
  }

  // 5. COMPLIANCE NEW LISTING (Admin internal)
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

    const subject = `[Review Queue] New Property Submitted: ${title} (${location})`;
    const preheader = `${ownerName} submitted ${title} (${formatNaira(rentVal)}/yr) with ${photoCount} photos & ${docCount} docs.`;

    const text = [
      'New property submitted for verification review:',
      `Property: ${title}`,
      `Location: ${location}`,
      `Owner / Lister: ${ownerName} | Phone: ${ownerPhone} | Email: ${ownerEmail}`,
      `Annual Rent: ${formatNaira(rentVal)} | Service Charge: ${formatNaira(serviceVal)} | Legal: ${legalPct}%`,
      `Attachments: ${photoCount} photos, ${docCount} documents`,
      '',
      `Review in Admin Desk: ${safeAppUrl('/admin')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Verification Queue',
      heading: `Pending Review: ${title}`,
      badgeText: 'ACTION REQUIRED',
      badgeTone: 'amber',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          A new listing in <strong>${escapeHtml(location)}</strong> is ready for ownership and fee verification.
        </p>
        ${renderDetailListCard({
          caption: 'Submission Summary',
          tone: 'neutral',
          rows: [
            { label: 'Lister', value: ownerName },
            { label: 'Phone', value: ownerPhone },
            { label: 'Email', value: ownerEmail },
            { label: 'Annual rent', value: formatNaira(rentVal), emphasize: true },
            { label: 'Service charge · Legal', value: `${formatNaira(serviceVal)} · ${legalPct}%` },
            { label: 'Attachments', value: `${photoCount} photos · ${docCount} documents`, emphasize: true },
          ],
        })}
      `,
      ctaLabel: 'Review in Admin Desk →',
      ctaHref: '/admin',
    });

    return { subject, preheader, text, html };
  }

  // 6. COMPLIANCE DOC RESUBMITTED (Admin internal)
  if (type === 'compliance_doc_resubmitted') {
    const title = String(data.title || 'Property Listing');
    const fileName = String(data.fileName || 'Supporting Document');
    const ownerName = String(data.ownerName || 'Property Owner');

    const subject = `[Document Uploaded] ${title} — ${fileName}`;
    const preheader = `${ownerName} uploaded a replacement document (${fileName}) for ${title}.`;

    const text = [
      `${ownerName} uploaded a replacement verification document for "${title}": ${fileName}.`,
      `Inspect file in Admin Desk: ${safeAppUrl('/admin')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Verification Resubmission',
      heading: `New document uploaded for ${title}`,
      badgeText: 'RE-REVIEW',
      badgeTone: 'amber',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          <strong>${escapeHtml(ownerName)}</strong> uploaded a replacement verification file for <strong>${escapeHtml(
            title
          )}</strong>.
        </p>
        ${renderPaperNoteCard('Uploaded File', fileName, 'forest')}
      `,
      ctaLabel: 'Inspect Document in Admin →',
      ctaHref: '/admin',
    });

    return { subject, preheader, text, html };
  }

  // 7. COMPLIANCE FRAUD ALERT (Admin internal)
  if (type === 'compliance_fraud_alert') {
    const prop = String(data.propertyAddress || data.propertyTitle || 'Reported Listing');
    const agent = String(data.agentNameOrPhone || 'Unspecified');
    const amount = String(data.amountDemanded || 'Unspecified');
    const notes = String(data.incidentNotes || 'No additional notes provided.');
    const reporter = String(data.reporterContact || 'Anonymous reporter');

    const subject = `[URGENT ₦0 Violation] Report on ${prop}`;
    const preheader = `${amount} demanded by ${agent} at ${prop}. Immediate review required.`;

    const text = [
      'A seeker reported an inspection fee or pricing violation:',
      `Property: ${prop}`,
      `Reported Party: ${agent}`,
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
      badgeTone: 'alert',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#2A2620;">
          A user reported a breach of our <strong>₦0 Inspection Fee</strong> or locked owner pricing policy.
        </p>
        ${renderDetailListCard({
          caption: 'Incident Report',
          tone: 'alert',
          rows: [
            { label: 'Property / Location', value: prop },
            { label: 'Reported Party', value: agent },
            { label: 'Amount Demanded', value: amount, emphasize: true },
            { label: 'Reporter Contact', value: reporter },
          ],
          footnote: notes,
        })}
      `,
      ctaLabel: 'Investigate in Admin Desk →',
      ctaHref: '/admin',
    });

    return { subject, preheader, text, html };
  }

  // 8. COMPLIANCE SUPPORT TICKET (Admin internal)
  if (type === 'compliance_support_ticket') {
    const refId = String(data.ticketId || `MRN-${Date.now().toString().slice(-5)}`);
    const sender = String(data.senderEmail || data.reporterContact || 'User');
    const topic = String(data.topic || 'General Support Enquiry');
    const message = String(data.message || '');

    const subject = `[Support #${refId}] ${topic}`;
    const preheader = `New support request from ${sender}: ${topic}`;

    const text = [
      `New support request from ${sender} (Ref: #${refId})`,
      `Topic: ${topic}`,
      `Details: ${message}`,
      `Reply in Admin Desk: ${safeAppUrl('/admin')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Support Queue',
      heading: topic,
      badgeText: `TICKET #${refId}`,
      badgeTone: 'neutral',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14px;color:#2A2620;">
          Submitted by <strong>${escapeHtml(sender)}</strong>.
        </p>
        ${renderPaperNoteCard(
          'User Message',
          message || 'No message details provided.',
          'forest'
        )}
      `,
      ctaLabel: 'Reply in Admin Desk →',
      ctaHref: '/admin',
    });

    return { subject, preheader, text, html };
  }

  // 9. LISTING STATUS UPDATE (Published vs Action Needed)
  if (type === 'listing_status_update') {
    const title = String(data.title || 'Your Listing');
    const ownerName = String(data.ownerName || data.name || '').trim();
    const status = String(data.status || 'updated');
    const note = String(data.note || '');
    const slug = String(data.slug || '');
    const location = data.location ? String(data.location) : undefined;
    const rentPrice = Number(data.rentPrice || 0);
    const imageUrl = data.imageUrl ? String(data.imageUrl) : undefined;
    const isPublished = status === 'published';

    const subject = isPublished
      ? `Approved & Live: "${title}" is now on MyRentNest`
      : `Review Update: Action needed on "${title}"`;
    const preheader = isPublished
      ? 'Your property passed verification and is now visible to verified seekers.'
      : `Your submission needs a quick update (${status.replace('_', ' ')}).`;

    const text = [
      greeting(ownerName),
      '',
      isPublished
        ? `Great news! "${title}" passed document verification and is now live on MyRentNest.`
        : `Your listing "${title}" currently has status: ${status.replace('_', ' ')}.`,
      note ? `Reviewer Note: ${note}` : '',
      isPublished && slug
        ? `View live listing: ${safeAppUrl(`/properties/${slug}`)}`
        : `Manage your listing: ${safeAppUrl('/list-property')}`,
      '',
      '— MyRentNest Verification Team',
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: isPublished ? 'Listing Approved' : 'Review Update',
      heading: isPublished ? `"${title}" is now live` : `Action needed on "${title}"`,
      headingAccent: isPublished ? 'now live' : undefined,
      badgeText: isPublished ? 'LIVE LISTING' : 'ACTION NEEDED',
      badgeTone: isPublished ? 'forest' : 'amber',
      preheader,
      bodyHtml: `
        ${renderStatusStepper([
          { label: 'Submitted', state: 'done' },
          { label: 'Document Review', state: isPublished ? 'done' : 'active' },
          { label: 'Live on Site', state: isPublished ? 'done' : 'upcoming' },
        ])}
        ${
          imageUrl && isPublished
            ? renderPropertyHeroCard({
                title,
                location,
                priceLabel: rentPrice > 0 ? `${formatNaira(rentPrice)} / yr` : undefined,
                imageUrl,
                metaTag: '✓ Document-Vetted · ₦0 Inspection Fee',
              })
            : ''
        }
        ${
          isPublished
            ? renderForestBannerCard({
                eyebrow: '✓ Verified & Published',
                title: 'Your property is open to serious renters',
                message:
                  'Your upfront pricing is live in the MyRentNest catalogue. Verified seekers can now inspect your listing and schedule free ₦0 viewings.',
                ctaLabel: slug ? 'View Live Listing →' : 'Open Dashboard →',
                ctaHref: slug ? `/properties/${slug}` : '/dashboard',
              }) + (note ? renderPaperNoteCard('Verification Note', note, 'forest') : '')
            : `
              <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
                ${greetingHtml(ownerName)} your listing <strong>${escapeHtml(
                  title
                )}</strong> is currently marked <strong>${escapeHtml(
                  status.replace('_', ' ')
                )}</strong>.
              </p>
              ${note ? renderPaperNoteCard('Reviewer Note', note, 'amber') : ''}
            `
        }
      `,
      ctaLabel: isPublished ? undefined : 'Update Your Listing →',
      ctaHref: isPublished ? undefined : '/list-property',
    });

    return { subject, preheader, text, html };
  }

  // 10. DOCUMENT REVIEW UPDATE
  if (type === 'document_review_update') {
    const title = String(data.title || 'Property Listing');
    const ownerName = String(data.ownerName || data.name || '').trim();
    const fileName = String(data.fileName || 'Submitted Document');
    const status = String(data.status || 'needs_clarification');
    const note = String(data.note || '');
    const isVerified = status === 'verified';

    const subject = isVerified
      ? `Document Verified: ${fileName} (${title})`
      : `Document Clarification Needed: ${fileName} (${title})`;
    const preheader = isVerified
      ? `${fileName} was verified by our review team.`
      : `Please upload a clearer copy of ${fileName} so we can complete review.`;

    const text = [
      greeting(ownerName),
      '',
      `Our team reviewed "${fileName}" for "${title}" and marked it: ${status.replace('_', ' ')}.`,
      note ? `Reviewer Note: ${note}` : '',
      `Manage your documents: ${safeAppUrl('/list-property')}`,
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Document Review',
      heading: isVerified ? `${fileName} verified` : `Action needed on ${fileName}`,
      badgeText: isVerified ? 'DOC VERIFIED' : 'CLARIFICATION',
      badgeTone: isVerified ? 'forest' : 'amber',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(ownerName)} your uploaded file for <strong>${escapeHtml(
            title
          )}</strong> has been marked <strong>${escapeHtml(
            status.replace('_', ' ')
          )}</strong>.
        </p>
        ${
          note
            ? renderPaperNoteCard(
                'Reviewer Note',
                note,
                isVerified ? 'forest' : 'alert'
              )
            : ''
        }
      `,
      ctaLabel: 'Open My Listings & Docs →',
      ctaHref: '/list-property',
    });

    return { subject, preheader, text, html };
  }

  // 11. VIEWING REQUESTED (Seeker confirmation)
  if (type === 'viewing_requested') {
    const propTitle = String(data.propertyTitle || 'Property Viewing');
    const proposedDate = String(data.proposedDate || 'To be confirmed');
    const timeSlot = String(data.timeSlot || '');
    const seekerName = String(data.seekerName || '').trim();
    const propertyArea = String(data.propertyArea || '');
    const propertySlug = String(data.propertySlug || '');
    const imageUrl = data.imageUrl ? String(data.imageUrl) : undefined;

    const subject = `Viewing Requested (₦0 Fee): ${propTitle}`;
    const preheader = `Requested for ${proposedDate}${timeSlot ? ` · ${timeSlot}` : ''}. Always ₦0 inspection fee.`;

    const text = [
      greeting(seekerName),
      '',
      `Your viewing request for "${propTitle}"${propertyArea ? ` (${propertyArea})` : ''} has been sent to the property owner.`,
      `Requested Date: ${proposedDate}${timeSlot ? ` · ${timeSlot}` : ''}`,
      'Inspection Fee: ₦0 Guaranteed (Never pay gate, mobilization, or viewing fees.)',
      '',
      propertySlug ? `View listing: ${safeAppUrl(`/properties/${propertySlug}`)}` : '',
      `Track in dashboard: ${safeAppUrl('/dashboard')}`,
      '— MyRentNest Viewing Team',
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Viewing Request Sent',
      heading: `Viewing requested for ${propTitle}`,
      badgeText: '₦0 INSPECTION FEE',
      badgeTone: 'forest',
      preheader,
      bodyHtml: `
        ${renderStatusStepper([
          { label: 'Requested', state: 'active' },
          { label: 'Owner Confirms', state: 'upcoming' },
          { label: 'Tour Home', state: 'upcoming' },
        ])}
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(seekerName)} we’ve notified the property owner of your preferred time. You’ll receive a confirmation email as soon as they accept your slot.
        </p>
        ${
          imageUrl
            ? renderPropertyHeroCard({
                title: propTitle,
                location: propertyArea || undefined,
                imageUrl,
                metaTag: 'Free ₦0 physical inspection',
              })
            : ''
        }
        ${renderViewingPassCard({
          propertyTitle: propTitle,
          location: propertyArea || undefined,
          dateLabel: proposedDate,
          timeSlot: timeSlot || undefined,
          statusLabel: '₦0 Fee Guaranteed',
          footnote:
            'Never pay cash or transfer mobilization fees to inspect a MyRentNest home. Report any fee demand immediately via Help Center.',
        })}
      `,
      ctaLabel: propertySlug ? 'View Property Listing →' : 'Track in Dashboard →',
      ctaHref: propertySlug ? `/properties/${propertySlug}` : '/dashboard',
      secondaryCtaLabel: propertySlug ? 'Open dashboard' : undefined,
      secondaryCtaHref: propertySlug ? '/dashboard' : undefined,
    });

    return { subject, preheader, text, html };
  }

  // 12. VIEWING OWNER ALERT
  if (type === 'viewing_owner_alert') {
    const propTitle = String(data.propertyTitle || 'Your Property');
    const ownerName = String(data.ownerName || '').trim();
    const seekerName = String(data.seekerName || 'Verified Seeker');
    const seekerPhone = String(data.seekerPhone || 'Not provided');
    const seekerEmail = String(data.seekerEmail || 'Not provided');
    const proposedDate = String(data.proposedDate || 'To be confirmed');
    const timeSlot = String(data.timeSlot || '');

    const subject = `New Viewing Request for ${propTitle} — ${proposedDate}`;
    const preheader = `${seekerName} requested a viewing on ${proposedDate}${timeSlot ? ` (${timeSlot})` : ''}.`;

    const text = [
      greeting(ownerName),
      '',
      `A verified seeker requested a free (₦0 fee) viewing for "${propTitle}":`,
      `Seeker: ${seekerName} (${seekerPhone} · ${seekerEmail})`,
      `Preferred Slot: ${proposedDate}${timeSlot ? ` · ${timeSlot}` : ''}`,
      '',
      `Confirm or reschedule from your dashboard: ${safeAppUrl('/dashboard')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'New Viewing Request',
      heading: propTitle,
      badgeText: 'CONFIRM SLOT',
      badgeTone: 'amber',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(ownerName)} a verified renter would like to tour your property. Confirm or suggest another time directly from your dashboard.
        </p>
        ${renderDetailListCard({
          caption: 'Seeker & Requested Slot',
          tone: 'forest',
          rows: [
            { label: 'Prospective Tenant', value: seekerName, emphasize: true },
            { label: 'Phone / WhatsApp', value: seekerPhone },
            { label: 'Email', value: seekerEmail },
            { label: 'Preferred Date', value: proposedDate, emphasize: true },
            ...(timeSlot ? [{ label: 'Time Window', value: timeSlot }] : []),
          ],
          footnote: 'Reminder: All MyRentNest viewings are strictly ₦0 inspection fee.',
        })}
      `,
      ctaLabel: 'Confirm Viewing in Dashboard →',
      ctaHref: '/dashboard',
    });

    return { subject, preheader, text, html };
  }

  // 13. VIEWING STATUS UPDATE
  if (type === 'viewing_status_update') {
    const propTitle = String(data.propertyTitle || 'Property Viewing');
    const status = String(data.status || 'updated');
    const seekerName = String(data.seekerName || '').trim();
    const proposedDate = String(data.proposedDate || 'To be confirmed');
    const timeSlot = String(data.timeSlot || '');
    const propertyArea = data.propertyArea ? String(data.propertyArea) : undefined;
    const note = String(data.note || '');
    const isConfirmed = status === 'confirmed' || status === 'completed';
    const statusTitle = status.charAt(0).toUpperCase() + status.slice(1);

    const subject =
      status === 'confirmed'
        ? `Viewing Confirmed (₦0 Fee): ${propTitle}`
        : status === 'completed'
        ? `Viewing Completed: ${propTitle}`
        : `Viewing Update: ${propTitle}`;
    const preheader = `${propTitle} viewing is now ${status}.${proposedDate ? ` Slot: ${proposedDate}.` : ''}`;

    const text = [
      greeting(seekerName),
      '',
      `Your viewing for "${propTitle}" has been marked as ${status}.`,
      proposedDate ? `Date / Slot: ${proposedDate}${timeSlot ? ` (${timeSlot})` : ''}` : '',
      note ? `Access / Gate Note: ${note}` : '',
      '',
      'Remember: MyRentNest viewings always carry a strict ₦0 inspection fee policy.',
      `Open your dashboard: ${safeAppUrl('/dashboard')}`,
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: isConfirmed ? 'Viewing Confirmed' : 'Schedule Update',
      heading: `${propTitle} — ${statusTitle}`,
      headingAccent: status === 'confirmed' ? 'Confirmed' : undefined,
      badgeText: isConfirmed ? '₦0 FEE CONFIRMED' : 'SCHEDULE UPDATE',
      badgeTone: isConfirmed ? 'forest' : 'amber',
      preheader,
      bodyHtml: `
        ${renderStatusStepper([
          { label: 'Requested', state: 'done' },
          {
            label: 'Confirmed',
            state:
              status === 'completed'
                ? 'done'
                : status === 'confirmed'
                ? 'active'
                : 'upcoming',
          },
          {
            label: 'Completed',
            state: status === 'completed' ? 'done' : 'upcoming',
          },
        ])}
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(seekerName)} your viewing request is now <strong>${escapeHtml(
            status
          )}</strong>.
        </p>
        ${renderViewingPassCard({
          propertyTitle: propTitle,
          location: propertyArea,
          dateLabel: proposedDate,
          timeSlot: timeSlot || undefined,
          statusLabel: isConfirmed ? 'Confirmed · ₦0 Fee' : `Status: ${statusTitle}`,
        })}
        ${
          note
            ? renderPaperNoteCard(
                'Gate & Access Instructions',
                note,
                isConfirmed ? 'forest' : 'amber'
              )
            : ''
        }
      `,
      ctaLabel: 'View Appointments in Dashboard →',
      ctaHref: '/dashboard',
    });

    return { subject, preheader, text, html };
  }

  // 14. VIEWING REMINDER
  if (type === 'viewing_reminder') {
    const propTitle = String(data.propertyTitle || 'Upcoming Viewing');
    const seekerName = String(data.seekerName || '').trim();
    const proposedDate = String(data.proposedDate || 'Tomorrow');
    const timeSlot = String(data.timeSlot || '');
    const propertyArea = data.propertyArea ? String(data.propertyArea) : undefined;

    const subject = `Viewing Reminder (₦0 Fee): ${propTitle} on ${proposedDate}`;
    const preheader = `Your free ₦0-fee tour is coming up on ${proposedDate}${timeSlot ? ` (${timeSlot})` : ''}.`;

    const text = [
      greeting(seekerName),
      '',
      `Reminder: your confirmed ₦0-fee viewing for "${propTitle}" is scheduled for ${proposedDate}${
        timeSlot ? ` (${timeSlot})` : ''
      }.`,
      'Checklist during your visit: verify prepaid power meter band, check water flow & pressure, and inspect road access.',
      'Remember: never pay gate or inspection fees.',
      `Dashboard: ${safeAppUrl('/dashboard')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Upcoming Viewing',
      heading: `Ready for your tour at ${propTitle}?`,
      badgeText: '₦0 VIEWING',
      badgeTone: 'forest',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(seekerName)} here is your upcoming viewing pass and a quick checklist to verify in person:
        </p>
        ${renderViewingPassCard({
          propertyTitle: propTitle,
          location: propertyArea,
          dateLabel: proposedDate,
          timeSlot: timeSlot || undefined,
          statusLabel: '₦0 Fee Guaranteed',
        })}
        ${renderNumberedSteps([
          {
            title: 'Confirm power & meter setup',
            body: 'Check the prepaid meter, service band, and estate generator schedule.',
          },
          {
            title: 'Test water supply & drainage',
            body: 'Run taps to verify pressure and check compound drainage and road access.',
          },
          {
            title: 'Confirm total move-in figures',
            body: 'Match annual rent, service charge, legal, and caution fees against your MyRentNest listing.',
          },
        ])}
      `,
      ctaLabel: 'Open Viewing Details →',
      ctaHref: '/dashboard',
    });

    return { subject, preheader, text, html };
  }

  // 15. LISTING AVAILABILITY CHECK
  if (type === 'listing_availability_check') {
    const propTitle = String(data.propertyTitle || 'Your Property');
    const ownerName = String(data.ownerName || '').trim();

    const subject = `Quick Check: Is "${propTitle}" still available?`;
    const preheader = 'Keep your listing status up to date after your recent viewing.';

    const text = [
      greeting(ownerName),
      '',
      `A physical viewing was recently completed for "${propTitle}".`,
      'If a tenant has taken the unit, please pause or mark it unavailable from your dashboard so seekers only tour open homes.',
      `Manage listing: ${safeAppUrl('/dashboard')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Availability Check',
      heading: `Keep "${propTitle}" up to date`,
      badgeText: 'OWNER CHECK-IN',
      badgeTone: 'neutral',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(ownerName)} a seeker recently toured <strong>${escapeHtml(
            propTitle
          )}</strong>.
        </p>
        ${renderForestBannerCard({
          eyebrow: 'Listing Accuracy',
          title: 'Still open, or already taken?',
          message:
            'Pausing rented properties saves you unnecessary calls and keeps your verified owner rating strong.',
          ctaLabel: 'Update Availability in Dashboard →',
          ctaHref: '/dashboard',
        })}
      `,
    });

    return { subject, preheader, text, html };
  }

  // 16. SAVED PROPERTY UPDATED
  if (type === 'saved_property_updated') {
    const title = String(data.title || 'Saved Property');
    const seekerName = String(data.seekerName || data.name || '').trim();
    const slug = String(data.slug || '');
    const location = data.location ? String(data.location) : undefined;
    const changeSummary = String(
      data.changeSummary || 'The owner updated pricing or availability details.'
    );
    const rentPrice = Number(data.rentPrice || 0);
    const imageUrl = data.imageUrl ? String(data.imageUrl) : undefined;

    const subject = `Saved Home Update: ${title}`;
    const preheader = changeSummary;

    const text = [
      greeting(seekerName),
      '',
      `A property you saved on MyRentNest ("${title}") has an update: ${changeSummary}`,
      rentPrice > 0 ? `Current Annual Rent: ${formatNaira(rentPrice)}` : '',
      slug ? `View property: ${safeAppUrl(`/properties/${slug}`)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'Saved Home Alert',
      heading: title,
      badgeText: 'SAVED HOME',
      badgeTone: 'amber',
      preheader,
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          ${greetingHtml(seekerName)} ${escapeHtml(changeSummary)}
        </p>
        ${
          imageUrl
            ? renderPropertyHeroCard({
                title,
                location,
                priceLabel: rentPrice > 0 ? `${formatNaira(rentPrice)} / yr` : undefined,
                imageUrl,
                metaTag: 'Saved in your shortlist · ₦0 Inspection Fee',
              })
            : ''
        }
        ${
          rentPrice > 0
            ? renderHonestReceiptCard({
                caption: 'On MyRentNest · Updated Rate',
                rows: [
                  { label: 'Annual Rent', value: formatNaira(rentPrice), highlight: true },
                  { label: 'Inspection Fee', value: '₦0 Guaranteed' },
                ],
              })
            : ''
        }
      `,
      ctaLabel: 'View Property Listing →',
      ctaHref: slug ? `/properties/${slug}` : '/properties',
    });

    return { subject, preheader, text, html };
  }

  // 17. SAVED SEARCH MATCH
  if (type === 'saved_search_match') {
    const title = String(data.title || 'New Verified Home');
    const location = String(data.location || 'Nigeria');
    const rentPrice = Number(data.rentPrice || 0);
    const slug = String(data.slug || '');
    const imageUrl = data.imageUrl ? String(data.imageUrl) : undefined;

    const subject = `New Verified Home in ${location}: ${title}`;
    const preheader = `${title} · ${formatNaira(rentPrice)}/yr in ${location} with ₦0 inspection fee.`;

    const text = [
      `A new verified listing matching your search is now live in ${location}:`,
      `${title} — ${formatNaira(rentPrice)} / year (₦0 inspection fee)`,
      slug ? `View listing: ${safeAppUrl(`/properties/${slug}`)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: 'New Verified Match',
      heading: `${title} in ${location}`,
      badgeText: '₦0 INSPECTION FEE',
      badgeTone: 'forest',
      preheader,
      bodyHtml: `
        ${renderPropertyHeroCard({
          title,
          location,
          priceLabel: `${formatNaira(rentPrice)} / yr`,
          imageUrl,
          metaTag: 'Document-Vetted · Direct Owner Rate · ₦0 Inspection Fee',
        })}
        ${renderHonestReceiptCard({
          caption: 'On MyRentNest · Just Published',
          rows: [
            { label: 'Neighborhood', value: location, mono: false },
            { label: 'Annual Rent', value: formatNaira(rentPrice), highlight: true },
            { label: 'Inspection Fee', value: '₦0 Guaranteed' },
          ],
        })}
      `,
      ctaLabel: 'Explore This Home →',
      ctaHref: slug ? `/properties/${slug}` : '/properties',
    });

    return { subject, preheader, text, html };
  }

  // 18. CONTACT UNLOCKED (Owner & Seeker variants)
  if (type === 'contact_unlocked') {
    const title = String(data.title || 'Verified Property');
    const area = String(data.area || '');
    const slug = String(data.slug || '');
    const ownerName = String(data.ownerName || 'Property Owner');
    const rentPrice = Number(data.rentPrice || 0);
    const serviceCharge = Number(data.serviceCharge || 0);
    const cautionFee = Number(data.cautionFee || 0);
    const legalFeePct = Number(data.legalFeePct || 0);
    const agencyFeePct = Number(data.agencyFeePct || 0);
    const legalFeeAmt = Math.round((rentPrice * legalFeePct) / 100);
    const agencyFeeAmt = Math.round((rentPrice * agencyFeePct) / 100);
    const itemizedTotal =
      rentPrice + serviceCharge + cautionFee + legalFeeAmt + agencyFeeAmt;
    const totalUpfront =
      serviceCharge > 0 || cautionFee > 0 || legalFeeAmt > 0 || agencyFeeAmt > 0
        ? itemizedTotal
        : Number(data.totalUpfrontEstimate || rentPrice);
    const isOwnerAlert = data.audience === 'owner';
    const imageUrl = data.imageUrl ? String(data.imageUrl) : undefined;

    const subject = isOwnerAlert
      ? `A verified seeker unlocked your contact for ${title}`
      : `Owner Contact Unlocked: ${title}`;
    const preheader = isOwnerAlert
      ? `Expect a WhatsApp or phone enquiry about ${title}.`
      : `Keep this itemized price receipt (${formatNaira(totalUpfront)} Year-1 move-in) handy while speaking with ${ownerName}.`;

    const receiptRows: Array<{ label: string; value: string; highlight?: boolean }> = [
      { label: 'Annual Rent', value: formatNaira(rentPrice) },
    ];
    if (serviceCharge > 0) {
      receiptRows.push({
        label: 'Estate Service Charge',
        value: formatNaira(serviceCharge),
      });
    }
    if (legalFeeAmt > 0) {
      receiptRows.push({
        label: `Legal & Agreement (${legalFeePct}%)`,
        value: formatNaira(legalFeeAmt),
      });
    }
    if (cautionFee > 0) {
      receiptRows.push({
        label: 'Caution Deposit (Refundable)',
        value: formatNaira(cautionFee),
      });
    }
    if (agencyFeeAmt > 0) {
      receiptRows.push({
        label: `Agency Fee (${agencyFeePct}%)`,
        value: formatNaira(agencyFeeAmt),
      });
    }
    receiptRows.push({
      label: 'Inspection Fee',
      value: '₦0 Guaranteed',
      highlight: true,
    });

    const text = isOwnerAlert
      ? `A verified seeker unlocked your direct WhatsApp/phone contact for "${title}"${
          area ? ` (${area})` : ''
        }. Please maintain your published owner rate and ₦0 inspection fee policy.`
      : [
          `You unlocked direct contact with ${ownerName} for "${title}".`,
          '',
          `Annual Rent: ${formatNaira(rentPrice)}`,
          serviceCharge > 0 ? `Estate Service Charge: ${formatNaira(serviceCharge)}` : '',
          legalFeeAmt > 0 ? `Legal & Agreement (${legalFeePct}%): ${formatNaira(legalFeeAmt)}` : '',
          cautionFee > 0 ? `Caution Deposit (Refundable): ${formatNaira(cautionFee)}` : '',
          agencyFeeAmt > 0 ? `Agency Fee (${agencyFeePct}%): ${formatNaira(agencyFeeAmt)}` : '',
          'Inspection Fee: ₦0 Guaranteed',
          `Total to Move In (Year 1): ${formatNaira(totalUpfront)}`,
          '',
          'If anyone quotes higher than this receipt or asks for viewing money, report it via Help Center.',
        ]
          .filter(Boolean)
          .join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: isOwnerAlert ? 'Seeker Lead Activity' : 'Direct Contact Unlocked',
      heading: title,
      badgeText: isOwnerAlert ? 'NEW ENQUIRY' : '₦0 INSPECTION FEE',
      badgeTone: 'forest',
      preheader,
      bodyHtml: isOwnerAlert
        ? renderForestBannerCard({
            eyebrow: 'Verified Seeker Interest',
            title: 'A seeker just unlocked your WhatsApp contact',
            message: `Expect a call or message about ${title}${
              area ? ` (${area})` : ''
            }. Remember to honour your published rate and ₦0 inspection fee policy.`,
            ctaLabel: 'Open Dashboard →',
            ctaHref: '/dashboard',
          })
        : `
          <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
            Here is your itemized price receipt for <strong>${escapeHtml(
              title
            )}</strong> while speaking with <strong>${escapeHtml(ownerName)}</strong>:
          </p>
          ${
            imageUrl
              ? renderPropertyHeroCard({
                  title,
                  location: area || undefined,
                  priceLabel: `${formatNaira(rentPrice)} / yr`,
                  imageUrl,
                  metaTag: `Direct owner contact: ${ownerName}`,
                })
              : ''
          }
          ${renderHonestReceiptCard({
            caption: 'On MyRentNest · Price Guarantee Receipt',
            rows: receiptRows,
            totalLabel: 'Total to Move In (Year 1)',
            totalValue: formatNaira(totalUpfront),
            footnote:
              'If anyone quotes higher than this receipt or asks for viewing money, report it right away via Help Center.',
          })}
        `,
      ctaLabel: isOwnerAlert ? undefined : 'Return to Property Listing →',
      ctaHref: isOwnerAlert ? undefined : slug ? `/properties/${slug}` : '/properties',
    });

    return { subject, preheader, text, html };
  }

  // 19. SUPPORT TICKET UPDATE
  if (type === 'support_ticket_update') {
    const refId = String(data.ticketId || 'MRN-SUPPORT');
    const headingText = String(data.heading || 'Support Request Received');
    const message = String(
      data.message || 'Our support team has received your request and will respond shortly.'
    );
    const subject = `[MyRentNest #${refId}] ${headingText}`;
    const preheader = message.slice(0, 120);

    const text = [
      'Hello,',
      '',
      `${headingText} (Reference: #${refId})`,
      message,
      `Help Center: ${safeAppUrl('/support')}`,
    ].join('\n');

    const html = wrapBrandedEmailShell({
      eyebrow: `Support Reference #${refId}`,
      heading: headingText,
      badgeText: 'SUPPORT DESK',
      badgeTone: 'forest',
      preheader,
      bodyHtml: renderPaperNoteCard('Reply from MyRentNest Support', message, 'forest'),
      ctaLabel: 'Open Help Center →',
      ctaHref: '/support',
    });

    return { subject, preheader, text, html };
  }

  // 20. ACCOUNT STATUS UPDATE
  const memberName = String(data.name || 'Member').trim();
  const status = String(data.status || 'active');
  const note = String(data.note || '');
  const isSuspended = status === 'suspended';

  const subject = isSuspended
    ? 'Important: Your MyRentNest account status'
    : 'Your MyRentNest account is active and verified';
  const preheader = isSuspended
    ? 'Your account is currently under compliance review.'
    : 'Your MyRentNest account is active and in good standing.';

  const text = [
    `Hi ${memberName},`,
    '',
    isSuspended
      ? 'Your MyRentNest account has been placed under compliance review and is temporarily suspended.'
      : 'Your MyRentNest account is active and in good standing.',
    note ? `Note: ${note}` : '',
    '',
    'For assistance, contact support@myrentnest.com.',
  ]
    .filter(Boolean)
    .join('\n');

  const html = wrapBrandedEmailShell({
    eyebrow: 'Account Status',
    heading: isSuspended ? 'Account Temporarily Suspended' : 'Account Active & Verified',
    badgeText: isSuspended ? 'REVIEW REQUIRED' : 'ACCOUNT ACTIVE',
    badgeTone: isSuspended ? 'alert' : 'forest',
    preheader,
    bodyHtml: isSuspended
      ? `
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.68;color:#2A2620;">
          Hi <strong>${escapeHtml(
            memberName
          )}</strong>, your MyRentNest account has been marked <strong>suspended</strong> pending a compliance review.
        </p>
        ${note ? renderPaperNoteCard('Compliance Note', note, 'alert') : ''}
      `
      : renderForestBannerCard({
          eyebrow: '✓ Verified Standing',
          title: `You’re all set, ${memberName}`,
          message:
            'Your MyRentNest account is active. You can list verified properties, unlock direct owner contacts, and book free ₦0 viewings.',
          ctaLabel: 'Open Dashboard →',
          ctaHref: '/dashboard',
        }) + (note ? renderPaperNoteCard('Verification Note', note, 'forest') : ''),
    ctaLabel: isSuspended ? 'Contact Support →' : undefined,
    ctaHref: isSuspended ? '/support' : undefined,
  });

  return { subject, preheader, text, html };
}
