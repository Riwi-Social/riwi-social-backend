export enum Role {
  CODER = 'CODER',
  GRADUATE = 'GRADUATE',
  TL = 'TL',
  ADMIN = 'ADMIN',
}

export enum TlArea {
  DEV = 'DEV',
  HSE = 'HSE',
  ENGLISH = 'ENGLISH',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum CohortPhase {
  BASIC = 'BASIC',
  ADVANCED = 'ADVANCED',
  GRADUATED = 'GRADUATED',
}

export enum CohortStatus {
  ACTIVE = 'ACTIVE',
  FINISHED = 'FINISHED',
}

export enum AcademicGroupType {
  CLAN = 'CLAN',
  ROUTE = 'ROUTE',
}

export enum PostScope {
  GENERAL = 'GENERAL',
  GROUP = 'GROUP',
}

export enum PostStatus {
  PUBLISHED = 'PUBLISHED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  REPORTED = 'REPORTED',
  DELETED = 'DELETED',
}

export enum ProjectType {
  INTEGRATIVE = 'INTEGRATIVE',
  GENERAL = 'GENERAL',
}

export enum ProjectVisibility {
  COHORT_PUBLIC = 'COHORT_PUBLIC',
  GROUP_ONLY = 'GROUP_ONLY',
}

export enum ProjectStatus {
  RECRUITING = 'RECRUITING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum ProjectRole {
  LEADER = 'LEADER',
  DEVELOPER = 'DEVELOPER',
}

export enum ProjectMemberStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RELEASED = 'RELEASED',
}

export enum ConversationType {
  DIRECT = 'DIRECT',
  PROJECT = 'PROJECT',
}

export enum PermissionStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  REVOKED = 'REVOKED',
}
