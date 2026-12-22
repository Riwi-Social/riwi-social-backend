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
    graduateCohort: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    cohortsService = {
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
});
