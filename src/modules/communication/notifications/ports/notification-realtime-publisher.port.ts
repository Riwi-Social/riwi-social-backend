export const NOTIFICATION_REALTIME_PUBLISHER_PORT = Symbol(
  'NOTIFICATION_REALTIME_PUBLISHER_PORT',
);

export interface RealtimeNotificationPayload {
  id: string;
  title: string;
  content: string;
  linkUrl: string | null;
  createdAt: string;
}

export interface NotificationRealtimePublisherPort {
  emitToUser(userId: string, payload: RealtimeNotificationPayload): void;
}
