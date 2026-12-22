import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { USERS_LIFECYCLE_REPOSITORY_PORT } from './ports/users-lifecycle.repository.port.js';
import { TypeOrmUsersLifecycleRepository } from './typeorm-users-lifecycle.repository.js';
import { UsersLifecycleController } from './users-lifecycle.controller.js';
import { UsersLifecycleService } from './users-lifecycle.service.js';
import { LeaderConfirmationController } from './leader-confirmation.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [UsersLifecycleController, LeaderConfirmationController],
  providers: [
    UsersLifecycleService,
    TypeOrmUsersLifecycleRepository,
    {
      provide: USERS_LIFECYCLE_REPOSITORY_PORT,
      useExisting: TypeOrmUsersLifecycleRepository,
    },
  ],
  exports: [UsersLifecycleService, USERS_LIFECYCLE_REPOSITORY_PORT],
})
export class UsersLifecycleModule {}
