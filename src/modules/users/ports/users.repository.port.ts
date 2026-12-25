import type {
  Role,
  TlArea,
  UserStatus,
} from '../../../shared/enums/domain.enums.js';

export const USERS_REPOSITORY_PORT = Symbol('USERS_REPOSITORY_PORT');

export interface CreateUserPersistenceInput {
  fullName: string;
  email: string;
  passwordHash: string;
  role: Role;
  tlArea: TlArea | null;
  status: UserStatus;
  academicGroupId: string | null;
}

export interface CreatedUserRecord {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  tlArea: TlArea | null;
  status: UserStatus;
  academicGroupId: string | null;
  createdAt: Date;
}

export interface UsersRepositoryPort {
  findAll(): Promise<CreatedUserRecord[]>;
  findExistingEmails(emails: string[]): Promise<string[]>;
  findExistingAcademicGroupIds(ids: string[]): Promise<string[]>;
  createOne(input: CreateUserPersistenceInput): Promise<CreatedUserRecord>;
  createManyAtomic(
    inputs: CreateUserPersistenceInput[],
  ): Promise<CreatedUserRecord[]>;
}
