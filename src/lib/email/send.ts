import { buildPlatformEmail } from './templates';
import {
  EmailDispatchPayload,
  EmailDispatchResult,
  getAppBaseUrl,
  isDeliverableEmailAddress,
} from './types';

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
  const replyTo = process.env.EMAIL_REPLY_TO || 'support@myrentnest.com';
  const appUrl = getAppBaseUrl();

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
          headers: {
            'List-Unsubscribe': `<${appUrl}/profile>`,
          },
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
