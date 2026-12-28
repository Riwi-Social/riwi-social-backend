export const SHOWCASE_REPOSITORY_PORT = Symbol('SHOWCASE_REPOSITORY_PORT');

export interface ShortlistSummary {
  id: string;
  createdById: string;
  companyName: string;
  shareToken: string;
  expiresAt: Date;
  isActive: boolean;
}

export interface ShowcaseBadgeRecord {
  name: string;
  description: string;
  iconUrl: string | null;
  awardedAt: Date;
}

export interface ShowcaseProjectRecord {
  id: string;
  title: string;
  description: string;
  githubRepoUrl: string | null;
  deployUrl: string | null;
  projectRole: string;
}

export interface ShowcaseCandidateRecord {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  role: string;
  cohortName: string | null;
  academicGroupName: string | null;
  bioEs: string | null;
  bioEn: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  skills: string[];
  badges: ShowcaseBadgeRecord[];
  projects: ShowcaseProjectRecord[];
  selectedForInterview: boolean;
}

export interface SaveShowcaseSelectionsResult {
  companyName: string;
  selectedCoderIds: string[];
  notifiedAdminCount: number;
}

export interface ShowcaseRepositoryPort {
  findShortlistByToken(token: string): Promise<ShortlistSummary | null>;
  findCandidatesByShortlistId(
    shortlistId: string,
  ): Promise<ShowcaseCandidateRecord[]>;
  saveSelections(
    shortlist: ShortlistSummary,
    coderIds: string[],
  ): Promise<SaveShowcaseSelectionsResult>;
}
