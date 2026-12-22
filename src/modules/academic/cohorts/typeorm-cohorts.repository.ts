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
  CohortsRepositoryPort,
  GraduateCohortResult,
} from './ports/cohorts.repository.port.js';

@Injectable()
export class TypeOrmCohortsRepository implements CohortsRepositoryPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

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
}
