import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AcademicGroupType,
  TlArea,
} from '../../../../shared/enums/domain.enums.js';
import { AcademicGroupsService } from '../academic-groups.service.js';
import type { AcademicGroupsRepositoryPort } from '../ports/academic-groups.repository.port.js';

describe('AcademicGroupsService', () => {
  let service: AcademicGroupsService;
  let repository: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findTls: ReturnType<typeof vi.fn>;
    assignTl: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      findAll: vi.fn(),
      findTls: vi.fn(),
      assignTl: vi.fn(),
    };
    service = new AcademicGroupsService(
      repository as unknown as AcademicGroupsRepositoryPort,
    );
  });

  it('creates an academic group', async () => {
    repository.create.mockResolvedValue({
      kind: 'created',
      group: {
        id: 'group-1',
        cohortId: '11111111-1111-4111-8111-111111111111',
        name: 'Clan Hopper',
        type: AcademicGroupType.CLAN,
        specialty: null,
        minTeamSize: 2,
        maxTeamSize: 5,
        createdAt: new Date(),
      },
    });

    await expect(
      service.create({
        cohortId: '11111111-1111-4111-8111-111111111111',
        name: ' Clan Hopper ',
        type: AcademicGroupType.CLAN,
        specialty: null,
        minTeamSize: 2,
        maxTeamSize: 5,
      }),
    ).resolves.toMatchObject({ id: 'group-1' });
  });

  it('rejects invalid team bounds', async () => {
    await expect(
      service.create({
        cohortId: '11111111-1111-4111-8111-111111111111',
        name: 'Clan Hopper',
        type: AcademicGroupType.CLAN,
        specialty: null,
        minTeamSize: 6,
        maxTeamSize: 5,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps unknown cohort to NotFoundException', async () => {
    repository.create.mockResolvedValue({ kind: 'cohort-not-found' });

    await expect(
      service.create({
        cohortId: '11111111-1111-4111-8111-111111111111',
        name: 'Clan Hopper',
        type: AcademicGroupType.CLAN,
        specialty: null,
        minTeamSize: 2,
        maxTeamSize: 5,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns TL assignments for an existing group', async () => {
    repository.findTls.mockResolvedValue({
      kind: 'found',
      assignments: [
        {
          tlId: '22222222-2222-4222-8222-222222222222',
          fullName: 'TL DEV',
          area: TlArea.DEV,
        },
      ],
    });

    await expect(
      service.findTls('11111111-1111-4111-8111-111111111111', {
        userId: '33333333-3333-4333-8333-333333333333',
        role: 'ADMIN',
        tlArea: null,
      }),
    ).resolves.toEqual([
      {
        tlId: '22222222-2222-4222-8222-222222222222',
        fullName: 'TL DEV',
        area: TlArea.DEV,
      },
    ]);
  });

  it('maps missing group to NotFoundException', async () => {
    repository.findTls.mockResolvedValue({ kind: 'not-found' });

    await expect(
      service.findTls('11111111-1111-4111-8111-111111111111', {
        userId: '33333333-3333-4333-8333-333333333333',
        role: 'ADMIN',
        tlArea: null,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('assigns a TL to a group', async () => {
    repository.assignTl.mockResolvedValue({
      kind: 'assigned',
      assignment: {
        tlId: '22222222-2222-4222-8222-222222222222',
        fullName: 'TL DEV',
        area: TlArea.DEV,
      },
    });

    await expect(
      service.assignTl('11111111-1111-4111-8111-111111111111', {
        tlId: '22222222-2222-4222-8222-222222222222',
        area: TlArea.DEV,
      }),
    ).resolves.toEqual({
      tlId: '22222222-2222-4222-8222-222222222222',
      fullName: 'TL DEV',
      area: TlArea.DEV,
    });
  });

  it('rejects area mismatch', async () => {
    repository.assignTl.mockResolvedValue({ kind: 'area-mismatch' });

    await expect(
      service.assignTl('11111111-1111-4111-8111-111111111111', {
        tlId: '22222222-2222-4222-8222-222222222222',
        area: TlArea.HSE,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
