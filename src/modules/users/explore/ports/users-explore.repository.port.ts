export const USERS_EXPLORE_REPOSITORY_PORT = Symbol(
  'USERS_EXPLORE_REPOSITORY_PORT',
);

export interface ExploreUserRecord {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  academicGroupId: string | null;
  skills: string[];
}

export interface ExploreScope {
  cohortId: string | null;
  academicGroupId: string | null;
  cohortIds: string[];
  academicGroupIds: string[];
  role: string;
  tlArea: string | null;
}

export interface ExploreFilters {
  name?: string;
  cohortId?: string;
  groupId?: string;
  skillIds?: string[];
  page: number;
  limit: number;
}

export interface ExploreRepositoryResult {
  data: ExploreUserRecord[];
  total: number;
}

export interface UsersExploreRepositoryPort {
  explore(
    filters: ExploreFilters,
    scope: ExploreScope,
  ): Promise<ExploreRepositoryResult>;
}
