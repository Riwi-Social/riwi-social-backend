export const NOTIFICATION_EVENTS = {
  DISPATCH: 'notification.dispatch',
} as const;

export interface NotificationDispatchPayload {
  recipientUserIds: string[];
  title: string;
  content: string;
  linkUrl?: string | null;
}
