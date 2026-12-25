import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '../../../shared/enums/domain.enums.js';
import { UsersController } from '../users.controller.js';
import type { UsersService } from '../users.service.js';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: {
    findAll: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
    bulkUploadCsv: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    usersService = {
      findAll: vi.fn().mockResolvedValue([]),
      createUser: vi.fn().mockResolvedValue({ id: 'user-1' }),
      bulkUploadCsv: vi.fn().mockResolvedValue({ createdCount: 1, users: [] }),
    };
    controller = new UsersController(usersService as unknown as UsersService);
  });

  it('should delegate administrative user listing to UsersService', async () => {
    await controller.findAll();
    expect(usersService.findAll).toHaveBeenCalled();
  });

  it('should delegate single user creation to UsersService with documentNumber', async () => {
    const dto = {
      fullName: 'Coder Uno',
      email: 'uno@riwi.io',
      role: Role.CODER,
      documentNumber: '1045678901',
    };

    await controller.create(dto);
    expect(usersService.createUser).toHaveBeenCalledWith(dto);
  });

  it('should throw BadRequestException if CSV file or buffer is missing', () => {
    expect(() => controller.bulkUpload(undefined)).toThrow(BadRequestException);
    expect(() =>
      controller.bulkUpload({
        originalname: 'users.csv',
      } as Express.Multer.File),
    ).toThrow(BadRequestException);
  });

  it('should delegate CSV buffer to UsersService.bulkUploadCsv', async () => {
    const buffer = Buffer.from(
      'fullName,email,role,documentNumber\nCoder Uno,uno@riwi.io,CODER,1045678901',
    );
    const file = {
      originalname: 'users.csv',
      mimetype: 'text/csv',
      buffer,
    } as Express.Multer.File;

    await controller.bulkUpload(file);
    expect(usersService.bulkUploadCsv).toHaveBeenCalledWith(buffer);
  });
});
