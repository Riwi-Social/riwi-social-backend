import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CohortPhase,
  CohortStatus,
} from '../../../shared/enums/domain.enums.js';
import type { GraduateCohortDto } from './dto/graduate-cohort.dto.js';
import {
  COHORTS_REPOSITORY_PORT,
  type CohortsRepositoryPort,
} from './ports/cohorts.repository.port.js';

export interface GraduateCohortResponse {
  id: string;
  status: CohortStatus;
  currentPhase: CohortPhase;
  graduatedUserIds: string[];
}

@Injectable()
export class CohortsService {
  constructor(
    @Inject(COHORTS_REPOSITORY_PORT)
    private readonly cohortsRepository: CohortsRepositoryPort,
  ) {}

  async graduateCohort(
    cohortId: string,
    dto: GraduateCohortDto,
  ): Promise<GraduateCohortResponse> {
    const result = await this.cohortsRepository.graduateCohort(
      cohortId,
      dto.excludeUserIds ?? [],
    );

    if (result.kind === 'not-found') {
      throw new NotFoundException('Cohort not found.');
    }

    if (result.kind === 'invalid-exclusions') {
      throw new BadRequestException(
        `excludeUserIds contains users outside this cohort or not CODER: ${result.invalidUserIds.join(', ')}`,
      );
    }

    if (result.kind === 'already-finished') {
      throw new ConflictException('Cohort is already finished.');
    }

    return {
      id: result.cohort.id,
      status: result.cohort.status,
      currentPhase: result.cohort.currentPhase,
      graduatedUserIds: result.graduatedUserIds,
    };
  }
}
