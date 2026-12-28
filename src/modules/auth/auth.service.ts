import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserStatus } from '../../shared/enums/domain.enums.js';
import {
  AUTH_USER_REPOSITORY_PORT,
  type AuthUserRepositoryPort,
} from './ports/auth-user.repository.port.js';
import type { LoginDto } from './dto/login.dto.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';

const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_USER_REPOSITORY_PORT)
    private readonly authUserRepo: AuthUserRepositoryPort,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.authUserRepo.findByEmailForAuth(dto.email);

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('User account is not active.');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      cohortId: user.cohortId ?? null,
      academicGroupId: user.academicGroupId ?? null,
      tlArea: user.tlArea ?? null,
      mustChangePassword: user.mustChangePassword,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      mustChangePassword: user.mustChangePassword,
      user: {
        id: user.id,
        fullName: user.fullName ?? user.email,
        email: user.email,
        role: user.role,
        status: user.status,
        cohortId: user.cohortId ?? null,
        academicGroupId: user.academicGroupId ?? null,
        tlArea: user.tlArea ?? null,
        avatarUrl: user.avatarUrl ?? null,
        mustChangePassword: user.mustChangePassword,
      },
    };
  }

  async getMe(userId: string) {
    const user = await this.authUserRepo.findByIdForAuth(userId);
    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    return {
      id: user.id,
      fullName: user.fullName ?? user.email,
      email: user.email,
      role: user.role,
      status: user.status,
      cohortId: user.cohortId ?? null,
      academicGroupId: user.academicGroupId ?? null,
      tlArea: user.tlArea ?? null,
      avatarUrl: user.avatarUrl ?? null,
      mustChangePassword: user.mustChangePassword,
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from current password.',
      );
    }

    const user = await this.authUserRepo.findByIdForAuth(userId);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('User not found.');
    }

    const isCurrentValid = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    const newPasswordHash = await bcrypt.hash(
      dto.newPassword,
      BCRYPT_SALT_ROUNDS,
    );

    await this.authUserRepo.updatePasswordHash(user.id, newPasswordHash, false);

    return {
      message: 'Password updated successfully.',
      mustChangePassword: false,
    };
  }
}
