import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../../common/decorators/current-user.decorator.js';
import { Roles } from '../../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { Role } from '../../../shared/enums/domain.enums.js';
import { ProjectMeetingResponseDto } from './dto/project-meeting-response.dto.js';
import { ProjectMeetingService } from './project-meeting.service.js';

@ApiTags('Projects')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('projects')
export class ProjectMeetingController {
  constructor(private readonly projectMeetingService: ProjectMeetingService) {}

  @Get(':id/meeting')
  @Roles(Role.CODER, Role.TL, Role.ADMIN)
  @ApiOperation({
    summary:
      'Resolve Jitsi Meet + Excalidraw room metadata for an approved project member or TL',
  })
  @ApiOkResponse({ type: ProjectMeetingResponseDto })
  @ApiForbiddenResponse({
    description: 'User is not an APPROVED project member, TL, or ADMIN',
  })
  @ApiNotFoundResponse({ description: 'Project not found' })
  getMeetingRoom(
    @Param('id', new ParseUUIDPipe({ version: '4' })) projectId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<ProjectMeetingResponseDto> {
    return this.projectMeetingService.getMeetingRoom(projectId, actor);
  }
}
