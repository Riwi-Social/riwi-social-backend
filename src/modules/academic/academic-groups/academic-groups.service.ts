import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateAcademicGroupDto } from './dto/create-academic-group.dto.js';
import {
  ACADEMIC_GROUPS_REPOSITORY_PORT,
  type AcademicGroupListScope,
  type AcademicGroupsRepositoryPort,
} from './ports/academic-groups.repository.port.js';

@Injectable()
export class AcademicGroupsService {
  constructor(
    @Inject(ACADEMIC_GROUPS_REPOSITORY_PORT)
    private readonly repository: AcademicGroupsRepositoryPort,
  ) {}

  async create(dto: CreateAcademicGroupDto) {
    if (dto.maxTeamSize < dto.minTeamSize) {
      throw new BadRequestException(
        'maxTeamSize must be greater than or equal to minTeamSize.',
      );
    }

    const result = await this.repository.create({
      cohortId: dto.cohortId,
      name: dto.name.trim(),
      type: dto.type,
      specialty: dto.specialty ?? null,
      minTeamSize: dto.minTeamSize,
      maxTeamSize: dto.maxTeamSize,
    });

    if (result.kind === 'cohort-not-found') {
      throw new NotFoundException('Cohort not found.');
    }
    if (result.kind === 'invalid-team-bounds') {
      throw new BadRequestException(
        'maxTeamSize must be greater than or equal to minTeamSize.',
      );
    }
    return result.group;
  }

  findAll(scope: AcademicGroupListScope) {
    return this.repository.findAll(scope);
  }
}
