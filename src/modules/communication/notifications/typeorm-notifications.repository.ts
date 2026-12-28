import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity.js';
import type {
  CreateNotificationInput,
  FindUserNotificationsOptions,
  NotificationRecord,
  NotificationsRepositoryPort,
} from './ports/notifications.repository.port.js';

@Injectable()
export class TypeOrmNotificationsRepository implements NotificationsRepositoryPort {
  constructor(
    @InjectRepository(Notification)
    private readonly repository: Repository<Notification>,
  ) {}

  findByUser(
    userId: string,
    options?: FindUserNotificationsOptions,
  ): Promise<NotificationRecord[]> {
    const where = options?.unreadOnly ? { userId, isRead: false } : { userId };

    return this.repository.find({
      where,
      order: { createdAt: 'DESC' },
      take: options?.limit ?? 50,
    });
  }

  countUnreadByUser(userId: string): Promise<number> {
    return this.repository.count({
      where: { userId, isRead: false },
    });
  }

  findById(id: string): Promise<NotificationRecord | null> {
    return this.repository.findOne({ where: { id } });
  }

  async createMany(
    inputs: CreateNotificationInput[],
  ): Promise<NotificationRecord[]> {
    if (inputs.length === 0) {
      return [];
    }

    const entities = this.repository.create(
      inputs.map((input) => ({
        userId: input.userId,
        title: input.title,
        content: input.content,
        linkUrl: input.linkUrl,
        isRead: false,
      })),
    );

    return this.repository.save(entities);
  }

  async markAsRead(id: string): Promise<NotificationRecord> {
    await this.repository.update({ id }, { isRead: true });
    const updated = await this.repository.findOneOrFail({ where: { id } });
    return updated;
  }

  async markAllAsRead(userId: string): Promise<number> {
    const result = await this.repository.update(
      { userId, isRead: false },
      { isRead: true },
    );
    return result.affected ?? 0;
  }
}
