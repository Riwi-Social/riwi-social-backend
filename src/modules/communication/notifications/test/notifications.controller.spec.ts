import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../../common/decorators/current-user.decorator.js';
import { Role, UserStatus } from '../../../../shared/enums/domain.enums.js';
import { NotificationsController } from '../notifications.controller.js';
import type { NotificationsService } from '../notifications.service.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const NOTIF_ID = '22222222-2222-4222-8222-222222222222';

const ACTOR: AuthenticatedUser = {
  sub: USER_ID,
  email: 'coder@riwi.io',
  role: Role.CODER,
  status: UserStatus.ACTIVE,
};

describe('NotificationsController', () => {
  it('delegates listing, read-one, and read-all to NotificationsService', async () => {
    const listResponse = { items: [], unreadCount: 0 };
    const itemResponse = {
      id: NOTIF_ID,
      title: 'Aviso',
      content: 'Detalle',
      linkUrl: null,
      isRead: true,
      createdAt: '2026-12-28T12:00:00.000Z',
    };
    const readAllResponse = { updatedCount: 4 };

    const listForUser = vi.fn(async () => listResponse);
    const markAsRead = vi.fn(async () => itemResponse);
    const markAllAsRead = vi.fn(async () => readAllResponse);

    const controller = new NotificationsController({
      listForUser,
      markAsRead,
      markAllAsRead,
    } as unknown as NotificationsService);

    await expect(
      controller.listNotifications(ACTOR, { unreadOnly: true, limit: 15 }),
    ).resolves.toEqual(listResponse);
    expect(listForUser).toHaveBeenCalledWith(USER_ID, {
      unreadOnly: true,
      limit: 15,
    });

    await expect(controller.markAsRead(NOTIF_ID, ACTOR)).resolves.toEqual(
      itemResponse,
    );
    expect(markAsRead).toHaveBeenCalledWith(NOTIF_ID, USER_ID);

    await expect(controller.markAllAsRead(ACTOR)).resolves.toEqual(
      readAllResponse,
    );
    expect(markAllAsRead).toHaveBeenCalledWith(USER_ID);
  });
});
