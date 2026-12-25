import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CohortPhase,
  CohortStatus,
} from '../../../../shared/enums/domain.enums.js';
import { CohortsService } from '../cohorts.service.js';
import type { CohortsRepositoryPort } from '../ports/cohorts.repository.port.js';

describe('CohortsService', () => {
  let service: CohortsService;
  let repository: {
    createCohort: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    graduateCohort: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repository = {
      createCohort: vi.fn(),
      findAll: vi.fn(),
      graduateCohort: vi.fn(),
    };
    service = new CohortsService(
      repository as unknown as CohortsRepositoryPort,
    );
  });

  it('returns the graduated cohort result', async () => {
    repository.graduateCohort.mockResolvedValue({
      kind: 'graduated',
      cohort: {
        id: '11111111-1111-4111-8111-111111111111',
        status: CohortStatus.FINISHED,
        currentPhase: CohortPhase.GRADUATED,
      },
      graduatedUserIds: ['22222222-2222-4222-8222-222222222222'],
    });

    await expect(
      service.graduateCohort('11111111-1111-4111-8111-111111111111', {
        excludeUserIds: ['33333333-3333-4333-8333-333333333333'],
      }),
    ).resolves.toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      status: CohortStatus.FINISHED,
      currentPhase: CohortPhase.GRADUATED,
      graduatedUserIds: ['22222222-2222-4222-8222-222222222222'],
    });

    expect(repository.graduateCohort).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      ['33333333-3333-4333-8333-333333333333'],
    );
  });

  it('creates a cohort when dates are valid', async () => {
    const cohort = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Cohort 2027',
      startDate: '2027-01-15',
      endDate: '2027-06-30',
      status: CohortStatus.ACTIVE,
      currentPhase: CohortPhase.BASIC,
      createdAt: new Date('2027-01-01T00:00:00.000Z'),
    };
    repository.createCohort.mockResolvedValue(cohort);

    await expect(
      service.createCohort({
        name: '  Cohort 2027 ',
        startDate: '2027-01-15',
        endDate: '2027-06-30',
      }),
    ).resolves.toEqual(cohort);
    expect(repository.createCohort).toHaveBeenCalledWith({
      name: 'Cohort 2027',
      startDate: '2027-01-15',
      endDate: '2027-06-30',
    });
  });

  it('rejects a cohort whose end date precedes its start date', async () => {
    await expect(
      service.createCohort({
        name: 'Cohort 2027',
        startDate: '2027-06-30',
        endDate: '2027-01-15',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lists cohorts', async () => {
    repository.findAll.mockResolvedValue([]);

    await expect(
      service.findAll({
        userId: '33333333-3333-4333-8333-333333333333',
        role: 'ADMIN',
        tlArea: null,
      }),
    ).resolves.toEqual([]);
  });

  it('throws NotFoundException when the cohort does not exist', async () => {
    repository.graduateCohort.mockResolvedValue({ kind: 'not-found' });

    await expect(
      service.graduateCohort('11111111-1111-4111-8111-111111111111', {}),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws ConflictException when the cohort is already finished', async () => {
    repository.graduateCohort.mockResolvedValue({
      kind: 'already-finished',
      cohort: {
        id: '11111111-1111-4111-8111-111111111111',
        status: CohortStatus.FINISHED,
        currentPhase: CohortPhase.GRADUATED,
      },
    });

    await expect(
      service.graduateCohort('11111111-1111-4111-8111-111111111111', {}),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('throws BadRequestException when exclusions are outside the cohort', async () => {
    repository.graduateCohort.mockResolvedValue({
      kind: 'invalid-exclusions',
      invalidUserIds: ['22222222-2222-4222-8222-222222222222'],
    });

    await expect(
      service.graduateCohort('11111111-1111-4111-8111-111111111111', {
        excludeUserIds: ['22222222-2222-4222-8222-222222222222'],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('passes an empty exclusion list when excludeUserIds is omitted', async () => {
    repository.graduateCohort.mockResolvedValue({
      kind: 'graduated',
      cohort: {
        id: '11111111-1111-4111-8111-111111111111',
        status: CohortStatus.FINISHED,
        currentPhase: CohortPhase.GRADUATED,
      },
      graduatedUserIds: [],
    });

    await service.graduateCohort('11111111-1111-4111-8111-111111111111', {});

    expect(repository.graduateCohort).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      [],
    );
  });
});
