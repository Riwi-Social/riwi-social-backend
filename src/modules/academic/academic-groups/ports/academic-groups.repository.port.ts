import type {
  AcademicGroupType,
  CohortStatus,
  TlArea,
} from '../../../../shared/enums/domain.enums.js';

export const ACADEMIC_GROUPS_REPOSITORY_PORT = Symbol(
  'ACADEMIC_GROUPS_REPOSITORY_PORT',
);

export interface AcademicGroupRecord {
  id: string;
  cohortId: string;
  name: string;
  type: AcademicGroupType;
  specialty: TlArea | null;
  minTeamSize: number;
  maxTeamSize: number;
  createdAt: Date;
  cohortStatus?: CohortStatus;
}

export interface CreateAcademicGroupInput {
  cohortId: string;
  name: string;
  type: AcademicGroupType;
  specialty: TlArea | null;
  minTeamSize: number;
  maxTeamSize: number;
}

export interface AcademicGroupListScope {
  userId: string;
  role: string;
  tlArea: string | null;
  academicGroupId: string | null;
}

export interface AcademicGroupTlsScope {
  userId: string;
  role: string;
  tlArea: string | null;
}

export interface AcademicGroupTlAssignmentRecord {
  tlId: string;
  fullName: string;
  area: TlArea;
}

export type FindAcademicGroupTlsResult =
  | { kind: 'not-found' }
  | { kind: 'forbidden' }
  | {
      kind: 'found';
      assignments: AcademicGroupTlAssignmentRecord[];
    };

export type AssignAcademicGroupTlResult =
  | { kind: 'group-not-found' }
  | { kind: 'tl-not-found' }
  | { kind: 'invalid-tl' }
  | { kind: 'area-mismatch' }
  | { kind: 'assigned'; assignment: AcademicGroupTlAssignmentRecord };

export type CreateAcademicGroupResult =
  | { kind: 'cohort-not-found' }
  | { kind: 'invalid-team-bounds' }
  | { kind: 'created'; group: AcademicGroupRecord };

export interface AcademicGroupsRepositoryPort {
  create(input: CreateAcademicGroupInput): Promise<CreateAcademicGroupResult>;
  findAll(scope: AcademicGroupListScope): Promise<AcademicGroupRecord[]>;
  findTls(
    groupId: string,
    scope: AcademicGroupTlsScope,
  ): Promise<FindAcademicGroupTlsResult>;
  assignTl(
    groupId: string,
    tlId: string,
    area: TlArea,
  ): Promise<AssignAcademicGroupTlResult>;
}
