import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type {
  ExploreFilters,
  ExploreRepositoryResult,
  ExploreScope,
  UsersExploreRepositoryPort,
} from './ports/users-explore.repository.port.js';

interface ExploreRow {
  id: string;
  full_name: string;
  avatar_url: string | null;
  academic_group_id: string | null;
  skills: string[];
}

interface CountRow {
  total: string;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/gi, 'n')
    .toLowerCase();
}

@Injectable()
export class TypeOrmUsersExploreRepository implements UsersExploreRepositoryPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async explore(
    filters: ExploreFilters,
    scope: ExploreScope,
  ): Promise<ExploreRepositoryResult> {
    const values: unknown[] = [];
    const conditions = [
      `u.role = 'CODER'`,
      `u.status = 'ACTIVE'`,
      `u.academic_group_id IS NOT NULL`,
    ];

    const add = (value: unknown) => {
      values.push(value);
      return `$${values.length}`;
    };

    let selectedCohortId: string | null = filters.cohortId ?? scope.cohortId;
    if (
      scope.role === 'ADMIN' ||
      (scope.role === 'TL' && scope.tlArea === 'HSE')
    ) {
      selectedCohortId = filters.cohortId ?? null;
    }
    if (selectedCohortId) {
      conditions.push(`ag.cohort_id = ${add(selectedCohortId)}`);
    }

    const selectedGroupId = filters.groupId ?? scope.academicGroupId ?? null;
    if (selectedGroupId) {
      conditions.push(`ag.id = ${add(selectedGroupId)}`);
    } else if (
      scope.role === 'TL' &&
      (scope.tlArea === 'DEV' || scope.tlArea === 'ENGLISH') &&
      scope.academicGroupIds.length > 0
    ) {
      conditions.push(`ag.id = ANY(${add(scope.academicGroupIds)}::uuid[])`);
    }

    if (
      scope.role === 'TL' &&
      scope.academicGroupIds.length > 0 &&
      (scope.tlArea === 'DEV' || scope.tlArea === 'ENGLISH')
    ) {
      // Scoped TLs are already validated by CohortIsolationGuard.
    } else if (
      scope.role === 'TL' &&
      (scope.tlArea === 'DEV' || scope.tlArea === 'ENGLISH')
    ) {
      conditions.push(`FALSE`);
    }

    if (filters.name) {
      conditions.push(
        `LOWER(translate(u.full_name, 'ÁÉÍÓÚÜÑáéíóúüñ', 'aeiouunaeiounn')) LIKE ${add(`%${normalizeSearchText(filters.name)}%`)}`,
      );
    }

    for (const skillId of filters.skillIds ?? []) {
      const skillParam = add(skillId);
      conditions.push(
        `EXISTS (
          SELECT 1 FROM user_skills us
          WHERE us.user_id = u.id AND us.skill_id = ${skillParam}
        )`,
      );
    }

    const where = conditions.join(' AND ');
    const countRows = await this.dataSource.query<CountRow[]>(
      `SELECT COUNT(*)::text AS total
         FROM users u
         JOIN academic_groups ag ON ag.id = u.academic_group_id
        WHERE ${where}`,
      values,
    );

    const offset = (filters.page - 1) * filters.limit;
    const offsetParam = add(offset);
    const limitParam = add(filters.limit);
    const rows = await this.dataSource.query<ExploreRow[]>(
      `SELECT u.id, u.full_name, u.avatar_url, u.academic_group_id,
              COALESCE(
                ARRAY_AGG(s.name ORDER BY s.name)
                  FILTER (WHERE s.id IS NOT NULL),
                ARRAY[]::varchar[]
              ) AS skills
         FROM users u
         JOIN academic_groups ag ON ag.id = u.academic_group_id
         LEFT JOIN user_skills us ON us.user_id = u.id
         LEFT JOIN skills s ON s.id = us.skill_id
        WHERE ${where}
        GROUP BY u.id, u.full_name, u.avatar_url, u.academic_group_id
        ORDER BY u.full_name ASC
        LIMIT ${limitParam} OFFSET ${offsetParam}`,
      values,
    );

    return {
      data: rows.map((row) => ({
        id: row.id,
        fullName: row.full_name,
        avatarUrl: row.avatar_url,
        academicGroupId: row.academic_group_id,
        skills: row.skills ?? [],
      })),
      total: Number(countRows[0]?.total ?? 0),
    };
  }
}
