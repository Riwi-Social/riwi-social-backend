import type {
  CohortPhase,
  CohortStatus,
} from '../../../../shared/enums/domain.enums.js';

export const COHORTS_REPOSITORY_PORT = Symbol('COHORTS_REPOSITORY_PORT');

export interface CohortGraduationRecord {
  id: string;
  status: CohortStatus;
  currentPhase: CohortPhase;
}

export type GraduateCohortResult =
  | { kind: 'not-found' }
  | { kind: 'invalid-exclusions'; invalidUserIds: string[] }
  | { kind: 'already-finished'; cohort: CohortGraduationRecord }
  | {
      kind: 'graduated';
      cohort: CohortGraduationRecord;
      graduatedUserIds: string[];
    };

export interface CohortsRepositoryPort {
  graduateCohort(
    cohortId: string,
    excludeUserIds: string[],
  ): Promise<GraduateCohortResult>;
}
