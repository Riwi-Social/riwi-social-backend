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

export interface CohortRecord {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: CohortStatus;
  currentPhase: CohortPhase;
  createdAt: Date;
}

export interface CreateCohortInput {
  name: string;
  startDate: string;
  endDate: string;
}

export interface UpdateCohortInput {
  name?: string;
  startDate?: string;
  endDate?: string;
}

export interface CohortListScope {
  userId: string;
  role: string;
  tlArea: string | null;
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
  createCohort(input: CreateCohortInput): Promise<CohortRecord>;
  findAll(scope: CohortListScope): Promise<CohortRecord[]>;
  findForEdit(cohortId: string): Promise<CohortRecord | null>;
  updateCohort(
    cohortId: string,
    input: UpdateCohortInput,
  ): Promise<CohortRecord | null>;
  graduateCohort(
    cohortId: string,
    excludeUserIds: string[],
  ): Promise<GraduateCohortResult>;
}
