import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AcademicGroup } from '../entities/academic-group.entity.js';
import { Cohort } from '../entities/cohort.entity.js';
import type { TlArea } from '../../../shared/enums/domain.enums.js';
import type {
  AcademicGroupListScope,
  AcademicGroupRecord,
  AcademicGroupTlAssignmentRecord,
  AcademicGroupTlsScope,
  AssignAcademicGroupTlResult,
  AcademicGroupsRepositoryPort,
  CreateAcademicGroupInput,
  CreateAcademicGroupResult,
  FindAcademicGroupTlsResult,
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

  async findTls(
    groupId: string,
    scope: AcademicGroupTlsScope,
  ): Promise<FindAcademicGroupTlsResult> {
    const groups = await this.dataSource.query<{ id: string }[]>(
      `SELECT id FROM academic_groups WHERE id = $1`,
      [groupId],
    );
    if (groups.length === 0) return { kind: 'not-found' };

    if (
      scope.role === 'ADMIN' ||
      (scope.role === 'TL' && scope.tlArea === 'HSE')
    ) {
      return {
        kind: 'found',
        assignments: await this.findTlsAssignments(groupId),
      };
    }

    if (
      scope.role === 'TL' &&
      (scope.tlArea === 'DEV' || scope.tlArea === 'ENGLISH')
    ) {
      const access = await this.dataSource.query<{ tl_id: string }[]>(
        `SELECT tl_id
           FROM academic_group_tls
          WHERE academic_group_id = $1
            AND tl_id = $2
            AND area = $3`,
        [groupId, scope.userId, scope.tlArea],
      );
      if (access.length === 0) return { kind: 'forbidden' };
      return {
        kind: 'found',
        assignments: await this.findTlsAssignments(groupId),
      };
    }

    return { kind: 'forbidden' };
  }

  async assignTl(
    groupId: string,
    tlId: string,
    area: TlArea,
  ): Promise<AssignAcademicGroupTlResult> {
    const groups = await this.dataSource.query<{ id: string }[]>(
      `SELECT id FROM academic_groups WHERE id = $1`,
      [groupId],
    );
    if (groups.length === 0) return { kind: 'group-not-found' };

    const users = await this.dataSource.query<
      {
        id: string;
        full_name: string;
        role: string;
        status: string;
        tl_area: TlArea | null;
      }[]
    >(
      `SELECT id, full_name, role, status, tl_area
         FROM users
        WHERE id = $1`,
      [tlId],
    );
    const user = users[0];
    if (!user) return { kind: 'tl-not-found' };
    if (
      user.role !== 'TL' ||
      user.status !== 'ACTIVE' ||
      user.tl_area === null
    ) {
      return { kind: 'invalid-tl' };
    }
    if (user.tl_area !== area) return { kind: 'area-mismatch' };

    await this.dataSource.query(
      `INSERT INTO academic_group_tls (academic_group_id, tl_id, area)
       VALUES ($1, $2, $3)
       ON CONFLICT (academic_group_id, tl_id)
       DO UPDATE SET area = EXCLUDED.area`,
      [groupId, tlId, area],
    );

    return {
      kind: 'assigned',
      assignment: {
        tlId,
        fullName: user.full_name,
        area,
      },
    };
  }

  private async findTlsAssignments(
    groupId: string,
  ): Promise<AcademicGroupTlAssignmentRecord[]> {
    const rows = await this.dataSource.query<
      { tl_id: string; full_name: string; area: TlArea }[]
    >(
      `SELECT agt.tl_id, u.full_name, agt.area
         FROM academic_group_tls agt
         JOIN users u ON u.id = agt.tl_id
        WHERE agt.academic_group_id = $1
        ORDER BY u.full_name ASC`,
      [groupId],
    );
    return rows.map((row) => ({
      tlId: row.tl_id,
      fullName: row.full_name,
      area: row.area,
    }));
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
