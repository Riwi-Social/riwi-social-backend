import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { NotificationsService } from '../notifications.service.js';
import type { NotificationRealtimePublisherPort } from '../ports/notification-realtime-publisher.port.js';
import type {
  NotificationRecord,
  NotificationsRepositoryPort,
} from '../ports/notifications.repository.port.js';

const USER_1 = '11111111-1111-4111-8111-111111111111';
const USER_2 = '22222222-2222-4222-8222-222222222222';
const NOTIF_ID = '33333333-3333-4333-8333-333333333333';

function makeRecord(
  overrides: Partial<NotificationRecord> = {},
): NotificationRecord {
  return {
    id: NOTIF_ID,
    userId: USER_1,
    title: 'Nuevo comunicado oficial',
    content: 'Revisa las fechas del PI',
    linkUrl: '/projects',
    isRead: false,
    createdAt: new Date('2026-12-28T12:00:00.000Z'),
    ...overrides,
  };
}

function makeDeps(seed: NotificationRecord[] = []) {
  const findByUser = vi.fn(async () => seed);
  const countUnreadByUser = vi.fn(
    async () => seed.filter((n) => !n.isRead).length,
  );
  const findById = vi.fn(
    async (id: string) => seed.find((n) => n.id === id) ?? null,
  );
  const createMany = vi.fn(
    async (
      inputs: Array<{
        userId: string;
        title: string;
        content: string;
        linkUrl: string | null;
      }>,
    ) =>
      inputs.map((input, idx) =>
        makeRecord({
          id: `00000000-0000-4000-8000-00000000000${idx + 1}`,
          userId: input.userId,
          title: input.title,
          content: input.content,
          linkUrl: input.linkUrl,
        }),
      ),
  );
  const markAsRead = vi.fn(async (id: string) => {
    const found = seed.find((n) => n.id === id) ?? makeRecord({ id });
    return { ...found, isRead: true };
  });
  const markAllAsRead = vi.fn(async () => 3);

  const repo: NotificationsRepositoryPort = {
    findByUser,
    countUnreadByUser,
    findById,
    createMany,
    markAsRead,
    markAllAsRead,
  };

  const emitToUser = vi.fn<NotificationRealtimePublisherPort['emitToUser']>();
  const publisher: NotificationRealtimePublisherPort = { emitToUser };

  return {
    service: new NotificationsService(repo, publisher),
    repo,
    publisher,
    mocks: {
      findByUser,
      countUnreadByUser,
      findById,
      createMany,
      markAsRead,
      markAllAsRead,
      emitToUser,
    },
  };
}

describe('NotificationsService', () => {
  it('lists notifications and unreadCount for the authenticated user', async () => {
    const record = makeRecord();
    const { service, mocks } = makeDeps([record]);

    const result = await service.listForUser(USER_1, {
      unreadOnly: true,
      limit: 20,
    });

    expect(mocks.findByUser).toHaveBeenCalledWith(USER_1, {
      unreadOnly: true,
      limit: 20,
    });
    expect(result.unreadCount).toBe(1);
    expect(result.items).toEqual([
      {
        id: NOTIF_ID,
        title: 'Nuevo comunicado oficial',
        content: 'Revisa las fechas del PI',
        linkUrl: '/projects',
        isRead: false,
        createdAt: '2026-12-28T12:00:00.000Z',
      },
    ]);
  });

  it('marks a notification as read when owned by actor', async () => {
    const { service, mocks } = makeDeps([makeRecord({ isRead: false })]);

    const updated = await service.markAsRead(NOTIF_ID, USER_1);

    expect(mocks.markAsRead).toHaveBeenCalledWith(NOTIF_ID);
    expect(updated.isRead).toBe(true);
  });

  it('returns idempotently without writing if already read', async () => {
    const { service, mocks } = makeDeps([makeRecord({ isRead: true })]);

    const result = await service.markAsRead(NOTIF_ID, USER_1);

    expect(mocks.markAsRead).not.toHaveBeenCalled();
    expect(result.isRead).toBe(true);
  });

  it('throws NotFoundException when notification does not exist', async () => {
    const { service } = makeDeps([]);

    await expect(service.markAsRead(NOTIF_ID, USER_1)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws ForbiddenException when another user attempts to mark notification read', async () => {
    const { service } = makeDeps([makeRecord({ userId: USER_1 })]);

    await expect(service.markAsRead(NOTIF_ID, USER_2)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('marks all unread notifications as read', async () => {
    const { service, mocks } = makeDeps();

    const result = await service.markAllAsRead(USER_1);

    expect(mocks.markAllAsRead).toHaveBeenCalledWith(USER_1);
    expect(result).toEqual({ updatedCount: 3 });
  });

  it('persists deduplicated recipients and emits NEW_NOTIFICATION per recipient', async () => {
    const { service, mocks } = makeDeps();

    const items = await service.dispatch({
      recipientUserIds: [USER_1, USER_1, USER_2],
      title: '  Equipo listo  ',
      content: 'El equipo fue cerrado para revisión.',
      linkUrl: ' /projects/1 ',
    });

    expect(mocks.createMany).toHaveBeenCalledTimes(1);
    expect(mocks.createMany.mock.calls[0]?.[0]).toHaveLength(2);
    expect(mocks.emitToUser).toHaveBeenCalledTimes(2);
    expect(mocks.emitToUser).toHaveBeenNthCalledWith(1, USER_1, {
      id: '00000000-0000-4000-8000-000000000001',
      title: 'Equipo listo',
      content: 'El equipo fue cerrado para revisión.',
      linkUrl: '/projects/1',
      createdAt: '2026-12-28T12:00:00.000Z',
    });
    expect(items).toHaveLength(2);
  });
});
