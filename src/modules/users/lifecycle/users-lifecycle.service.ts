import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  USERS_LIFECYCLE_REPOSITORY_PORT,
  type UsersLifecycleRepositoryPort,
} from './ports/users-lifecycle.repository.port.js';
import type { LeaderConfirmationDecision } from './dto/leader-confirmation.dto.js';

@Injectable()
export class UsersLifecycleService {
  constructor(
    @Inject(USERS_LIFECYCLE_REPOSITORY_PORT)
    private readonly repository: UsersLifecycleRepositoryPort,
  ) {}

  async deactivateUser(userId: string) {
    const result = await this.repository.deactivateUser(userId);

    if (result.kind === 'not-found') {
      throw new NotFoundException('User not found.');
    }

    if (result.kind === 'already-inactive') {
      throw new ConflictException('User is already inactive.');
    }

    return result.user;
  }

  async resolveLeaderReassignment(
    projectId: string,
    tlId: string,
    decision: LeaderConfirmationDecision,
    newLeaderId?: string,
  ) {
    if (decision === 'REJECT' && !newLeaderId) {
      throw new BadRequestException(
        'newLeaderId is required when rejecting a proposal.',
      );
    }

    const result = await this.repository.resolveLeaderReassignment(
      projectId,
      tlId,
      decision,
      newLeaderId,
    );

    if (result.kind === 'not-found') {
      throw new NotFoundException('Project not found.');
    }
    if (result.kind === 'not-dev-tl') {
      throw new ForbiddenException(
        'Only the assigned TL DEV can resolve this proposal.',
      );
    }
    if (result.kind === 'no-pending-proposal') {
      throw new ConflictException('No pending leader proposal exists.');
    }
    if (result.kind === 'invalid-new-leader') {
      throw new BadRequestException(
        'newLeaderId must be an approved member of the project.',
      );
    }

    return result;
  }
}
