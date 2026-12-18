import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { isUUID } from 'class-validator';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';
import { Role, UserStatus } from '../../../shared/enums/domain.enums.js';
import { CV_DATA_PORT, type CvDataPort } from './ports/cv-data.port.js';

export const SHORTLIST_TOKEN_HEADER = 'x-shortlist-token';

interface CvRequest {
  headers: Record<string, string | string[] | undefined>;
  query: Record<string, unknown>;
  params: { id?: string };
  user?: AuthenticatedUser;
}

/**
 * RN-13: a CV may only be downloaded by (a) its owner, (b) a TL, (c) an ADMIN
 * or (d) a corporate caller holding a live shortlist token that includes the
 * coder. Identity always comes from the verified JWT, never from the client.
 */
@Injectable()
export class CvAccessGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(CV_DATA_PORT) private readonly cvData: CvDataPort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CvRequest>();
    const targetId = request.params.id;
    if (!targetId || !isUUID(targetId)) {
      throw new ForbiddenException('Access to this CV is not allowed.');
    }

    const bearer = this.extractBearer(request);
    if (bearer) {
      // A presented JWT always decides: a shortlist token never overrides it.
      const user = await this.verifyJwt(bearer);
      request.user = user;
      this.assertUserAccess(user, targetId);
      return true;
    }

    const shortlistToken = this.extractShortlistToken(request);
    if (!shortlistToken) {
      throw new UnauthorizedException('Authentication is required.');
    }
    await this.assertShortlistAccess(shortlistToken, targetId);
    return true;
  }

  private assertUserAccess(user: AuthenticatedUser, targetId: string): void {
    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Inactive accounts cannot access CVs.');
    }
    const isOwner = user.sub === targetId;
    const isStaff = user.role === Role.TL || user.role === Role.ADMIN;
    if (!isOwner && !isStaff) {
      throw new ForbiddenException('Access to this CV is not allowed.');
    }
  }

  private async assertShortlistAccess(
    token: string,
    coderId: string,
  ): Promise<void> {
    const grant = await this.cvData.findShortlistGrant(token, coderId);
    const isLive =
      grant !== null &&
      grant.isActive &&
      grant.expiresAt.getTime() > Date.now();
    if (!grant || !isLive) {
      throw new UnauthorizedException('Invalid or expired shortlist token.');
    }
    if (!grant.includesCoder) {
      throw new ForbiddenException('Access to this CV is not allowed.');
    }
  }

  private async verifyJwt(token: string): Promise<AuthenticatedUser> {
    try {
      const payload =
        await this.jwtService.verifyAsync<AuthenticatedUser>(token);
      if (!payload?.sub || !payload.role) {
        throw new Error('Malformed payload');
      }
      return payload;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token.');
    }
  }

  private extractBearer(request: CvRequest): string | null {
    const header = request.headers.authorization;
    if (typeof header !== 'string') return null;
    const [scheme, token] = header.split(' ');
    return scheme?.toLowerCase() === 'bearer' && token ? token : null;
  }

  private extractShortlistToken(request: CvRequest): string | null {
    const fromHeader = request.headers[SHORTLIST_TOKEN_HEADER];
    const fromQuery = request.query.shortlistToken;
    const value = typeof fromHeader === 'string' ? fromHeader : fromQuery;
    return typeof value === 'string' && value.length > 0 ? value : null;
  }
}
