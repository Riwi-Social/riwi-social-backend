import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { EventsGateway } from './gateway/events.gateway.js';
import { Notification } from './notifications/entities/notification.entity.js';
import { NotificationsController } from './notifications/notifications.controller.js';
import { NotificationsService } from './notifications/notifications.service.js';
import { NOTIFICATION_REALTIME_PUBLISHER_PORT } from './notifications/ports/notification-realtime-publisher.port.js';
import { NOTIFICATION_REPOSITORY_PORT } from './notifications/ports/notifications.repository.port.js';
import { TypeOrmNotificationsRepository } from './notifications/typeorm-notifications.repository.js';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Notification])],
  controllers: [NotificationsController],
  providers: [
    EventsGateway,
    NotificationsService,
    TypeOrmNotificationsRepository,
    {
      provide: NOTIFICATION_REPOSITORY_PORT,
      useExisting: TypeOrmNotificationsRepository,
    },
    {
      provide: NOTIFICATION_REALTIME_PUBLISHER_PORT,
      useExisting: EventsGateway,
    },
  ],
  exports: [
    EventsGateway,
    NotificationsService,
    NOTIFICATION_REPOSITORY_PORT,
    NOTIFICATION_REALTIME_PUBLISHER_PORT,
  ],
})
export class CommunicationModule {}
