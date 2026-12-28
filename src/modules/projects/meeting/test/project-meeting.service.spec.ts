import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../../common/decorators/current-user.decorator.js';
import { JitsiService } from '../../../../integrations/jitsi/jitsi.service.js';
import { Role, UserStatus } from '../../../../shared/enums/domain.enums.js';
import type {
  ProjectMeetingContext,
  ProjectMeetingRepositoryPort,
} from '../ports/project-meeting.repository.port.js';
import { ProjectMeetingService } from '../project-meeting.service.js';

const PROJECT_ID = '11111111-1111-4111-8111-111111111111';
const COHORT_A = '22222222-2222-4222-8222-222222222222';
const COHORT_B = '33333333-3333-4333-8333-333333333333';

function makeActor(
  overrides: Partial<AuthenticatedUser> = {},
): AuthenticatedUser {
  return {
    sub: '44444444-4444-4444-8444-444444444444',
    email: 'coder@riwi.io',
    role: Role.CODER,
    status: UserStatus.ACTIVE,
    cohortId: COHORT_A,
    ...overrides,
  };
}

function makeContext(
  overrides: Partial<ProjectMeetingContext> = {},
): ProjectMeetingContext {
  return {
    projectId: PROJECT_ID,
    projectTitle: 'Plataforma Riwi Social',
    cohortId: COHORT_A,
    conversationId: '55555555-5555-4555-8555-555555555555',
    meetingRoomUrl: 'https://meet.jit.si/riwi-social-pi-abc123',
    isApprovedMember: true,
    participantDisplayName: 'Ana Coder',
    ...overrides,
  };
}

describe('ProjectMeetingService', () => {
  it('allows an APPROVED project member and returns Jitsi metadata', async () => {
    const repo: ProjectMeetingRepositoryPort = {
      findProjectMeetingContext: vi.fn(async () => makeContext()),
      persistMeetingRoomUrlIfEmpty: vi.fn(),
    };
    const service = new ProjectMeetingService(repo, new JitsiService());

    const result = await service.getMeetingRoom(PROJECT_ID, makeActor());

    expect(result.projectId).toBe(PROJECT_ID);
    expect(result.roomName).toBe('riwi-social-pi-abc123');
    expect(result.excalidrawEnabled).toBe(true);
    expect(result.participantDisplayName).toBe('Ana Coder');
  });

  it('persists generated cryptographic URL when conversation exists without room URL', async () => {
    const persistMock = vi.fn(
      async (_convId: string, generatedUrl: string) => generatedUrl,
    );
    const repo: ProjectMeetingRepositoryPort = {
      findProjectMeetingContext: vi.fn(async () =>
        makeContext({ meetingRoomUrl: null }),
      ),
      persistMeetingRoomUrlIfEmpty: persistMock,
    };
    const service = new ProjectMeetingService(repo, new JitsiService());

    const result = await service.getMeetingRoom(PROJECT_ID, makeActor());

    expect(persistMock).toHaveBeenCalledTimes(1);
    expect(result.roomName).toMatch(/^riwi-social-pi-/);
  });

  it('rejects non-APPROVED coder with ForbiddenException', async () => {
    const repo: ProjectMeetingRepositoryPort = {
      findProjectMeetingContext: vi.fn(async () =>
        makeContext({ isApprovedMember: false }),
      ),
      persistMeetingRoomUrlIfEmpty: vi.fn(),
    };
    const service = new ProjectMeetingService(repo, new JitsiService());

    await expect(
      service.getMeetingRoom(PROJECT_ID, makeActor({ role: Role.CODER })),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows same-cohort TL even when not a project member', async () => {
    const repo: ProjectMeetingRepositoryPort = {
      findProjectMeetingContext: vi.fn(async () =>
        makeContext({ isApprovedMember: false }),
      ),
      persistMeetingRoomUrlIfEmpty: vi.fn(),
    };
    const service = new ProjectMeetingService(repo, new JitsiService());

    const result = await service.getMeetingRoom(
      PROJECT_ID,
      makeActor({ role: Role.TL, cohortId: COHORT_A }),
    );
    expect(result.participantRole).toBe(Role.TL);
  });

  it('rejects TL from a different cohort (RN-06)', async () => {
    const repo: ProjectMeetingRepositoryPort = {
      findProjectMeetingContext: vi.fn(async () =>
        makeContext({ isApprovedMember: false, cohortId: COHORT_A }),
      ),
      persistMeetingRoomUrlIfEmpty: vi.fn(),
    };
    const service = new ProjectMeetingService(repo, new JitsiService());

    await expect(
      service.getMeetingRoom(
        PROJECT_ID,
        makeActor({ role: Role.TL, cohortId: COHORT_B }),
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when project does not exist', async () => {
    const repo: ProjectMeetingRepositoryPort = {
      findProjectMeetingContext: vi.fn(async () => null),
      persistMeetingRoomUrlIfEmpty: vi.fn(),
    };
    const service = new ProjectMeetingService(repo, new JitsiService());

    await expect(
      service.getMeetingRoom(PROJECT_ID, makeActor()),
    ).rejects.toThrow(NotFoundException);
  });
});
