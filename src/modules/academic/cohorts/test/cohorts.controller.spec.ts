import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CohortPhase,
  CohortStatus,
} from '../../../../shared/enums/domain.enums.js';
import { CohortsController } from '../cohorts.controller.js';
import type { CohortsService } from '../cohorts.service.js';

describe('CohortsController', () => {
  let controller: CohortsController;
  let cohortsService: {
    createCohort: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    updateCohort: ReturnType<typeof vi.fn>;
    graduateCohort: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    cohortsService = {
      createCohort: vi.fn().mockResolvedValue({
        id: '11111111-1111-4111-8111-111111111111',
      }),
      findAll: vi.fn().mockResolvedValue([]),
      updateCohort: vi.fn().mockResolvedValue({
        id: '11111111-1111-4111-8111-111111111111',
      }),
      graduateCohort: vi.fn().mockResolvedValue({
        id: '11111111-1111-4111-8111-111111111111',
        status: CohortStatus.FINISHED,
        currentPhase: CohortPhase.GRADUATED,
        graduatedUserIds: [],
      }),
    };
    controller = new CohortsController(
      cohortsService as unknown as CohortsService,
    );
  });

  it('delegates cohort graduation to CohortsService', async () => {
    const cohortId = '11111111-1111-4111-8111-111111111111';
    const dto = {
      excludeUserIds: ['22222222-2222-4222-8222-222222222222'],
    };

    await controller.graduate(cohortId, dto);

    expect(cohortsService.graduateCohort).toHaveBeenCalledWith(cohortId, dto);
  });

  it('delegates cohort creation to CohortsService', async () => {
    const dto = {
      name: 'Cohort 2027',
      startDate: '2027-01-15',
      endDate: '2027-06-30',
    };

    await controller.create(dto);

    expect(cohortsService.createCohort).toHaveBeenCalledWith(dto);
  });

  it('delegates cohort update to CohortsService', async () => {
    const cohortId = '11111111-1111-4111-8111-111111111111';
    const dto = {
      name: 'Cohort 2027 - Updated',
      endDate: '2027-07-30',
    };

    await controller.update(cohortId, dto);

    expect(cohortsService.updateCohort).toHaveBeenCalledWith(cohortId, dto);
  });

  it('delegates cohort listing to CohortsService', async () => {
    await controller.findAll({
      sub: '33333333-3333-4333-8333-333333333333',
      email: 'admin@riwi.io',
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    expect(cohortsService.findAll).toHaveBeenCalledWith({
      userId: '33333333-3333-4333-8333-333333333333',
      role: 'ADMIN',
      tlArea: null,
    });
  });
});
