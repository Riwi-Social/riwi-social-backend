import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  ShortlistTokenGuard,
  type ShowcaseRequest,
} from '../guards/shortlist-token.guard.js';
import type {
  ShortlistSummary,
  ShowcaseRepositoryPort,
} from '../ports/showcase.repository.port.js';

function makeContext(token?: string): {
  ctx: ExecutionContext;
  request: ShowcaseRequest;
} {
  const request: ShowcaseRequest = {
    params: token !== undefined ? { token } : {},
  };
  const ctx = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
  return { ctx, request };
}

function makeShortlist(
  overrides: Partial<ShortlistSummary> = {},
): ShortlistSummary {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    createdById: '22222222-2222-4222-8222-222222222222',
    companyName: 'Acme Corp',
    shareToken: 'valid-token-123',
    expiresAt: new Date(Date.now() + 3_600_000),
    isActive: true,
    ...overrides,
  };
}

describe('ShortlistTokenGuard', () => {
  it('allows active non-expired shortlist tokens and attaches shortlist summary', async () => {
    const shortlist = makeShortlist();
    const repo = {
      findShortlistByToken: vi.fn(async () => shortlist),
    } as unknown as ShowcaseRepositoryPort;

    const guard = new ShortlistTokenGuard(repo);
    const { ctx, request } = makeContext('valid-token-123');

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(request.shortlist).toEqual(shortlist);
  });

  it('rejects missing token with UnauthorizedException', async () => {
    const repo = {
      findShortlistByToken: vi.fn(),
    } as unknown as ShowcaseRepositoryPort;

    const guard = new ShortlistTokenGuard(repo);
    const { ctx } = makeContext('');

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects revoked shortlist (isActive = false)', async () => {
    const repo = {
      findShortlistByToken: vi.fn(async () =>
        makeShortlist({ isActive: false }),
      ),
    } as unknown as ShowcaseRepositoryPort;

    const guard = new ShortlistTokenGuard(repo);
    const { ctx } = makeContext('revoked-token');

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects expired shortlist (expiresAt <= NOW)', async () => {
    const repo = {
      findShortlistByToken: vi.fn(async () =>
        makeShortlist({ expiresAt: new Date(Date.now() - 10_000) }),
      ),
    } as unknown as ShowcaseRepositoryPort;

    const guard = new ShortlistTokenGuard(repo);
    const { ctx } = makeContext('expired-token');

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });
});
