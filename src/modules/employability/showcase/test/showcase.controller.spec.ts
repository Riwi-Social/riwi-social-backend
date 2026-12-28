import { describe, expect, it, vi } from 'vitest';
import type { ShowcaseRequest } from '../guards/shortlist-token.guard.js';
import { ShowcaseController } from '../showcase.controller.js';
import type { ShowcaseService } from '../showcase.service.js';

const SHORTLIST = {
  id: '11111111-1111-4111-8111-111111111111',
  createdById: '22222222-2222-4222-8222-222222222222',
  companyName: 'Globant',
  shareToken: 'tok-123',
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  isActive: true,
};

describe('ShowcaseController', () => {
  it('delegates showcase read and interview selection updates to ShowcaseService', async () => {
    const showcaseResponse = {
      companyName: 'Globant',
      expiresAt: '2027-01-01T00:00:00.000Z',
      candidates: [],
    };
    const selectionResponse = {
      companyName: 'Globant',
      selectedCoderIds: ['33333333-3333-4333-8333-333333333333'],
      notifiedAdminCount: 1,
      updatedAt: '2026-12-28T12:00:00.000Z',
    };

    const getShowcase = vi.fn(async () => showcaseResponse);
    const saveSelections = vi.fn(async () => selectionResponse);
    const controller = new ShowcaseController({
      getShowcase,
      saveSelections,
    } as unknown as ShowcaseService);

    const req = {
      params: { token: 'tok-123' },
      shortlist: SHORTLIST,
    } as ShowcaseRequest;

    await expect(controller.getShowcase(req)).resolves.toEqual(
      showcaseResponse,
    );
    expect(getShowcase).toHaveBeenCalledWith(SHORTLIST);

    await expect(
      controller.saveSelections(req, {
        coderIds: ['33333333-3333-4333-8333-333333333333'],
      }),
    ).resolves.toEqual(selectionResponse);
    expect(saveSelections).toHaveBeenCalledWith(SHORTLIST, [
      '33333333-3333-4333-8333-333333333333',
    ]);
  });
});
