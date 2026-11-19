import {
  AppNotification,
  HouseOneStore,
  MemberRecord,
  MemberRole,
  NotificationCategory,
  NotificationPriority,
} from '@/lib/admin-store';

export interface NotifyClientInput {
  recipientEmail: string;
  recipientRole: MemberRole | 'all';
  eventType: string;
  category: NotificationCategory;
  priority?: NotificationPriority;
  title: string;
  message: string;
  href?: string;
  meta?: Record<string, string | number | undefined>;
  toast?: {
    title: string;
    message?: string;
    tone?: 'success' | 'info' | 'warning' | 'error';
    href?: string;
  };
}

/**
 * Checks whether a member allows emails for a given category.
 * Critical account moderation & security notices are always delivered.
 */
export function memberAllowsEmailCategory(
  member: Pick<
    MemberRecord,
    | 'notificationEmail'
    | 'notificationViewings'
    | 'notificationListings'
    | 'notificationSavedAlerts'
    | 'notificationLeads'
  > | undefined,
  category: 'security' | 'viewing' | 'listing' | 'saved_match' | 'lead'
): boolean {
  if (category === 'security') return true;
  if (!member) return true;
  if (member.notificationEmail === false) return false;
  if (category === 'viewing') return member.notificationViewings !== false;
  if (category === 'listing') return member.notificationListings !== false;
  if (category === 'saved_match') return member.notificationSavedAlerts !== false;
  if (category === 'lead') return member.notificationLeads !== false;
  return true;
}

/**
 * Adds a persistent in-app notification in HouseOneStore and optionally emits a UI toast.
 */
export function pushInAppNotification(input: NotifyClientInput): AppNotification {
  const saved = HouseOneStore.addNotification({
    recipientEmail: input.recipientEmail,
    recipientRole: input.recipientRole,
    eventType: input.eventType,
    category: input.category,
    priority: input.priority || 'normal',
    title: input.title,
    message: input.message,
    href: input.href,
    meta: input.meta,
  });

  if (input.toast) {
    HouseOneStore.emitToast(input.toast);
  }

  return saved;
}
