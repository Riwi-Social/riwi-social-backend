import { describe, expect, it, vi } from 'vitest';
import { UsersExploreController } from '../users-explore.controller.js';
import type { UsersExploreService } from '../users-explore.service.js';

describe('UsersExploreController', () => {
  it('delegates explore with query and isolation scope', async () => {
    const explore = vi.fn().mockResolvedValue({
      data: [],
      page: 1,
      limit: 20,
      total: 0,
    });
    const controller = new UsersExploreController({
      explore,
    } as unknown as UsersExploreService);
    const query = {
      page: 2,
      limit: 10,
      name: 'Ana',
    };
    const request = {
      user: {
        sub: '11111111-1111-4111-8111-111111111111',
        email: 'coder@riwi.io',
        role: 'CODER',
        status: 'ACTIVE',
        cohortId: '22222222-2222-4222-8222-222222222222',
        academicGroupId: '33333333-3333-4333-8333-333333333333',
      },
      cohortIsolation: {
        cohortId: '22222222-2222-4222-8222-222222222222',
        academicGroupId: '33333333-3333-4333-8333-333333333333',
        cohortIds: ['22222222-2222-4222-8222-222222222222'],
        academicGroupIds: ['33333333-3333-4333-8333-333333333333'],
      },
    };

    await controller.explore(query, request);

    expect(explore).toHaveBeenCalledWith(query, {
      cohortId: '22222222-2222-4222-8222-222222222222',
      academicGroupId: '33333333-3333-4333-8333-333333333333',
      cohortIds: ['22222222-2222-4222-8222-222222222222'],
      academicGroupIds: ['33333333-3333-4333-8333-333333333333'],
      role: 'CODER',
      tlArea: null,
    });
  });
});
