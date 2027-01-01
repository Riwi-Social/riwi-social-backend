import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateAcademicGroupDto } from './dto/create-academic-group.dto.js';
import type { AssignAcademicGroupTlDto } from './dto/assign-academic-group-tl.dto.js';
import {
  ACADEMIC_GROUPS_REPOSITORY_PORT,
  type AcademicGroupListScope,
  type AcademicGroupTlsScope,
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

  async findTls(groupId: string, scope: AcademicGroupTlsScope) {
    const result = await this.repository.findTls(groupId, scope);
    if (result.kind === 'not-found') {
      throw new NotFoundException('Academic group not found.');
    }
    if (result.kind === 'forbidden') {
      throw new ForbiddenException(
        'You cannot consult assignments for this academic group.',
      );
    }
    return result.assignments;
  }

  async assignTl(groupId: string, dto: AssignAcademicGroupTlDto) {
    const result = await this.repository.assignTl(groupId, dto.tlId, dto.area);
    if (result.kind === 'group-not-found') {
      throw new NotFoundException('Academic group not found.');
    }
    if (result.kind === 'tl-not-found') {
      throw new NotFoundException('TL user not found.');
    }
    if (result.kind === 'invalid-tl') {
      throw new BadRequestException(
        'The user must be an ACTIVE TL with a tlArea.',
      );
    }
    if (result.kind === 'area-mismatch') {
      throw new BadRequestException(
        'The requested area must match the TL tlArea.',
      );
    }
    return result.assignment;
  }
}
