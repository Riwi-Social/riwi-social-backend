import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';

interface ExploreRequest {
  user?: AuthenticatedUser;
  query: {
    cohortId?: string;
    groupId?: string;
  };
  cohortIsolation?: {
    cohortId: string | null;
    academicGroupId: string | null;
    cohortIds: string[];
    academicGroupIds: string[];
  };
}

@Injectable()
export class CohortIsolationGuard implements CanActivate {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ExploreRequest>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Authentication is required.');
    }

    if (user.role === 'ADMIN') {
      request.cohortIsolation = {
        cohortId: request.query.cohortId ?? null,
        academicGroupId: request.query.groupId ?? null,
        cohortIds: [],
        academicGroupIds: [],
      };
      return true;
    }

    if (user.role === 'TL' && user.tlArea === 'HSE') {
      request.cohortIsolation = {
        cohortId: request.query.cohortId ?? null,
        academicGroupId: request.query.groupId ?? null,
        cohortIds: [],
        academicGroupIds: [],
      };
      return true;
    }

    if (
      user.role === 'TL' &&
      (user.tlArea === 'DEV' || user.tlArea === 'ENGLISH')
    ) {
      const assignments = await this.dataSource.query<
        { cohort_id: string; academic_group_id: string }[]
      >(
        `SELECT ag.cohort_id, agt.academic_group_id
           FROM academic_group_tls agt
           JOIN academic_groups ag ON ag.id = agt.academic_group_id
          WHERE agt.tl_id = $1
            AND agt.area = $2`,
        [user.sub, user.tlArea],
      );
      const cohortIds = [...new Set(assignments.map((row) => row.cohort_id))];
      const academicGroupIds = [
        ...new Set(assignments.map((row) => row.academic_group_id)),
      ];

      if (
        request.query.cohortId &&
        !cohortIds.includes(request.query.cohortId)
      ) {
        throw new ForbiddenException(
          'You cannot explore users outside your assigned cohorts.',
        );
      }
      if (
        request.query.groupId &&
        !academicGroupIds.includes(request.query.groupId)
      ) {
        throw new ForbiddenException(
          'You cannot explore users outside your assigned academic groups.',
        );
      }

      request.cohortIsolation = {
        cohortId: request.query.cohortId ?? null,
        academicGroupId: request.query.groupId ?? null,
        cohortIds,
        academicGroupIds,
      };
      return true;
    }

    if (request.query.cohortId && request.query.cohortId !== user.cohortId) {
      throw new ForbiddenException(
        'You cannot explore users outside your cohort.',
      );
    }

    if (!user.cohortId) {
      throw new ForbiddenException('No cohort is assigned to this user.');
    }

    if (request.query.groupId) {
      const groups = await this.dataSource.query<{ id: string }[]>(
        `SELECT id
           FROM academic_groups
          WHERE id = $1 AND cohort_id = $2`,
        [request.query.groupId, user.cohortId],
      );
      if (groups.length === 0) {
        throw new ForbiddenException(
          'You cannot explore users outside your cohort.',
        );
      }
    }

    request.cohortIsolation = {
      cohortId: user.cohortId,
      academicGroupId: request.query.groupId ?? null,
      cohortIds: [user.cohortId],
      academicGroupIds: [],
    };
    return true;
  }
}
