import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../../auth/auth.module.js';
import { AcademicGroup } from '../entities/academic-group.entity.js';
import { Cohort } from '../entities/cohort.entity.js';
import { AcademicGroupsController } from './academic-groups.controller.js';
import { AcademicGroupsService } from './academic-groups.service.js';
import { ACADEMIC_GROUPS_REPOSITORY_PORT } from './ports/academic-groups.repository.port.js';
import { TypeOrmAcademicGroupsRepository } from './typeorm-academic-groups.repository.js';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([AcademicGroup, Cohort])],
  controllers: [AcademicGroupsController],
  providers: [
    AcademicGroupsService,
    TypeOrmAcademicGroupsRepository,
    {
      provide: ACADEMIC_GROUPS_REPOSITORY_PORT,
      useExisting: TypeOrmAcademicGroupsRepository,
    },
  ],
  exports: [AcademicGroupsService, ACADEMIC_GROUPS_REPOSITORY_PORT],
})
export class AcademicGroupsModule {}
