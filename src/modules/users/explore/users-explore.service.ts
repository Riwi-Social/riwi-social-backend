import { Inject, Injectable } from '@nestjs/common';
import type { ExploreUsersQueryDto } from './dto/explore-users-query.dto.js';
import type { ExploreUsersResponseDto } from './dto/explore-users-response.dto.js';
import {
  USERS_EXPLORE_REPOSITORY_PORT,
  type ExploreScope,
  type UsersExploreRepositoryPort,
} from './ports/users-explore.repository.port.js';

@Injectable()
export class UsersExploreService {
  constructor(
    @Inject(USERS_EXPLORE_REPOSITORY_PORT)
    private readonly repository: UsersExploreRepositoryPort,
  ) {}

  async explore(
    query: ExploreUsersQueryDto,
    scope: ExploreScope,
  ): Promise<ExploreUsersResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const result = await this.repository.explore(
      {
        name: query.name?.trim() || undefined,
        cohortId: query.cohortId,
        groupId: query.groupId,
        skillIds: query.skillIds,
        page,
        limit,
      },
      scope,
    );
    return { data: result.data, page, limit, total: result.total };
  }
}
