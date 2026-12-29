import { describe, expect, it, vi } from 'vitest';
import type { UsersExploreRepositoryPort } from '../ports/users-explore.repository.port.js';
import { UsersExploreService } from '../users-explore.service.js';

describe('UsersExploreService', () => {
  it('normalizes filters and returns paginated response', async () => {
    const repository = {
      explore: vi.fn().mockResolvedValue({
        data: [
          {
            id: '11111111-1111-4111-8111-111111111111',
            fullName: 'Ana',
            avatarUrl: null,
            academicGroupId: '33333333-3333-4333-8333-333333333333',
            skills: ['NestJS'],
          },
        ],
        total: 1,
      }),
    };
    const service = new UsersExploreService(
      repository as unknown as UsersExploreRepositoryPort,
    );

    await expect(
      service.explore(
        {
          page: 2,
          limit: 10,
          name: '  Ana  ',
          skillIds: ['skill-1'],
        },
        {
          cohortId: '22222222-2222-4222-8222-222222222222',
          academicGroupId: '33333333-3333-4333-8333-333333333333',
          cohortIds: [],
          academicGroupIds: [],
          role: 'CODER',
          tlArea: null,
        },
      ),
    ).resolves.toEqual({
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          fullName: 'Ana',
          avatarUrl: null,
          academicGroupId: '33333333-3333-4333-8333-333333333333',
          skills: ['NestJS'],
        },
      ],
      page: 2,
      limit: 10,
      total: 1,
    });

    expect(repository.explore).toHaveBeenCalledWith(
      {
        name: 'Ana',
        cohortId: undefined,
        groupId: undefined,
        skillIds: ['skill-1'],
        page: 2,
        limit: 10,
      },
      expect.any(Object),
    );
  });

  it('uses defaults for page and limit', async () => {
    const repository = {
      explore: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    };
    const service = new UsersExploreService(
      repository as unknown as UsersExploreRepositoryPort,
    );

    await expect(
      service.explore(
        {},
        {
          cohortId: null,
          academicGroupId: null,
          cohortIds: [],
          academicGroupIds: [],
          role: 'ADMIN',
          tlArea: null,
        },
      ),
    ).resolves.toMatchObject({ page: 1, limit: 20 });
  });
});
