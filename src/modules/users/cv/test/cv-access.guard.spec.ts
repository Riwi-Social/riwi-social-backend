import {
  ForbiddenException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role, UserStatus } from '../../../../shared/enums/domain.enums.js';
import { CvAccessGuard } from '../cv-access.guard.js';
import type { CvDataPort, ShortlistGrant } from '../ports/cv-data.port.js';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '22222222-2222-4222-8222-222222222222';
const SECRET = 'test-secret';

describe('CvAccessGuard (RN-13)', () => {
  const jwt = new JwtService({ secret: SECRET });
  let cvData: { findShortlistGrant: ReturnType<typeof vi.fn> };
  let guard: CvAccessGuard;

  const sign = (
    sub: string,
    role: Role,
    status: UserStatus = UserStatus.ACTIVE,
  ) => jwt.signAsync({ sub, role, status, email: 'x@riwi.io' });

  const ctx = (
    targetId: string,
    opts: {
      headers?: Record<string, string>;
      query?: Record<string, string>;
    } = {},
  ): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          headers: opts.headers ?? {},
          query: opts.query ?? {},
          params: { id: targetId },
        }),
      }),
    }) as unknown as ExecutionContext;

  const bearer = async (sub: string, role: Role) => ({
    authorization: `Bearer ${await sign(sub, role)}`,
  });

  const grant = (overrides: Partial<ShortlistGrant> = {}): ShortlistGrant => ({
    isActive: true,
    expiresAt: new Date(Date.now() + 60_000),
    includesCoder: true,
    ...overrides,
  });

  beforeEach(() => {
    cvData = { findShortlistGrant: vi.fn().mockResolvedValue(null) };
    guard = new CvAccessGuard(jwt, cvData as unknown as CvDataPort);
  });

  it('lets a user download their own CV', async () => {
    const headers = await bearer(OWNER_ID, Role.CODER);
    await expect(guard.canActivate(ctx(OWNER_ID, { headers }))).resolves.toBe(
      true,
    );
  });

  it('lets a TL download another user CV', async () => {
    const headers = await bearer(OTHER_ID, Role.TL);
    await expect(guard.canActivate(ctx(OWNER_ID, { headers }))).resolves.toBe(
      true,
    );
  });

  it('lets an ADMIN download another user CV', async () => {
    const headers = await bearer(OTHER_ID, Role.ADMIN);
    await expect(guard.canActivate(ctx(OWNER_ID, { headers }))).resolves.toBe(
      true,
    );
  });

  it('accepts a live shortlist token (header) that includes the coder', async () => {
    cvData.findShortlistGrant.mockResolvedValue(grant());
    const headers = { 'x-shortlist-token': 'tok' };
    await expect(guard.canActivate(ctx(OWNER_ID, { headers }))).resolves.toBe(
      true,
    );
    expect(cvData.findShortlistGrant).toHaveBeenCalledWith('tok', OWNER_ID);
  });

  it('accepts a live shortlist token passed as query param', async () => {
    cvData.findShortlistGrant.mockResolvedValue(grant());
    await expect(
      guard.canActivate(ctx(OWNER_ID, { query: { shortlistToken: 'tok' } })),
    ).resolves.toBe(true);
  });

  it('rejects another CODER with 403', async () => {
    const headers = await bearer(OTHER_ID, Role.CODER);
    await expect(
      guard.canActivate(ctx(OWNER_ID, { headers })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('does not let a shortlist token upgrade an authenticated CODER', async () => {
    cvData.findShortlistGrant.mockResolvedValue(grant());
    const headers = {
      ...(await bearer(OTHER_ID, Role.CODER)),
      'x-shortlist-token': 'tok',
    };
    await expect(
      guard.canActivate(ctx(OWNER_ID, { headers })),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(cvData.findShortlistGrant).not.toHaveBeenCalled();
  });

  it('rejects an expired shortlist token', async () => {
    cvData.findShortlistGrant.mockResolvedValue(
      grant({ expiresAt: new Date(Date.now() - 1000) }),
    );
    await expect(
      guard.canActivate(
        ctx(OWNER_ID, { headers: { 'x-shortlist-token': 't' } }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a revoked shortlist token', async () => {
    cvData.findShortlistGrant.mockResolvedValue(grant({ isActive: false }));
    await expect(
      guard.canActivate(
        ctx(OWNER_ID, { headers: { 'x-shortlist-token': 't' } }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a shortlist token that belongs to another coder', async () => {
    cvData.findShortlistGrant.mockResolvedValue(
      grant({ includesCoder: false }),
    );
    await expect(
      guard.canActivate(
        ctx(OWNER_ID, { headers: { 'x-shortlist-token': 't' } }),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects an unknown shortlist token', async () => {
    await expect(
      guard.canActivate(
        ctx(OWNER_ID, { headers: { 'x-shortlist-token': 'nope' } }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a tampered JWT', async () => {
    const token = await sign(OWNER_ID, Role.CODER);
    const tampered = `${token.slice(0, -3)}abc`;
    await expect(
      guard.canActivate(
        ctx(OWNER_ID, { headers: { authorization: `Bearer ${tampered}` } }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a JWT signed with another secret', async () => {
    const forged = await new JwtService({ secret: 'other' }).signAsync({
      sub: OTHER_ID,
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
    });
    await expect(
      guard.canActivate(
        ctx(OWNER_ID, { headers: { authorization: `Bearer ${forged}` } }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects inactive accounts', async () => {
    const token = await sign(OWNER_ID, Role.CODER, UserStatus.INACTIVE);
    await expect(
      guard.canActivate(
        ctx(OWNER_ID, { headers: { authorization: `Bearer ${token}` } }),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects unauthenticated requests with 401', async () => {
    await expect(guard.canActivate(ctx(OWNER_ID))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
