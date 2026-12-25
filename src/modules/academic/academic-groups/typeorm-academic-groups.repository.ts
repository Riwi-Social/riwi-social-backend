import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AcademicGroup } from '../entities/academic-group.entity.js';
import { Cohort } from '../entities/cohort.entity.js';
import type {
  AcademicGroupListScope,
  AcademicGroupRecord,
  AcademicGroupsRepositoryPort,
  CreateAcademicGroupInput,
  CreateAcademicGroupResult,
} from './ports/academic-groups.repository.port.js';

interface AcademicGroupRow {
  id: string;
  cohort_id: string;
  name: string;
  type: AcademicGroupRecord['type'];
  specialty: AcademicGroupRecord['specialty'];
  min_team_size: number;
  max_team_size: number;
  created_at: Date;
}

@Injectable()
export class TypeOrmAcademicGroupsRepository implements AcademicGroupsRepositoryPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async create(
    input: CreateAcademicGroupInput,
  ): Promise<CreateAcademicGroupResult> {
    if (input.maxTeamSize < input.minTeamSize) {
      return { kind: 'invalid-team-bounds' };
    }

    const cohortRepository = this.dataSource.getRepository(Cohort);
    const cohort = await cohortRepository.findOne({
      where: { id: input.cohortId },
    });
    if (!cohort) return { kind: 'cohort-not-found' };

    const repository = this.dataSource.getRepository(AcademicGroup);
    const saved = await repository.save(
      repository.create({
        cohortId: input.cohortId,
        name: input.name.trim(),
        type: input.type,
        specialty: input.specialty ?? null,
        minTeamSize: input.minTeamSize,
        maxTeamSize: input.maxTeamSize,
      }),
    );
    return { kind: 'created', group: this.toRecord(saved) };
  }

  async findAll(scope: AcademicGroupListScope): Promise<AcademicGroupRecord[]> {
    if (
      scope.role === 'ADMIN' ||
      (scope.role === 'TL' && scope.tlArea === 'HSE')
    ) {
      const rows = await this.dataSource.query<AcademicGroupRow[]>(
        `SELECT id, cohort_id, name, type, specialty,
                min_team_size, max_team_size, created_at
           FROM academic_groups
          ORDER BY created_at DESC`,
      );
      return rows.map((row) => this.toRecordRow(row));
    }

    if (scope.role === 'TL' && scope.tlArea) {
      const rows = await this.dataSource.query<AcademicGroupRow[]>(
        `SELECT ag.id, ag.cohort_id, ag.name, ag.type, ag.specialty,
                ag.min_team_size, ag.max_team_size, ag.created_at
           FROM academic_groups ag
           JOIN academic_group_tls agt ON agt.academic_group_id = ag.id
          WHERE agt.tl_id = $1 AND agt.area = $2
          ORDER BY ag.created_at DESC`,
        [scope.userId, scope.tlArea],
      );
      return rows.map((row) => this.toRecordRow(row));
    }

    if (scope.academicGroupId) {
      const rows = await this.dataSource.query<AcademicGroupRow[]>(
        `SELECT id, cohort_id, name, type, specialty,
                min_team_size, max_team_size, created_at
           FROM academic_groups
          WHERE id = $1`,
        [scope.academicGroupId],
      );
      return rows.map((row) => this.toRecordRow(row));
    }

    return [];
  }

  private toRecord(group: AcademicGroup): AcademicGroupRecord {
    return {
      id: group.id,
      cohortId: group.cohortId,
      name: group.name,
      type: group.type,
      specialty: group.specialty,
      minTeamSize: group.minTeamSize,
      maxTeamSize: group.maxTeamSize,
      createdAt: group.createdAt,
    };
  }

  private toRecordRow(row: AcademicGroupRow): AcademicGroupRecord {
    return {
      id: row.id,
      cohortId: row.cohort_id,
      name: row.name,
      type: row.type,
      specialty: row.specialty,
      minTeamSize: row.min_team_size,
      maxTeamSize: row.max_team_size,
      createdAt: new Date(row.created_at),
    };
  }
}
