import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { CohortIsolationGuard } from '../cohort-isolation.guard.js';

function contextFor(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as ExecutionContext;
}

describe('CohortIsolationGuard', () => {
  const dataSource = {
    query: async () => [],
  };
  const guard = new CohortIsolationGuard(
    dataSource as unknown as import('typeorm').DataSource,
  );

  it('allows a CODER to use their own cohort', async () => {
    const request = {
      user: {
        sub: '11111111-1111-4111-8111-111111111111',
        email: 'coder@riwi.io',
        role: 'CODER',
        status: 'ACTIVE',
        cohortId: '22222222-2222-4222-8222-222222222222',
        academicGroupId: '33333333-3333-4333-8333-333333333333',
      },
      query: {},
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request).toMatchObject({
      cohortIsolation: {
        cohortId: '22222222-2222-4222-8222-222222222222',
        academicGroupId: null,
      },
    });
  });

  it('rejects cross-cohort query access', async () => {
    const request = {
      user: {
        sub: '11111111-1111-4111-8111-111111111111',
        email: 'coder@riwi.io',
        role: 'CODER',
        status: 'ACTIVE',
        cohortId: '22222222-2222-4222-8222-222222222222',
        academicGroupId: '33333333-3333-4333-8333-333333333333',
      },
      query: { cohortId: '44444444-4444-4444-8444-444444444444' },
    };

    await expect(guard.canActivate(contextFor(request))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('allows a CODER to filter another group in the same cohort', async () => {
    const groupId = '44444444-4444-4444-8444-444444444444';
    const cohortId = '22222222-2222-4222-8222-222222222222';
    const scopedGuard = new CohortIsolationGuard({
      query: async (_sql: string, params: unknown[]) =>
        params?.[0] === groupId && params?.[1] === cohortId
          ? [{ id: groupId }]
          : [],
    } as unknown as import('typeorm').DataSource);
    const request = {
      user: {
        sub: '11111111-1111-4111-8111-111111111111',
        email: 'coder@riwi.io',
        role: 'CODER',
        status: 'ACTIVE',
        cohortId,
        academicGroupId: '33333333-3333-4333-8333-333333333333',
      },
      query: { groupId },
    };

    await expect(scopedGuard.canActivate(contextFor(request))).resolves.toBe(
      true,
    );
    expect(request).toMatchObject({
      cohortIsolation: {
        cohortId,
        academicGroupId: groupId,
      },
    });
  });

  it('allows ADMIN to choose a cohort filter', async () => {
    const request = {
      user: {
        sub: '11111111-1111-4111-8111-111111111111',
        email: 'admin@riwi.io',
        role: 'ADMIN',
        status: 'ACTIVE',
        cohortId: null,
        academicGroupId: null,
      },
      query: { cohortId: '22222222-2222-4222-8222-222222222222' },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
  });
});
