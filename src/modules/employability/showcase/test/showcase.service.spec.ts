import { describe, expect, it, vi } from 'vitest';
import type {
  ShortlistSummary,
  ShowcaseCandidateRecord,
  ShowcaseRepositoryPort,
} from '../ports/showcase.repository.port.js';
import { ShowcaseService } from '../showcase.service.js';

const SHORTLIST: ShortlistSummary = {
  id: '11111111-1111-4111-8111-111111111111',
  createdById: '22222222-2222-4222-8222-222222222222',
  companyName: 'Tech Partner S.A.',
  shareToken: 'share-token-abc',
  expiresAt: new Date('2027-01-04T12:00:00.000Z'),
  isActive: true,
};

const CANDIDATE: ShowcaseCandidateRecord = {
  id: '33333333-3333-4333-8333-333333333333',
  fullName: 'Laura Pérez',
  avatarUrl: null,
  role: 'CODER',
  cohortName: 'Cohorte 2026',
  academicGroupName: 'Clan Lovelace',
  bioEs: 'Desarrolladora full-stack enfocada en NestJS y React.',
  bioEn: null,
  githubUrl: 'https://github.com/laura-dev',
  linkedinUrl: 'https://linkedin.com/in/laura-dev',
  skills: ['TypeScript', 'NestJS', 'React'],
  badges: [
    {
      name: 'Backend Lead',
      description: 'Lideró arquitectura API REST',
      iconUrl: null,
      awardedAt: new Date('2026-12-20T10:00:00.000Z'),
    },
  ],
  projects: [
    {
      id: '44444444-4444-4444-8444-444444444444',
      title: 'Riwi Social',
      description: 'Red académica y empleabilidad',
      githubRepoUrl: 'https://github.com/riwi/social',
      deployUrl: 'https://riwisocial.dev',
      projectRole: 'LEADER',
    },
  ],
  selectedForInterview: false,
};

describe('ShowcaseService', () => {
  it('applies RN-14 fallback to bioEs when bioEn is empty or null', async () => {
    const repo = {
      findCandidatesByShortlistId: vi.fn(async () => [CANDIDATE]),
    } as unknown as ShowcaseRepositoryPort;

    const service = new ShowcaseService(repo);
    const result = await service.getShowcase(SHORTLIST);

    expect(result.companyName).toBe('Tech Partner S.A.');
    expect(result.expiresAt).toBe('2027-01-04T12:00:00.000Z');
    expect(result.candidates[0]?.bioEs).toBe(CANDIDATE.bioEs);
    expect(result.candidates[0]?.bioEn).toBe(CANDIDATE.bioEs);
    expect(result.candidates[0]?.badges[0]?.awardedAt).toBe(
      '2026-12-20T10:00:00.000Z',
    );
  });

  it('persists interview selections and returns updated summary', async () => {
    const saveSelections = vi.fn(async () => ({
      companyName: SHORTLIST.companyName,
      selectedCoderIds: [CANDIDATE.id],
      notifiedAdminCount: 2,
    }));
    const repo = { saveSelections } as unknown as ShowcaseRepositoryPort;

    const service = new ShowcaseService(repo);
    const result = await service.saveSelections(SHORTLIST, [CANDIDATE.id]);

    expect(saveSelections).toHaveBeenCalledWith(SHORTLIST, [CANDIDATE.id]);
    expect(result.selectedCoderIds).toEqual([CANDIDATE.id]);
    expect(result.notifiedAdminCount).toBe(2);
    expect(typeof result.updatedAt).toBe('string');
  });
});
