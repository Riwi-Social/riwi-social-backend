import { BadRequestException } from '@nestjs/common';
import { Express } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Role,
  TlArea,
  UserStatus,
} from '../../../shared/enums/domain.enums.js';
import type { CreateUserDto } from '../dto/create-user.dto.js';
import { UsersController } from '../users.controller.js';
import type { UsersService } from '../users.service.js';

describe('UsersController (HU-08)', () => {
  let controller: UsersController;
  let usersService: {
    createUser: ReturnType<typeof vi.fn>;
    bulkUploadCsv: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    usersService = {
      createUser: vi.fn(),
      bulkUploadCsv: vi.fn(),
    };

    controller = new UsersController(usersService as unknown as UsersService);
  });

  it('create() delegates dto to UsersService.createUser', async () => {
    const dto: CreateUserDto = {
      fullName: 'Ana Gómez',
      email: 'ana@riwi.io',
      role: Role.CODER,
    };
    const expected = {
      id: 'user-1',
      ...dto,
      tlArea: null,
      status: UserStatus.ACTIVE,
      academicGroupId: null,
      createdAt: new Date(),
    };
    usersService.createUser.mockResolvedValue(expected);

    const result = await controller.create(dto);

    expect(usersService.createUser).toHaveBeenCalledWith(dto);
    expect(result).toEqual(expected);
  });

  it('bulkUpload() delegates CSV buffer to UsersService.bulkUploadCsv', async () => {
    const buffer = Buffer.from(
      'fullName,email,role\nAna,ana@riwi.io,CODER',
      'utf-8',
    );
    const file = {
      originalname: 'users.csv',
      mimetype: 'text/csv',
      buffer,
    } as Express.Multer.File;

    const expected = {
      createdCount: 1,
      users: [
        {
          id: 'user-1',
          fullName: 'Ana',
          email: 'ana@riwi.io',
          role: Role.CODER,
          tlArea: null as TlArea | null,
          status: UserStatus.ACTIVE,
          academicGroupId: null,
        },
      ],
    };
    usersService.bulkUploadCsv.mockResolvedValue(expected);

    const result = await controller.bulkUpload(file);

    expect(usersService.bulkUploadCsv).toHaveBeenCalledWith(buffer);
    expect(result).toEqual(expected);
  });

  it('bulkUpload() throws BadRequestException when file is missing', () => {
    expect(() => controller.bulkUpload(undefined)).toThrow(BadRequestException);
    expect(usersService.bulkUploadCsv).not.toHaveBeenCalled();
  });

  it('bulkUpload() throws BadRequestException when file is not a CSV', () => {
    const file = {
      originalname: 'notes.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4'),
    } as Express.Multer.File;

    expect(() => controller.bulkUpload(file)).toThrow(BadRequestException);
    expect(usersService.bulkUploadCsv).not.toHaveBeenCalled();
  });
});
