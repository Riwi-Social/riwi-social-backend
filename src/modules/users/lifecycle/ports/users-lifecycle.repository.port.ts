import type { UserStatus } from '../../../../shared/enums/domain.enums.js';

export const USERS_LIFECYCLE_REPOSITORY_PORT = Symbol(
  'USERS_LIFECYCLE_REPOSITORY_PORT',
);

export interface DeactivatedUserRecord {
  id: string;
  status: UserStatus;
  releasedMembershipCount: number;
}

export type DeactivateUserResult =
  | { kind: 'not-found' }
  | { kind: 'already-inactive'; user: DeactivatedUserRecord }
  | { kind: 'deactivated'; user: DeactivatedUserRecord };

export interface UsersLifecycleRepositoryPort {
  deactivateUser(userId: string): Promise<DeactivateUserResult>;
  resolveLeaderReassignment(
    projectId: string,
    tlId: string,
    decision: 'CONFIRM' | 'REJECT',
    newLeaderId?: string,
  ): Promise<
    | { kind: 'not-found' }
    | { kind: 'not-dev-tl' }
    | { kind: 'no-pending-proposal' }
    | { kind: 'invalid-new-leader' }
    | { kind: 'resolved'; projectId: string; leaderId: string }
  >;
}
