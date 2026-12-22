import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModule } from '../../integrations/ai/ai.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { PostReport } from './entities/post-report.entity.js';
import { POST_REPORTS_REPOSITORY_PORT } from './ports/post-reports.repository.port.js';
import { PostReportsController } from './post-reports.controller.js';
import { PostReportsService } from './post-reports.service.js';
import { TypeOrmPostReportsRepository } from './typeorm-post-reports.repository.js';

@Module({
  imports: [AuthModule, AiModule, TypeOrmModule.forFeature([PostReport])],
  controllers: [PostReportsController],
  providers: [
    PostReportsService,
    TypeOrmPostReportsRepository,
    {
      provide: POST_REPORTS_REPOSITORY_PORT,
      useExisting: TypeOrmPostReportsRepository,
    },
  ],
  exports: [PostReportsService, POST_REPORTS_REPOSITORY_PORT],
})
export class ModerationModule {}
