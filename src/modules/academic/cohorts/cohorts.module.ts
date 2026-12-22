import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../../auth/auth.module.js';
import { AcademicGroup } from '../entities/academic-group.entity.js';
import { Cohort } from '../entities/cohort.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { CohortsController } from './cohorts.controller.js';
import { CohortsService } from './cohorts.service.js';
import { COHORTS_REPOSITORY_PORT } from './ports/cohorts.repository.port.js';
import { TypeOrmCohortsRepository } from './typeorm-cohorts.repository.js';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([Cohort, AcademicGroup, User]),
  ],
  controllers: [CohortsController],
  providers: [
    CohortsService,
    TypeOrmCohortsRepository,
    {
      provide: COHORTS_REPOSITORY_PORT,
      useExisting: TypeOrmCohortsRepository,
    },
  ],
  exports: [CohortsService, COHORTS_REPOSITORY_PORT],
})
export class CohortsModule {}
