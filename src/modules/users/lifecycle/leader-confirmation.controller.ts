import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../../common/decorators/current-user.decorator.js';
import { Roles } from '../../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { Role, TlArea } from '../../../shared/enums/domain.enums.js';
import {
  LeaderConfirmationDecision,
  LeaderConfirmationDto,
} from './dto/leader-confirmation.dto.js';
import { UsersLifecycleService } from './users-lifecycle.service.js';

@ApiTags('Projects')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TL)
@Controller('projects')
export class LeaderConfirmationController {
  constructor(private readonly lifecycleService: UsersLifecycleService) {}

  @Patch(':id/leader-confirmation')
  @ApiOkResponse({ description: 'Leader reassignment resolved' })
  confirmLeader(
    @Param('id', new ParseUUIDPipe({ version: '4' })) projectId: string,
    @Body() dto: LeaderConfirmationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (user.tlArea !== TlArea.DEV) {
      throw new ForbiddenException('Only TL DEV can resolve leader proposals.');
    }
    if (
      dto.decision === LeaderConfirmationDecision.REJECT &&
      !dto.newLeaderId
    ) {
      throw new BadRequestException(
        'newLeaderId is required when rejecting a proposal.',
      );
    }

    return this.lifecycleService.resolveLeaderReassignment(
      projectId,
      user.sub,
      dto.decision,
      dto.newLeaderId,
    );
  }
}
