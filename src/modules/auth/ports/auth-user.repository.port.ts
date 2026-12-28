export const AUTH_USER_REPOSITORY_PORT = Symbol('AUTH_USER_REPOSITORY_PORT');

export interface AuthUserRecord {
  id: string;
  fullName?: string;
  avatarUrl?: string | null;
  email: string;
  passwordHash: string;
  role: string;
  status: string;
  mustChangePassword: boolean;
  cohortId?: string | null;
  academicGroupId?: string | null;
  tlArea?: string | null;
}

export interface AuthUserRepositoryPort {
  findByEmailForAuth(email: string): Promise<AuthUserRecord | null>;
  findByIdForAuth(id: string): Promise<AuthUserRecord | null>;
  updatePasswordHash(
    userId: string,
    newPasswordHash: string,
    mustChangePassword: boolean,
  ): Promise<void>;
}
