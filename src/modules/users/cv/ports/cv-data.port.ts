import type { CvProfile } from '../../../../integrations/pdf/cv-profile.types.js';

export const CV_DATA_PORT = Symbol('CV_DATA_PORT');

/** State of a shortlist share token relative to one coder. */
export interface ShortlistGrant {
  isActive: boolean;
  expiresAt: Date;
  includesCoder: boolean;
}

export interface CvDataPort {
  /** Loads the CV-safe profile in a constant number of queries (no N+1). */
  findProfile(userId: string): Promise<CvProfile | null>;
  /** Looks up a share_token in talent_shortlists. Null when unknown. */
  findShortlistGrant(
    shareToken: string,
    coderId: string,
  ): Promise<ShortlistGrant | null>;
}
