import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { TypeOrmModule } from '@nestjs/typeorm';
import databaseConfig from './config/database.config.js';
import { AiModule } from './integrations/ai/ai.module.js';
import { JitsiModule } from './integrations/jitsi/jitsi.module.js';
import { StorageModule } from './integrations/storage/storage.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CommunicationModule } from './modules/communication/communication.module.js';
import { ModerationModule } from './modules/moderation/moderation.module.js';
import { ShowcaseModule } from './modules/employability/showcase/showcase.module.js';
import { ProjectMeetingModule } from './modules/projects/meeting/project-meeting.module.js';
import { CvModule } from './modules/users/cv/cv.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { UsersExploreModule } from './modules/users/explore/users-explore.module.js';
import { CohortsModule } from './modules/academic/cohorts/cohorts.module.js';
import { AcademicGroupsModule } from './modules/academic/academic-groups/academic-groups.module.js';
import { UsersLifecycleModule } from './modules/users/lifecycle/users-lifecycle.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('database.host'),
        port: configService.get<number>('database.port'),
        username: configService.get<string>('database.username'),
        password: configService.get<string>('database.password'),
        database: configService.get<string>('database.name'),
        ssl: configService.get<boolean>('database.ssl')
          ? { rejectUnauthorized: false }
          : false,
        synchronize: false,
        autoLoadEntities: true,
      }),
    }),
    EventEmitterModule.forRoot(),
    AiModule,
    AuthModule,
    CommunicationModule,
    CvModule,
    JitsiModule,
    ModerationModule,
    ProjectMeetingModule,
    StorageModule,
    UsersModule,
    UsersExploreModule,
    CohortsModule,
    AcademicGroupsModule,
    UsersLifecycleModule,
    ShowcaseModule,
  ],
})
export class AppModule {}
