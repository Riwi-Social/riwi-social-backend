import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';
import { Roles } from '../../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { Role } from '../../../shared/enums/domain.enums.js';
import { CohortIsolationGuard } from './cohort-isolation.guard.js';
import { ExploreUsersQueryDto } from './dto/explore-users-query.dto.js';
import { UsersExploreService } from './users-explore.service.js';

interface ExploreRequest {
  user: AuthenticatedUser;
  cohortIsolation: {
    cohortId: string | null;
    academicGroupId: string | null;
    cohortIds: string[];
    academicGroupIds: string[];
  };
}

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CohortIsolationGuard)
@Roles(Role.CODER, Role.TL, Role.ADMIN)
@Controller('users')
export class UsersExploreController {
  constructor(private readonly service: UsersExploreService) {}

  @Get('explore')
  @ApiOkResponse({ description: 'Coder directory listed successfully' })
  explore(
    @Query() query: ExploreUsersQueryDto,
    @Req() request: ExploreRequest,
  ) {
    return this.service.explore(query, {
      cohortId: request.cohortIsolation.cohortId,
      academicGroupId: request.cohortIsolation.academicGroupId,
      cohortIds: request.cohortIsolation.cohortIds,
      academicGroupIds: request.cohortIsolation.academicGroupIds,
      role: request.user.role,
      tlArea: request.user.tlArea ?? null,
    });
  }
}
