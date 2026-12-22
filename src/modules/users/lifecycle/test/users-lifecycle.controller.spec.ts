import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserStatus } from '../../../../shared/enums/domain.enums.js';
import { UsersLifecycleController } from '../users-lifecycle.controller.js';
import type { UsersLifecycleService } from '../users-lifecycle.service.js';

describe('UsersLifecycleController', () => {
  let controller: UsersLifecycleController;
  let lifecycleService: {
    deactivateUser: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    lifecycleService = {
      deactivateUser: vi.fn().mockResolvedValue({
        id: '11111111-1111-4111-8111-111111111111',
        status: UserStatus.INACTIVE,
        releasedMembershipCount: 2,
      }),
    };
    controller = new UsersLifecycleController(
      lifecycleService as unknown as UsersLifecycleService,
    );
  });

  it('delegates deactivation to UsersLifecycleService', async () => {
    const userId = '11111111-1111-4111-8111-111111111111';

    await controller.changeStatus(userId, { status: UserStatus.INACTIVE });

    expect(lifecycleService.deactivateUser).toHaveBeenCalledWith(userId);
  });
});
