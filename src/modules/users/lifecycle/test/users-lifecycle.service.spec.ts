import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserStatus } from '../../../../shared/enums/domain.enums.js';
import { LeaderConfirmationDecision } from '../dto/leader-confirmation.dto.js';
import type { UsersLifecycleRepositoryPort } from '../ports/users-lifecycle.repository.port.js';
import { UsersLifecycleService } from '../users-lifecycle.service.js';

describe('UsersLifecycleService', () => {
  let service: UsersLifecycleService;
  let repository: {
    deactivateUser: ReturnType<typeof vi.fn>;
    resolveLeaderReassignment: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repository = {
      deactivateUser: vi.fn(),
      resolveLeaderReassignment: vi.fn(),
    };
    service = new UsersLifecycleService(
      repository as unknown as UsersLifecycleRepositoryPort,
    );
  });

  it('returns the deactivated user record', async () => {
    repository.deactivateUser.mockResolvedValue({
      kind: 'deactivated',
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        status: UserStatus.INACTIVE,
        releasedMembershipCount: 2,
      },
    });

    await expect(
      service.deactivateUser('11111111-1111-4111-8111-111111111111'),
    ).resolves.toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      status: UserStatus.INACTIVE,
      releasedMembershipCount: 2,
    });
  });

  it('throws NotFoundException when the user does not exist', async () => {
    repository.deactivateUser.mockResolvedValue({ kind: 'not-found' });

    await expect(
      service.deactivateUser('11111111-1111-4111-8111-111111111111'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws ConflictException when the user is already inactive', async () => {
    repository.deactivateUser.mockResolvedValue({
      kind: 'already-inactive',
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        status: UserStatus.INACTIVE,
        releasedMembershipCount: 0,
      },
    });

    await expect(
      service.deactivateUser('11111111-1111-4111-8111-111111111111'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('resolves a leader reassignment proposal', async () => {
    repository.resolveLeaderReassignment.mockResolvedValue({
      kind: 'resolved',
      projectId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      leaderId: '22222222-2222-4222-8222-222222222222',
    });

    await expect(
      service.resolveLeaderReassignment(
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        '33333333-3333-4333-8333-333333333333',
        LeaderConfirmationDecision.CONFIRM,
      ),
    ).resolves.toEqual({
      kind: 'resolved',
      projectId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      leaderId: '22222222-2222-4222-8222-222222222222',
    });
  });

  it('requires newLeaderId when rejecting a proposal', async () => {
    await expect(
      service.resolveLeaderReassignment(
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        '33333333-3333-4333-8333-333333333333',
        LeaderConfirmationDecision.REJECT,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
