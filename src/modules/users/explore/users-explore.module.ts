import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { CohortIsolationGuard } from './cohort-isolation.guard.js';
import { USERS_EXPLORE_REPOSITORY_PORT } from './ports/users-explore.repository.port.js';
import { TypeOrmUsersExploreRepository } from './typeorm-users-explore.repository.js';
import { UsersExploreController } from './users-explore.controller.js';
import { UsersExploreService } from './users-explore.service.js';

@Module({
  imports: [AuthModule],
  controllers: [UsersExploreController],
  providers: [
    CohortIsolationGuard,
    UsersExploreService,
    TypeOrmUsersExploreRepository,
    {
      provide: USERS_EXPLORE_REPOSITORY_PORT,
      useExisting: TypeOrmUsersExploreRepository,
    },
  ],
})
export class UsersExploreModule {}
