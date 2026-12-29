import { describe, expect, it, vi } from 'vitest';
import { TypeOrmUsersExploreRepository } from '../typeorm-users-explore.repository.js';

describe('TypeOrmUsersExploreRepository', () => {
  it('maps rows and total count', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([{ total: '1' }])
      .mockResolvedValueOnce([
        {
          id: '11111111-1111-4111-8111-111111111111',
          full_name: 'Ana',
          avatar_url: null,
          academic_group_id: '33333333-3333-4333-8333-333333333333',
          skills: ['NestJS'],
        },
      ]);
    const repository = new TypeOrmUsersExploreRepository({
      query,
    } as unknown as import('typeorm').DataSource);

    const result = await repository.explore(
      { page: 2, limit: 10, name: 'Ana' },
      {
        cohortId: '22222222-2222-4222-8222-222222222222',
        academicGroupId: '33333333-3333-4333-8333-333333333333',
        cohortIds: [],
        academicGroupIds: [],
        role: 'CODER',
        tlArea: null,
      },
    );

    expect(result).toEqual({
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
    });
  });

  it('uses assigned group scope for scoped TL', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([{ total: '0' }])
      .mockResolvedValueOnce([]);
    const repository = new TypeOrmUsersExploreRepository({
      query,
    } as unknown as import('typeorm').DataSource);

    await repository.explore(
      { page: 1, limit: 20 },
      {
        cohortId: null,
        academicGroupId: null,
        cohortIds: ['22222222-2222-4222-8222-222222222222'],
        academicGroupIds: ['33333333-3333-4333-8333-333333333333'],
        role: 'TL',
        tlArea: 'DEV',
      },
    );

    const rowsSql = query.mock.calls[1]?.[0] as string;
    expect(rowsSql).toContain('ANY(');
    expect(query.mock.calls[1]?.[1]?.[0]).toContain(
      '33333333-3333-4333-8333-333333333333',
    );
  });

  it('does not add cohort/group scope for ADMIN', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([{ total: '0' }])
      .mockResolvedValueOnce([]);
    const repository = new TypeOrmUsersExploreRepository({
      query,
    } as unknown as import('typeorm').DataSource);

    await repository.explore(
      { page: 1, limit: 20 },
      {
        cohortId: null,
        academicGroupId: null,
        cohortIds: [],
        academicGroupIds: [],
        role: 'ADMIN',
        tlArea: null,
      },
    );

    const countSql = query.mock.calls[0]?.[0] as string;
    expect(countSql).not.toContain('ag.cohort_id =');
    expect(countSql).not.toContain('ag.id = ANY');
    expect(countSql).not.toContain('ag.id = $');
  });
});
