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
import type { CreateCohortDto } from './dto/create-cohort.dto.js';
import type { GraduateCohortDto } from './dto/graduate-cohort.dto.js';
import type { UpdateCohortDto } from './dto/update-cohort.dto.js';
import {
  COHORTS_REPOSITORY_PORT,
  type CohortListScope,
  type CohortsRepositoryPort,
} from './ports/cohorts.repository.port.js';

export interface GraduateCohortResponse {
  id: string;
  status: CohortStatus;
  currentPhase: CohortPhase;
  graduatedUserIds: string[];
}

export interface CohortResponse {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: CohortStatus;
  currentPhase: CohortPhase;
  createdAt: Date;
}

@Injectable()
export class CohortsService {
  constructor(
    @Inject(COHORTS_REPOSITORY_PORT)
    private readonly cohortsRepository: CohortsRepositoryPort,
  ) {}

  async createCohort(dto: CreateCohortDto): Promise<CohortResponse> {
    if (dto.endDate < dto.startDate) {
      throw new BadRequestException('endDate must be on or after startDate.');
    }
    return this.cohortsRepository.createCohort({
      name: dto.name.trim(),
      startDate: dto.startDate,
      endDate: dto.endDate,
    });
  }

  async findAll(scope: CohortListScope): Promise<CohortResponse[]> {
    return this.cohortsRepository.findAll(scope);
  }

  async updateCohort(
    cohortId: string,
    dto: UpdateCohortDto,
  ): Promise<CohortResponse> {
    if (
      dto.name === undefined &&
      dto.startDate === undefined &&
      dto.endDate === undefined
    ) {
      throw new BadRequestException(
        'At least one field (name, startDate, endDate) is required.',
      );
    }

    const current = await this.cohortsRepository.findForEdit(cohortId);
    if (!current) {
      throw new NotFoundException('Cohort not found.');
    }
    if (current.status !== 'ACTIVE') {
      throw new ConflictException('Only active cohorts can be edited.');
    }

    const startDate = dto.startDate ?? current.startDate;
    const endDate = dto.endDate ?? current.endDate;
    if (endDate < startDate) {
      throw new BadRequestException('endDate must be on or after startDate.');
    }

    const updated = await this.cohortsRepository.updateCohort(cohortId, {
      name: dto.name?.trim(),
      startDate: dto.startDate,
      endDate: dto.endDate,
    });
    if (!updated) {
      throw new ConflictException('Cohort is no longer editable.');
    }
    return updated;
  }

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
