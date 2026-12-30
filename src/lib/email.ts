export {
  ALL_EMAIL_TEMPLATES,
  buildGoogleCalendarUrl,
  escapeHtml,
  formatNaira,
  getAppBaseUrl,
  getComplianceAlertEmail,
  isDeliverableEmailAddress,
  isValidEmailAddress,
  safeAppUrl,
} from './email/types';

export type {
  EmailDispatchPayload,
  EmailDispatchResult,
  EmailTemplateType,
  RenderedPlatformEmail,
} from './email/types';

export { buildPlatformEmail } from './email/templates';
export { sendPlatformEmail } from './email/send';
