export const CV_LANGUAGES = ['es', 'en'] as const;
export type CvLanguage = (typeof CV_LANGUAGES)[number];
export const DEFAULT_CV_LANGUAGE: CvLanguage = 'es';

export interface CvProject {
  title: string;
  description: string;
  githubRepoUrl: string | null;
  deployUrl: string | null;
  projectRole: string;
}

export interface CvBadge {
  name: string;
  description: string;
  awardedAt: Date;
}

/**
 * Data allowed to appear in a CV. Deliberately excludes email, password
 * hash, role, status and any other private field (RN-13).
 */
export interface CvProfile {
  fullName: string;
  githubUrl: string | null;
  linkedinUrl: string | null;
  bioEs: string | null;
  bioEn: string | null;
  avatarUrl: string | null;
  skills: string[];
  projects: CvProject[];
  badges: CvBadge[];
}
