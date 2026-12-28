import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';
import { JitsiService } from '../../../integrations/jitsi/jitsi.service.js';
import { Role } from '../../../shared/enums/domain.enums.js';
import type { ProjectMeetingResponseDto } from './dto/project-meeting-response.dto.js';
import {
  PROJECT_MEETING_REPOSITORY_PORT,
  type ProjectMeetingRepositoryPort,
} from './ports/project-meeting.repository.port.js';

@Injectable()
export class ProjectMeetingService {
  constructor(
    @Inject(PROJECT_MEETING_REPOSITORY_PORT)
    private readonly meetingRepo: ProjectMeetingRepositoryPort,
    private readonly jitsiService: JitsiService,
  ) {}

  async getMeetingRoom(
    projectId: string,
    actor: AuthenticatedUser,
  ): Promise<ProjectMeetingResponseDto> {
    const context = await this.meetingRepo.findProjectMeetingContext(
      projectId,
      actor.sub,
    );

    if (!context) {
      throw new NotFoundException('Proyecto no encontrado.');
    }

    this.assertAccess(actor, context.cohortId, context.isApprovedMember);

    let effectiveStoredUrl = context.meetingRoomUrl;
    if (context.conversationId && !effectiveStoredUrl) {
      const generated = this.jitsiService.generateRoomMetadata();
      effectiveStoredUrl = await this.meetingRepo.persistMeetingRoomUrlIfEmpty(
        context.conversationId,
        generated.meetingRoomUrl,
      );
    }

    const metadata = this.jitsiService.resolveRoomMetadata(
      effectiveStoredUrl,
      context.projectId,
    );

    return {
      projectId: context.projectId,
      projectTitle: context.projectTitle,
      roomName: metadata.roomName,
      meetingRoomUrl: metadata.meetingRoomUrl,
      jitsiDomain: metadata.jitsiDomain,
      excalidrawEnabled: metadata.excalidrawEnabled,
      participantDisplayName: context.participantDisplayName,
      participantRole: actor.role,
    };
  }

  private assertAccess(
    actor: AuthenticatedUser,
    projectCohortId: string,
    isApprovedMember: boolean,
  ): void {
    if (actor.role === Role.ADMIN) {
      return;
    }

    if (actor.role === Role.TL) {
      if (actor.cohortId && actor.cohortId !== projectCohortId) {
        throw new ForbiddenException(
          'No tienes acceso a salas de proyectos de otra cohorte.',
        );
      }
      return;
    }

    if (actor.role === Role.CODER && isApprovedMember) {
      return;
    }

    throw new ForbiddenException(
      'Solo los miembros aprobados del proyecto o Team Leaders pueden ingresar a esta sala.',
    );
  }
}
