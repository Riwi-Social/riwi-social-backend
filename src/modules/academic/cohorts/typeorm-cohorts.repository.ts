import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { Cohort } from '../entities/cohort.entity.js';
import { AcademicGroup } from '../entities/academic-group.entity.js';
import { User } from '../../users/entities/user.entity.js';
import {
  CohortPhase,
  CohortStatus,
  Role,
} from '../../../shared/enums/domain.enums.js';
import type {
  CohortRecord,
  CohortsRepositoryPort,
  CohortListScope,
  CreateCohortInput,
  GraduateCohortResult,
  UpdateCohortInput,
} from './ports/cohorts.repository.port.js';

@Injectable()
export class TypeOrmCohortsRepository implements CohortsRepositoryPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async createCohort(input: CreateCohortInput): Promise<CohortRecord> {
    const cohortRepository = this.dataSource.getRepository(Cohort);
    const cohort = cohortRepository.create({
      name: input.name,
      startDate: input.startDate,
      endDate: input.endDate,
      status: CohortStatus.ACTIVE,
      currentPhase: CohortPhase.BASIC,
    });
    const saved = await cohortRepository.save(cohort);
    return this.toRecord(saved);
  }

  async findAll(scope: CohortListScope): Promise<CohortRecord[]> {
    if (
      scope.role !== 'ADMIN' &&
      (scope.role !== 'TL' || scope.tlArea !== 'HSE')
    ) {
      if (scope.role === 'TL' && scope.tlArea) {
        const rows = await this.dataSource.query<
          {
            id: string;
            name: string;
            start_date: string;
            end_date: string;
            status: CohortStatus;
            current_phase: CohortPhase;
            created_at: Date;
          }[]
        >(
          `SELECT DISTINCT c.id, c.name, c.start_date, c.end_date,
                  c.status, c.current_phase, c.created_at
             FROM cohorts c
             JOIN academic_groups ag ON ag.cohort_id = c.id
             JOIN academic_group_tls agt ON agt.academic_group_id = ag.id
            WHERE agt.tl_id = $1
              AND agt.area = $2`,
          [scope.userId, scope.tlArea],
        );
        return rows.map((cohort) => ({
          id: cohort.id,
          name: cohort.name,
          startDate: cohort.start_date,
          endDate: cohort.end_date,
          status: cohort.status,
          currentPhase: cohort.current_phase,
          createdAt: new Date(cohort.created_at),
        }));
      }
      return [];
    }

    const cohorts = await this.dataSource.getRepository(Cohort).find({
      order: { createdAt: 'DESC' },
    });
    return cohorts.map((cohort) => this.toRecord(cohort));
  }

  async findForEdit(cohortId: string): Promise<CohortRecord | null> {
    const cohort = await this.dataSource.getRepository(Cohort).findOne({
      where: { id: cohortId },
    });
    return cohort ? this.toRecord(cohort) : null;
  }

  async updateCohort(
    cohortId: string,
    input: UpdateCohortInput,
  ): Promise<CohortRecord | null> {
    const repository = this.dataSource.getRepository(Cohort);
    const updateInput: Partial<Cohort> = {};
    if (input.name !== undefined) updateInput.name = input.name;
    if (input.startDate !== undefined) updateInput.startDate = input.startDate;
    if (input.endDate !== undefined) updateInput.endDate = input.endDate;

    const result = await repository.update(
      { id: cohortId, status: CohortStatus.ACTIVE },
      updateInput,
    );
    if (result.affected !== 1) return null;

    const updated = await repository.findOne({ where: { id: cohortId } });
    return updated ? this.toRecord(updated) : null;
  }

  async graduateCohort(
    cohortId: string,
    excludeUserIds: string[],
  ): Promise<GraduateCohortResult> {
    return this.dataSource.transaction(async (manager) => {
      const cohortRepository = manager.getRepository(Cohort);
      const cohort = await cohortRepository.findOne({
        where: { id: cohortId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!cohort) {
        return { kind: 'not-found' } as const;
      }

      if (cohort.status === CohortStatus.FINISHED) {
        return {
          kind: 'already-finished',
          cohort: this.toGraduationRecord(cohort),
        } as const;
      }

      const userRepository = manager.getRepository(User);
      if (excludeUserIds.length > 0) {
        const cohortCoders = await userRepository
          .createQueryBuilder('user')
          .innerJoin(
            AcademicGroup,
            'academic_group',
            'academic_group.id = user.academic_group_id',
          )
          .select('user.id', 'id')
          .where('academic_group.cohort_id = :cohortId', { cohortId })
          .andWhere('user.role = :coderRole', { coderRole: Role.CODER })
          .getRawMany<{ id: string }>();
        const cohortCoderIds = new Set(cohortCoders.map((coder) => coder.id));
        const invalidUserIds = [...new Set(excludeUserIds)].filter(
          (userId) => !cohortCoderIds.has(userId),
        );
        if (invalidUserIds.length > 0) {
          return {
            kind: 'invalid-exclusions',
            invalidUserIds,
          } as const;
        }
      }

      const coderQuery = userRepository
        .createQueryBuilder('user')
        .innerJoin(
          AcademicGroup,
          'academic_group',
          'academic_group.id = user.academic_group_id',
        )
        .where('academic_group.cohort_id = :cohortId', { cohortId })
        .andWhere('user.role = :coderRole', { coderRole: Role.CODER });

      if (excludeUserIds.length > 0) {
        coderQuery.andWhere('user.id NOT IN (:...excludeUserIds)', {
          excludeUserIds,
        });
      }

      const coders = await coderQuery.getMany();
      const coderIds = coders.map((coder) => coder.id);

      if (coderIds.length > 0) {
        await userRepository.update(
          { id: In(coderIds), role: Role.CODER },
          { role: Role.GRADUATE },
        );
      }

      cohort.status = CohortStatus.FINISHED;
      cohort.currentPhase = CohortPhase.GRADUATED;
      await cohortRepository.save(cohort);

      return {
        kind: 'graduated',
        cohort: this.toGraduationRecord(cohort),
        graduatedUserIds: coderIds,
      } as const;
    });
  }

  private toGraduationRecord(cohort: Cohort) {
    return {
      id: cohort.id,
      status: cohort.status,
      currentPhase: cohort.currentPhase,
    };
  }

  private toRecord(cohort: Cohort): CohortRecord {
    return {
      id: cohort.id,
      name: cohort.name,
      startDate: cohort.startDate,
      endDate: cohort.endDate,
      status: cohort.status,
      currentPhase: cohort.currentPhase,
      createdAt: cohort.createdAt,
    };
  }
}
