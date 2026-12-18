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
  hash: vi.fn(),
}));

describe('UsersService (HU-08)', () => {
  let service: UsersService;
  let repository: {
    findExistingEmails: ReturnType<typeof vi.fn>;
    findExistingAcademicGroupIds: ReturnType<typeof vi.fn>;
    createOne: ReturnType<typeof vi.fn>;
    createManyAtomic: ReturnType<typeof vi.fn>;
  };

  const groupId = '550e8400-e29b-41d4-a716-446655440000';

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(bcrypt.hash).mockResolvedValue('$2b$10$hashedpassword' as never);

    repository = {
      findExistingEmails: vi.fn().mockResolvedValue([]),
      findExistingAcademicGroupIds: vi.fn().mockResolvedValue([groupId]),
      createOne: vi.fn(),
      createManyAtomic: vi.fn(),
    };

    service = new UsersService(repository as unknown as UsersRepositoryPort);
  });

  describe('createUser', () => {
    it('creates a CODER with hashed password and null tlArea', async () => {
      repository.createOne.mockResolvedValue({
        id: 'user-1',
        fullName: 'Ana Gómez',
        email: 'ana@riwi.io',
        role: Role.CODER,
        tlArea: null,
        status: UserStatus.ACTIVE,
        academicGroupId: groupId,
        createdAt: new Date('2026-12-18T00:00:00.000Z'),
      });

      const result = await service.createUser({
        fullName: '  Ana Gómez ',
        email: 'ANA@RIWI.IO',
        role: Role.CODER,
        tlArea: TlArea.DEV,
        academicGroupId: groupId,
      });

      expect(bcrypt.hash).toHaveBeenCalledWith(expect.any(String), 10);
      expect(repository.createOne).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'ana@riwi.io',
          role: Role.CODER,
          tlArea: null,
          status: UserStatus.ACTIVE,
          academicGroupId: groupId,
          passwordHash: '$2b$10$hashedpassword',
        }),
      );
      expect(result.email).toBe('ana@riwi.io');
    });

    it('throws ConflictException when email already exists', async () => {
      repository.findExistingEmails.mockResolvedValue(['dup@riwi.io']);

      await expect(
        service.createUser({
          fullName: 'Dup User',
          email: 'dup@riwi.io',
          role: Role.CODER,
        }),
      ).rejects.toThrow(ConflictException);

      expect(repository.createOne).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when role is TL and tlArea is missing', async () => {
      await expect(
        service.createUser({
          fullName: 'Lead Sin Area',
          email: 'tl@riwi.io',
          role: Role.TL,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when academicGroupId does not exist', async () => {
      repository.findExistingAcademicGroupIds.mockResolvedValue([]);

      await expect(
        service.createUser({
          fullName: 'Coder Grupo Falso',
          email: 'grupo@riwi.io',
          role: Role.CODER,
          academicGroupId: groupId,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('bulkUploadCsv', () => {
    it('creates all CSV users atomically and normalizes role and tlArea case', async () => {
      const csv = [
        'fullName,email,role,tlArea,academicGroupId',
        `Coder Uno,uno@riwi.io,Coder,,${groupId}`,
        `Team Lead,tl@riwi.io,tl,dev,${groupId}`,
      ].join('\n');

      repository.createManyAtomic.mockResolvedValue([
        {
          id: 'u-1',
          fullName: 'Coder Uno',
          email: 'uno@riwi.io',
          role: Role.CODER,
          tlArea: null,
          status: UserStatus.ACTIVE,
          academicGroupId: groupId,
          createdAt: new Date(),
        },
        {
          id: 'u-2',
          fullName: 'Team Lead',
          email: 'tl@riwi.io',
          role: Role.TL,
          tlArea: TlArea.DEV,
          status: UserStatus.ACTIVE,
          academicGroupId: groupId,
          createdAt: new Date(),
        },
      ]);

      const result = await service.bulkUploadCsv(Buffer.from(csv, 'utf-8'));

      expect(result.createdCount).toBe(2);
      expect(bcrypt.hash).toHaveBeenCalledTimes(2);
      expect(repository.createManyAtomic).toHaveBeenCalledWith([
        expect.objectContaining({ role: Role.CODER, tlArea: null }),
        expect.objectContaining({ role: Role.TL, tlArea: TlArea.DEV }),
      ]);
    });

    it('throws 422 with errors[] and does not call createManyAtomic on duplicates or invalid group', async () => {
      const missingGroupId = '550e8400-e29b-41d4-a716-446655449999';
      const csv = [
        'fullName,email,role,tlArea,academicGroupId',
        `Dup CSV,dup@riwi.io,CODER,,${groupId}`,
        `Dup CSV 2,dup@riwi.io,CODER,,${groupId}`,
        `Bad Group,bad@riwi.io,CODER,,${missingGroupId}`,
      ].join('\n');

      repository.findExistingEmails.mockResolvedValue(['dup@riwi.io']);
      repository.findExistingAcademicGroupIds.mockResolvedValue([groupId]);

      let caught: unknown;
      try {
        await service.bulkUploadCsv(Buffer.from(csv, 'utf-8'));
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(UnprocessableEntityException);
      const response = (
        caught as UnprocessableEntityException
      ).getResponse() as {
        message: string;
        errors: Array<{ row: number; field: string; reason: string }>;
      };
      expect(response.errors.length).toBeGreaterThanOrEqual(2);
      expect(repository.createManyAtomic).not.toHaveBeenCalled();
    });

    it('throws 422 when CSV exceeds 200 data rows', async () => {
      const rows = ['fullName,email,role,tlArea,academicGroupId'];
      for (let i = 0; i < 201; i++) {
        rows.push(`User ${i},user${i}@riwi.io,CODER,,`);
      }

      await expect(
        service.bulkUploadCsv(Buffer.from(rows.join('\n'), 'utf-8')),
      ).rejects.toThrow(UnprocessableEntityException);
      expect(repository.createManyAtomic).not.toHaveBeenCalled();
    });
  });
});
