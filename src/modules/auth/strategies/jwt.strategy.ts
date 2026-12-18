import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET ?? 'dev-secret-change-me',
    });
  }

  async validate(payload: AuthenticatedUser): Promise<AuthenticatedUser> {
    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      status: payload.status,
      cohortId: payload.cohortId ?? null,
      academicGroupId: payload.academicGroupId ?? null,
      tlArea: payload.tlArea ?? null,
      mustChangePassword: payload.mustChangePassword ?? false,
    };
  }
}
