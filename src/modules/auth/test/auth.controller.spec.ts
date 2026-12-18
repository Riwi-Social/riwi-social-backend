import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';
import { AuthController } from '../auth.controller.js';
import type { AuthService } from '../auth.service.js';
import type { ChangePasswordDto } from '../dto/change-password.dto.js';
import type { LoginDto } from '../dto/login.dto.js';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    login: ReturnType<typeof vi.fn>;
    getMe: ReturnType<typeof vi.fn>;
    changePassword: ReturnType<typeof vi.fn>;
  };

  const mockUser: AuthenticatedUser = {
    sub: 'user-uuid-1',
    email: 'admin@riwi.io',
    role: 'ADMIN' as AuthenticatedUser['role'],
    status: 'ACTIVE' as AuthenticatedUser['status'],
    cohortId: 'cohort-uuid-1',
    academicGroupId: 'group-uuid-1',
    tlArea: null,
    mustChangePassword: false,
  };

  beforeEach(() => {
    authService = {
      login: vi.fn(),
      getMe: vi.fn(),
      changePassword: vi.fn(),
    };

    controller = new AuthController(authService as unknown as AuthService);
  });

  it('login() delegates credentials to AuthService.login', async () => {
    const dto: LoginDto = {
      email: 'admin@riwi.io',
      password: 'Password123!',
    };
    const expectedResponse = {
      accessToken: 'jwt-token',
      mustChangePassword: false,
      user: mockUser,
    };
    authService.login.mockResolvedValue(expectedResponse);

    const result = await controller.login(dto);

    expect(authService.login).toHaveBeenCalledTimes(1);
    expect(authService.login).toHaveBeenCalledWith(dto);
    expect(result).toEqual(expectedResponse);
  });

  it('me() delegates user.sub to AuthService.getMe', async () => {
    authService.getMe.mockResolvedValue(mockUser);

    const result = await controller.me(mockUser);

    expect(authService.getMe).toHaveBeenCalledTimes(1);
    expect(authService.getMe).toHaveBeenCalledWith(mockUser.sub);
    expect(result).toEqual(mockUser);
  });

  it('changePassword() delegates user.sub and dto to AuthService.changePassword', async () => {
    const dto: ChangePasswordDto = {
      currentPassword: 'Password123!',
      newPassword: 'NewPassword456!',
    };
    const expectedResponse = {
      message: 'Password updated successfully',
      mustChangePassword: false,
    };
    authService.changePassword.mockResolvedValue(expectedResponse);

    const result = await controller.changePassword(mockUser, dto);

    expect(authService.changePassword).toHaveBeenCalledTimes(1);
    expect(authService.changePassword).toHaveBeenCalledWith(mockUser.sub, dto);
    expect(result).toEqual(expectedResponse);
  });
});
