import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcademicGroup } from '../academic/entities/academic-group.entity.js';
import { Cohort } from '../academic/entities/cohort.entity.js';
import { User } from '../users/entities/user.entity.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AUTH_USER_REPOSITORY_PORT } from './ports/auth-user.repository.port.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { TypeOrmAuthUserRepository } from './typeorm-auth-user.repository.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, AcademicGroup, Cohort]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') ?? 'dev-secret-change-me',
        signOptions: {
          expiresIn: (configService.get<string>('JWT_EXPIRES_IN') ??
            '1d') as never,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    TypeOrmAuthUserRepository,
    {
      provide: AUTH_USER_REPOSITORY_PORT,
      useExisting: TypeOrmAuthUserRepository,
    },
  ],
  exports: [AuthService, JwtModule, PassportModule, AUTH_USER_REPOSITORY_PORT],
})
export class AuthModule {}
