import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AcademicGroupType } from '../../../../shared/enums/domain.enums.js';
import { AcademicGroupsService } from '../academic-groups.service.js';
import type { AcademicGroupsRepositoryPort } from '../ports/academic-groups.repository.port.js';

describe('AcademicGroupsService', () => {
  let service: AcademicGroupsService;
  let repository: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      findAll: vi.fn(),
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
});
