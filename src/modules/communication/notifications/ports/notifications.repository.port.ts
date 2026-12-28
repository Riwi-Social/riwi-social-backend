export const NOTIFICATION_REPOSITORY_PORT = Symbol(
  'NOTIFICATION_REPOSITORY_PORT',
);

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  content: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: Date;
}

export interface CreateNotificationInput {
  userId: string;
  title: string;
  content: string;
  linkUrl: string | null;
}

export interface FindUserNotificationsOptions {
  unreadOnly?: boolean;
  limit?: number;
}

export interface NotificationsRepositoryPort {
  findByUser(
    userId: string,
    options?: FindUserNotificationsOptions,
  ): Promise<NotificationRecord[]>;
  countUnreadByUser(userId: string): Promise<number>;
  findById(id: string): Promise<NotificationRecord | null>;
  createMany(inputs: CreateNotificationInput[]): Promise<NotificationRecord[]>;
  markAsRead(id: string): Promise<NotificationRecord>;
  markAllAsRead(userId: string): Promise<number>;
}
