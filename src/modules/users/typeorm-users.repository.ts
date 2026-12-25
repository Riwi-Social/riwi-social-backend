import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { AcademicGroup } from '../academic/entities/academic-group.entity.js';
import { User } from './entities/user.entity.js';
import type {
  CreatedUserRecord,
  CreateUserPersistenceInput,
  UsersRepositoryPort,
} from './ports/users.repository.port.js';

@Injectable()
export class TypeOrmUsersRepository implements UsersRepositoryPort {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(AcademicGroup)
    private readonly groupRepo: Repository<AcademicGroup>,
  ) {}

  async findAll(): Promise<CreatedUserRecord[]> {
    const users = await this.userRepo.find({
      order: { createdAt: 'DESC' },
    });
    return users.map((user) => this.toRecord(user));
  }

  async findExistingEmails(emails: string[]): Promise<string[]> {
    if (emails.length === 0) return [];
    const normalized = emails.map((e) => e.trim().toLowerCase());
    const rows = await this.userRepo.find({
      where: { email: In(normalized) },
      select: { email: true },
    });
    return rows.map((r) => r.email.toLowerCase());
  }

  async findExistingAcademicGroupIds(ids: string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    const uniqueIds = [...new Set(ids)];
    const rows = await this.groupRepo.find({
      where: { id: In(uniqueIds) },
      select: { id: true },
    });
    return rows.map((r) => r.id);
  }

  async createOne(
    input: CreateUserPersistenceInput,
  ): Promise<CreatedUserRecord> {
    const entity = this.userRepo.create({
      fullName: input.fullName,
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role,
      tlArea: input.tlArea,
      status: input.status,
      academicGroupId: input.academicGroupId,
    });
    const saved = await this.userRepo.save(entity);
    return this.toRecord(saved);
  }

  async createManyAtomic(
    inputs: CreateUserPersistenceInput[],
  ): Promise<CreatedUserRecord[]> {
    return this.dataSource.transaction(async (manager) => {
      const txUserRepo = manager.getRepository(User);
      const entities = inputs.map((input) =>
        txUserRepo.create({
          fullName: input.fullName,
          email: input.email.trim().toLowerCase(),
          passwordHash: input.passwordHash,
          role: input.role,
          tlArea: input.tlArea,
          status: input.status,
          academicGroupId: input.academicGroupId,
        }),
      );
      const saved = await txUserRepo.save(entities);
      return saved.map((row) => this.toRecord(row));
    });
  }

  private toRecord(user: User): CreatedUserRecord {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      tlArea: user.tlArea,
      status: user.status,
      academicGroupId: user.academicGroupId,
      createdAt: user.createdAt,
    };
  }
}
