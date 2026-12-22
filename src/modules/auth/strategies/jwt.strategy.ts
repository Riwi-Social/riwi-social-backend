import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';
import {
  AUTH_USER_REPOSITORY_PORT,
  type AuthUserRepositoryPort,
} from '../ports/auth-user.repository.port.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @Inject(AUTH_USER_REPOSITORY_PORT)
    private readonly authUsers: AuthUserRepositoryPort,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET ?? 'dev-secret-change-me',
    });
  }

  async validate(payload: AuthenticatedUser): Promise<AuthenticatedUser> {
    const currentUser = await this.authUsers.findByIdForAuth(payload.sub);
    if (!currentUser || currentUser.status !== 'ACTIVE') {
      throw new UnauthorizedException('Inactive or unknown user.');
    }

    return {
      sub: currentUser.id,
      email: currentUser.email,
      role: currentUser.role as AuthenticatedUser['role'],
      status: currentUser.status as AuthenticatedUser['status'],
      cohortId: currentUser.cohortId ?? null,
      academicGroupId: currentUser.academicGroupId ?? null,
      tlArea: currentUser.tlArea ?? null,
      mustChangePassword: currentUser.mustChangePassword,
    };
  }
}
