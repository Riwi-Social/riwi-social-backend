import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import type {
  AuthUserRecord,
  AuthUserRepositoryPort,
} from './ports/auth-user.repository.port.js';

@Injectable()
export class TypeOrmAuthUserRepository implements AuthUserRepositoryPort {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  private toAuthUserRecord(user: User): AuthUserRecord {
    return {
      id: user.id,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl ?? null,
      email: user.email,
      passwordHash: user.passwordHash,
      role: String(user.role),
      status: String(user.status),
      mustChangePassword: false,
      cohortId: user.academicGroup?.cohortId ?? null,
      academicGroupId: user.academicGroupId ?? null,
      tlArea: user.tlArea ? String(user.tlArea) : null,
    };
  }

  async findByEmailForAuth(email: string): Promise<AuthUserRecord | null> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.academicGroup', 'academicGroup')
      .where('LOWER(user.email) = :email', { email: normalizedEmail })
      .getOne();

    return user ? this.toAuthUserRecord(user) : null;
  }

  async findByIdForAuth(id: string): Promise<AuthUserRecord | null> {
    const user = await this.userRepo.findOne({
      where: { id },
      relations: { academicGroup: true },
    });
    return user ? this.toAuthUserRecord(user) : null;
  }

  async updatePasswordHash(
    userId: string,
    newPasswordHash: string,
    _mustChangePassword: boolean,
  ): Promise<void> {
    await this.userRepo.update(
      { id: userId },
      { passwordHash: newPasswordHash },
    );
  }
}
