import { Inject, Injectable } from '@nestjs/common';
import {
  SHOWCASE_REPOSITORY_PORT,
  type ShortlistSummary,
  type ShowcaseRepositoryPort,
} from './ports/showcase.repository.port.js';
import type {
  ShowcaseResponseDto,
  ShowcaseSelectionsResponseDto,
} from './dto/showcase-response.dto.js';

@Injectable()
export class ShowcaseService {
  constructor(
    @Inject(SHOWCASE_REPOSITORY_PORT)
    private readonly showcaseRepo: ShowcaseRepositoryPort,
  ) {}

  async getShowcase(shortlist: ShortlistSummary): Promise<ShowcaseResponseDto> {
    const candidates = await this.showcaseRepo.findCandidatesByShortlistId(
      shortlist.id,
    );

    return {
      companyName: shortlist.companyName,
      expiresAt: shortlist.expiresAt.toISOString(),
      candidates: candidates.map((candidate) => {
        const bioEs = candidate.bioEs?.trim() || null;
        const bioEn = candidate.bioEn?.trim() || bioEs;

        return {
          id: candidate.id,
          fullName: candidate.fullName,
          avatarUrl: candidate.avatarUrl,
          role: candidate.role,
          cohortName: candidate.cohortName,
          academicGroupName: candidate.academicGroupName,
          bioEs,
          bioEn,
          githubUrl: candidate.githubUrl,
          linkedinUrl: candidate.linkedinUrl,
          skills: candidate.skills,
          badges: candidate.badges.map((badge) => ({
            name: badge.name,
            description: badge.description,
            iconUrl: badge.iconUrl,
            awardedAt: badge.awardedAt.toISOString(),
          })),
          projects: candidate.projects,
          selectedForInterview: candidate.selectedForInterview,
        };
      }),
    };
  }

  async saveSelections(
    shortlist: ShortlistSummary,
    coderIds: string[],
  ): Promise<ShowcaseSelectionsResponseDto> {
    const result = await this.showcaseRepo.saveSelections(shortlist, coderIds);

    return {
      companyName: result.companyName,
      selectedCoderIds: result.selectedCoderIds,
      notifiedAdminCount: result.notifiedAdminCount,
      updatedAt: new Date().toISOString(),
    };
  }
}
