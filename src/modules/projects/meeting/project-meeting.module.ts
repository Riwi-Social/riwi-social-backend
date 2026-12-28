import { Module } from '@nestjs/common';
import { JitsiModule } from '../../../integrations/jitsi/jitsi.module.js';
import { AuthModule } from '../../auth/auth.module.js';
import { PROJECT_MEETING_REPOSITORY_PORT } from './ports/project-meeting.repository.port.js';
import { ProjectMeetingController } from './project-meeting.controller.js';
import { ProjectMeetingService } from './project-meeting.service.js';
import { TypeOrmProjectMeetingRepository } from './typeorm-project-meeting.repository.js';

@Module({
  imports: [AuthModule, JitsiModule],
  controllers: [ProjectMeetingController],
  providers: [
    ProjectMeetingService,
    TypeOrmProjectMeetingRepository,
    {
      provide: PROJECT_MEETING_REPOSITORY_PORT,
      useExisting: TypeOrmProjectMeetingRepository,
    },
  ],
  exports: [ProjectMeetingService, PROJECT_MEETING_REPOSITORY_PORT],
})
export class ProjectMeetingModule {}
