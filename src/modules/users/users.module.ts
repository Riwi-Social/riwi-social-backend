import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cohort } from '../academic/entities/cohort.entity.js';
import { AcademicGroup } from '../academic/entities/academic-group.entity.js';
import { User } from './entities/user.entity.js';
import { USERS_REPOSITORY_PORT } from './ports/users.repository.port.js';
import { TypeOrmUsersRepository } from './typeorm-users.repository.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, AcademicGroup, Cohort])],
  controllers: [UsersController],
  providers: [
    UsersService,
    TypeOrmUsersRepository,
    {
      provide: USERS_REPOSITORY_PORT,
      useExisting: TypeOrmUsersRepository,
    },
  ],
  exports: [USERS_REPOSITORY_PORT, UsersService],
})
export class UsersModule {}
