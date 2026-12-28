import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../../common/decorators/current-user.decorator.js';
import { Role, UserStatus } from '../../../../shared/enums/domain.enums.js';
import { ProjectMeetingController } from '../project-meeting.controller.js';
import type { ProjectMeetingService } from '../project-meeting.service.js';

describe('ProjectMeetingController', () => {
  it('delegates meeting room access to ProjectMeetingService', async () => {
    const projectId = '11111111-1111-4111-8111-111111111111';
    const expected = {
      projectId,
      projectTitle: 'Proyecto Alpha',
      roomName: 'riwi-social-pi-room',
      meetingRoomUrl: 'https://meet.jit.si/riwi-social-pi-room',
      jitsiDomain: 'meet.jit.si',
      excalidrawEnabled: true,
      participantDisplayName: 'Carlos',
      participantRole: Role.CODER,
    };
    const getMeetingRoom = vi.fn(async () => expected);
    const controller = new ProjectMeetingController({
      getMeetingRoom,
    } as unknown as ProjectMeetingService);

    const actor: AuthenticatedUser = {
      sub: '22222222-2222-4222-8222-222222222222',
      email: 'carlos@riwi.io',
      role: Role.CODER,
      status: UserStatus.ACTIVE,
    };

    await expect(controller.getMeetingRoom(projectId, actor)).resolves.toEqual(
      expected,
    );
    expect(getMeetingRoom).toHaveBeenCalledWith(projectId, actor);
  });
});
