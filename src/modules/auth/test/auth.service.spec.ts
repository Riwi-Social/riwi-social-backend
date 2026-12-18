import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role, UserStatus } from '../../../shared/enums/domain.enums.js';
import { AuthService } from '../auth.service.js';
import type { AuthUserRepositoryPort } from '../ports/auth-user.repository.port.js';

describe('AuthService (HU-07)', () => {
  let authService: AuthService;
  let mockAuthUserRepo: AuthUserRepositoryPort;
  let mockJwtService: { signAsync: ReturnType<typeof vi.fn> };

  const baseUser = {
    id: 'user-1',
    email: 'coder@riwi.io',
    passwordHash: '',
    role: Role.CODER,
    status: UserStatus.ACTIVE,
    mustChangePassword: false,
    cohortId: null,
    academicGroupId: 'group-1',
    tlArea: null,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    baseUser.passwordHash = await bcrypt.hash('Secret123!', 10);

    mockAuthUserRepo = {
      findByEmailForAuth: vi.fn(),
      findByIdForAuth: vi.fn(),
      updatePasswordHash: vi.fn(),
    };

    mockJwtService = {
      signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
    };

    authService = new AuthService(
      mockAuthUserRepo,
      mockJwtService as unknown as JwtService,
    );
  });

  it('logs in an ACTIVE user and returns JWT and session data', async () => {
    vi.mocked(mockAuthUserRepo.findByEmailForAuth).mockResolvedValue(baseUser);

    const result = await authService.login({
      email: 'coder@riwi.io',
      password: 'Secret123!',
    });

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.user.id).toBe('user-1');
    expect(mockJwtService.signAsync).toHaveBeenCalledTimes(1);
  });

  it('rejects INACTIVE users with ForbiddenException', async () => {
    vi.mocked(mockAuthUserRepo.findByEmailForAuth).mockResolvedValue({
      ...baseUser,
      status: UserStatus.INACTIVE,
    });

    await expect(
      authService.login({
        email: 'coder@riwi.io',
        password: 'Secret123!',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects invalid credentials with UnauthorizedException', async () => {
    vi.mocked(mockAuthUserRepo.findByEmailForAuth).mockResolvedValue(baseUser);

    await expect(
      authService.login({
        email: 'coder@riwi.io',
        password: 'WrongPassword!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('updates password with bcrypt hash on changePassword', async () => {
    vi.mocked(mockAuthUserRepo.findByIdForAuth).mockResolvedValue(baseUser);

    const result = await authService.changePassword('user-1', {
      currentPassword: 'Secret123!',
      newPassword: 'NewStrongPassword456!',
    });

    expect(result.mustChangePassword).toBe(false);
    expect(mockAuthUserRepo.updatePasswordHash).toHaveBeenCalledTimes(1);
    const [, hashedArg] = vi.mocked(mockAuthUserRepo.updatePasswordHash).mock
      .calls[0]!;
    expect(hashedArg).not.toBe('NewStrongPassword456!');
    await expect(
      bcrypt.compare('NewStrongPassword456!', hashedArg),
    ).resolves.toBe(true);
  });
});
