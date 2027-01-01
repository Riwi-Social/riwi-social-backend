import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TlArea } from '../../../../shared/enums/domain.enums.js';
import { AcademicGroupType } from '../../../../shared/enums/domain.enums.js';
import { AcademicGroupsController } from '../academic-groups.controller.js';
import type { AcademicGroupsService } from '../academic-groups.service.js';

describe('AcademicGroupsController', () => {
  let controller: AcademicGroupsController;
  let service: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findTls: ReturnType<typeof vi.fn>;
    assignTl: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    service = {
      create: vi.fn().mockResolvedValue({ id: 'group-1' }),
      findAll: vi.fn().mockResolvedValue([]),
      findTls: vi.fn().mockResolvedValue([]),
      assignTl: vi.fn().mockResolvedValue({ tlId: 'tl-1' }),
    };
    controller = new AcademicGroupsController(
      service as unknown as AcademicGroupsService,
    );
  });

  it('delegates academic group creation', async () => {
    const dto = {
      cohortId: '11111111-1111-4111-8111-111111111111',
      name: 'Clan Hopper',
      type: AcademicGroupType.CLAN,
      specialty: null,
      minTeamSize: 2,
      maxTeamSize: 5,
    };

    await controller.create(dto);
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('delegates scoped listing', async () => {
    await controller.findAll({
      sub: '22222222-2222-4222-8222-222222222222',
      email: 'tl@riwi.io',
      role: 'TL',
      status: 'ACTIVE',
      tlArea: 'HSE',
      academicGroupId: null,
    });

    expect(service.findAll).toHaveBeenCalledWith({
      userId: '22222222-2222-4222-8222-222222222222',
      role: 'TL',
      tlArea: 'HSE',
      academicGroupId: null,
    });
  });

  it('delegates group TL assignment listing', async () => {
    await controller.findTls('11111111-1111-4111-8111-111111111111', {
      sub: '22222222-2222-4222-8222-222222222222',
      email: 'admin@riwi.io',
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    expect(service.findTls).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      {
        userId: '22222222-2222-4222-8222-222222222222',
        role: 'ADMIN',
        tlArea: null,
      },
    );
  });

  it('delegates TL assignment', async () => {
    await controller.assignTl('11111111-1111-4111-8111-111111111111', {
      tlId: '22222222-2222-4222-8222-222222222222',
      area: TlArea.DEV,
    });

    expect(service.assignTl).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      {
        tlId: '22222222-2222-4222-8222-222222222222',
        area: TlArea.DEV,
      },
    );
  });
});
