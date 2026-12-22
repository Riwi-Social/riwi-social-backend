import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { Role } from '../../../shared/enums/domain.enums.js';
import { ChangeUserStatusDto } from './dto/change-user-status.dto.js';
import { UsersLifecycleService } from './users-lifecycle.service.js';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('users')
export class UsersLifecycleController {
  constructor(private readonly lifecycleService: UsersLifecycleService) {}

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate a user (Admin only)' })
  @ApiOkResponse({ description: 'User deactivated successfully' })
  changeStatus(
    @Param('id', new ParseUUIDPipe({ version: '4' })) userId: string,
    @Body() _dto: ChangeUserStatusDto,
  ) {
    return this.lifecycleService.deactivateUser(userId);
  }
}
