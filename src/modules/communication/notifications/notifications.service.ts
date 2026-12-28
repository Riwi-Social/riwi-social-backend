import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { ListNotificationsQueryDto } from './dto/list-notifications-query.dto.js';
import type {
  MarkAllReadResponseDto,
  NotificationItemDto,
  NotificationsListResponseDto,
} from './dto/notification-response.dto.js';
import {
  NOTIFICATION_EVENTS,
  type NotificationDispatchPayload,
} from './events/notification.events.js';
import {
  NOTIFICATION_REALTIME_PUBLISHER_PORT,
  type NotificationRealtimePublisherPort,
} from './ports/notification-realtime-publisher.port.js';
import {
  NOTIFICATION_REPOSITORY_PORT,
  type NotificationRecord,
  type NotificationsRepositoryPort,
} from './ports/notifications.repository.port.js';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @Inject(NOTIFICATION_REPOSITORY_PORT)
    private readonly notificationsRepo: NotificationsRepositoryPort,
    @Optional()
    @Inject(NOTIFICATION_REALTIME_PUBLISHER_PORT)
    private readonly realtimePublisher?: NotificationRealtimePublisherPort,
  ) {}

  async listForUser(
    userId: string,
    query: ListNotificationsQueryDto = {},
  ): Promise<NotificationsListResponseDto> {
    const [records, unreadCount] = await Promise.all([
      this.notificationsRepo.findByUser(userId, {
        unreadOnly: query.unreadOnly,
        limit: query.limit ?? 50,
      }),
      this.notificationsRepo.countUnreadByUser(userId),
    ]);

    return {
      items: records.map((record) => this.toItemDto(record)),
      unreadCount,
    };
  }

  async markAsRead(
    notificationId: string,
    actorUserId: string,
  ): Promise<NotificationItemDto> {
    const existing = await this.notificationsRepo.findById(notificationId);
    if (!existing) {
      throw new NotFoundException('Notificación no encontrada.');
    }

    if (existing.userId !== actorUserId) {
      throw new ForbiddenException(
        'No tienes permisos para actualizar esta notificación.',
      );
    }

    if (existing.isRead) {
      return this.toItemDto(existing);
    }

    const updated = await this.notificationsRepo.markAsRead(notificationId);
    return this.toItemDto(updated);
  }

  async markAllAsRead(actorUserId: string): Promise<MarkAllReadResponseDto> {
    const updatedCount =
      await this.notificationsRepo.markAllAsRead(actorUserId);
    return { updatedCount };
  }

  async dispatch(
    payload: NotificationDispatchPayload,
  ): Promise<NotificationItemDto[]> {
    const uniqueRecipientIds = [...new Set(payload.recipientUserIds)].filter(
      Boolean,
    );

    if (uniqueRecipientIds.length === 0) {
      return [];
    }

    const normalizedTitle = payload.title.trim().slice(0, 180);
    const normalizedContent = payload.content.trim();
    const normalizedLink = payload.linkUrl?.trim() || null;

    const created = await this.notificationsRepo.createMany(
      uniqueRecipientIds.map((userId) => ({
        userId,
        title: normalizedTitle,
        content: normalizedContent,
        linkUrl: normalizedLink,
      })),
    );

    for (const record of created) {
      this.realtimePublisher?.emitToUser(record.userId, {
        id: record.id,
        title: record.title,
        content: record.content,
        linkUrl: record.linkUrl,
        createdAt: record.createdAt.toISOString(),
      });
    }

    return created.map((record) => this.toItemDto(record));
  }

  @OnEvent(NOTIFICATION_EVENTS.DISPATCH, { async: true })
  async handleDispatchEvent(
    payload: NotificationDispatchPayload,
  ): Promise<void> {
    try {
      await this.dispatch(payload);
    } catch (error) {
      this.logger.error(
        `Failed to dispatch notification event "${payload.title}"`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private toItemDto(record: NotificationRecord): NotificationItemDto {
    return {
      id: record.id,
      title: record.title,
      content: record.content,
      linkUrl: record.linkUrl,
      isRead: record.isRead,
      createdAt: record.createdAt.toISOString(),
    };
  }
}
