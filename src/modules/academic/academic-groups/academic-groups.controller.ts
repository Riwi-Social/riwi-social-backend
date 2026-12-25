import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../../common/decorators/current-user.decorator.js';
import { Roles } from '../../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { Role } from '../../../shared/enums/domain.enums.js';
import { AcademicGroupsService } from './academic-groups.service.js';
import { CreateAcademicGroupDto } from './dto/create-academic-group.dto.js';

@ApiTags('Academic Groups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('academic-groups')
export class AcademicGroupsController {
  constructor(private readonly service: AcademicGroupsService) {}

  @Get()
  @ApiOkResponse({ description: 'Academic groups listed successfully' })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.service.findAll({
      userId: user.sub,
      role: user.role,
      tlArea: user.tlArea ?? null,
      academicGroupId: user.academicGroupId ?? null,
    });
  }

  @Post()
  @Roles(Role.ADMIN)
  @ApiCreatedResponse({ description: 'Academic group created successfully' })
  create(@Body() dto: CreateAcademicGroupDto) {
    return this.service.create(dto);
  }
}
