import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  SHOWCASE_REPOSITORY_PORT,
  type ShortlistSummary,
  type ShowcaseRepositoryPort,
} from '../ports/showcase.repository.port.js';

export interface ShowcaseRequest {
  params: { token?: string };
  shortlist?: ShortlistSummary;
}

@Injectable()
export class ShortlistTokenGuard implements CanActivate {
  constructor(
    @Inject(SHOWCASE_REPOSITORY_PORT)
    private readonly showcaseRepo: ShowcaseRepositoryPort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ShowcaseRequest>();
    const token = request.params.token?.trim();
    if (!token) {
      throw new UnauthorizedException(
        'Enlace corporativo inválido o expirado.',
      );
    }

    const shortlist = await this.showcaseRepo.findShortlistByToken(token);
    if (
      !shortlist ||
      !shortlist.isActive ||
      shortlist.expiresAt.getTime() <= Date.now()
    ) {
      throw new UnauthorizedException(
        'Enlace corporativo inválido o expirado.',
      );
    }

    request.shortlist = shortlist;
    return true;
  }
}
