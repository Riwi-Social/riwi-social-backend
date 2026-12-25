import {
  BadRequestException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Role,
  TlArea,
  UserStatus,
} from '../../../shared/enums/domain.enums.js';
import type { UsersRepositoryPort } from '../ports/users.repository.port.js';
import { UsersService } from '../users.service.js';

vi.mock('bcrypt', () => ({
  hash: vi.fn().mockResolvedValue('hashed-password'),
}));

describe('UsersService', () => {
  let service: UsersService;
  let repository: {
    findAll: ReturnType<typeof vi.fn>;
    findExistingEmails: ReturnType<typeof vi.fn>;
    findExistingAcademicGroupIds: ReturnType<typeof vi.fn>;
    createOne: ReturnType<typeof vi.fn>;
    createManyAtomic: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    repository = {
      findAll: vi.fn().mockResolvedValue([]),
      findExistingEmails: vi.fn().mockResolvedValue([]),
      findExistingAcademicGroupIds: vi.fn().mockResolvedValue([]),
      createOne: vi.fn().mockImplementation(async (input) => ({
        id: 'user-id-1',
        ...input,
      })),
      createManyAtomic: vi.fn().mockImplementation(async (inputs) =>
        inputs.map((input: Record<string, unknown>, idx: number) => ({
          id: `user-id-${idx + 1}`,
          ...input,
        })),
      ),
    };
    service = new UsersService(repository as unknown as UsersRepositoryPort);
  });

  it('lists all users through the repository', async () => {
    await expect(service.findAll()).resolves.toEqual([]);
    expect(repository.findAll).toHaveBeenCalled();
  });

  describe('createUser', () => {
    it('should hash documentNumber with bcrypt (cost 10) and create a CODER user', async () => {
      const result = await service.createUser({
        fullName: 'Coder Uno',
        email: 'UNO@RIWI.IO',
        role: Role.CODER,
        documentNumber: ' 1045678901 ',
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('1045678901', 10);
      expect(repository.createOne).toHaveBeenCalledWith({
        fullName: 'Coder Uno',
        email: 'uno@riwi.io',
        passwordHash: 'hashed-password',
        role: Role.CODER,
        tlArea: null,
        status: UserStatus.ACTIVE,
        academicGroupId: null,
      });
      expect(result.email).toBe('uno@riwi.io');
    });

    it('should throw ConflictException if email already exists', async () => {
      repository.findExistingEmails.mockResolvedValue(['uno@riwi.io']);

      await expect(
        service.createUser({
          fullName: 'Coder Uno',
          email: 'uno@riwi.io',
          role: Role.CODER,
          documentNumber: '1045678901',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException if role is TL without tlArea', async () => {
      await expect(
        service.createUser({
          fullName: 'Team Lead',
          email: 'tl@riwi.io',
          role: Role.TL,
          documentNumber: '1098765432',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('bulkUploadCsv', () => {
    const validGroupId = '550e8400-e29b-41d4-a716-446655440000';

    it('should normalize headers/enums, hash documentNumber, and create users atomically', async () => {
      repository.findExistingAcademicGroupIds.mockResolvedValue([validGroupId]);

      const csv = [
        'full_name, email, role, document_number, tl_area, academic_group_id',
        `Coder Uno,uno@riwi.io,Coder,1045678901,,${validGroupId}`,
        `Team Lead,tl@riwi.io,tl,1098765432,dev,${validGroupId}`,
      ].join('\n');

      const result = await service.bulkUploadCsv(Buffer.from(csv, 'utf-8'));

      expect(bcrypt.hash).toHaveBeenCalledWith('1045678901', 10);
      expect(bcrypt.hash).toHaveBeenCalledWith('1098765432', 10);
      expect(repository.createManyAtomic).toHaveBeenCalledTimes(1);
      expect(result.createdCount).toBe(2);
      expect(result.users[0]).not.toHaveProperty('passwordHash');
      expect(result.users[0]).not.toHaveProperty('documentNumber');
      expect(result.users[1].tlArea).toBe(TlArea.DEV);
    });

    it('should return 422 when documentNumber header is missing', async () => {
      const csv = [
        'fullName,email,role,tlArea',
        'Coder Uno,uno@riwi.io,CODER,',
      ].join('\n');

      await expect(
        service.bulkUploadCsv(Buffer.from(csv, 'utf-8')),
      ).rejects.toThrow(UnprocessableEntityException);
      expect(repository.createManyAtomic).not.toHaveBeenCalled();
    });

    it('should return 422 with row error when documentNumber is too short', async () => {
      const csv = [
        'fullName,email,role,documentNumber',
        'Coder Uno,uno@riwi.io,CODER,123',
      ].join('\n');

      try {
        await service.bulkUploadCsv(Buffer.from(csv, 'utf-8'));
        expect.unreachable('Should have thrown UnprocessableEntityException');
      } catch (error) {
        expect(error).toBeInstanceOf(UnprocessableEntityException);
        const response = (
          error as UnprocessableEntityException
        ).getResponse() as { errors: Array<{ field: string; row: number }> };
        expect(response.errors).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ row: 2, field: 'documentNumber' }),
          ]),
        );
      }
      expect(repository.createManyAtomic).not.toHaveBeenCalled();
    });

    it('should return 422 when CSV exceeds 200 rows', async () => {
      const rows = Array.from(
        { length: 201 },
        (_, i) => `User ${i},user${i}@riwi.io,CODER,10000${i}`,
      );
      const csv = ['fullName,email,role,documentNumber', ...rows].join('\n');

      await expect(
        service.bulkUploadCsv(Buffer.from(csv, 'utf-8')),
      ).rejects.toThrow(UnprocessableEntityException);
      expect(repository.createManyAtomic).not.toHaveBeenCalled();
    });
  });
});
