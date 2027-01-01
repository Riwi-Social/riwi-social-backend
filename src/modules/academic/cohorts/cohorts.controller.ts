import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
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
import { CohortsService } from './cohorts.service.js';
import { CreateCohortDto } from './dto/create-cohort.dto.js';
import { GraduateCohortDto } from './dto/graduate-cohort.dto.js';
import { UpdateCohortDto } from './dto/update-cohort.dto.js';

@ApiTags('Cohorts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('cohorts')
export class CohortsController {
  constructor(private readonly cohortsService: CohortsService) {}

  @Get()
  @Roles(Role.ADMIN, Role.TL)
  @ApiOperation({ summary: 'List cohorts' })
  @ApiOkResponse({ description: 'Cohorts listed successfully' })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.cohortsService.findAll({
      userId: user.sub,
      role: user.role,
      tlArea: user.tlArea ?? null,
    });
  }

  @Post()
  @ApiOperation({ summary: 'Create a cohort (Admin only)' })
  @ApiCreatedResponse({ description: 'Cohort created successfully' })
  create(@Body() dto: CreateCohortDto) {
    return this.cohortsService.createCohort(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit an active cohort (Admin only)' })
  @ApiOkResponse({ description: 'Cohort edited successfully' })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) cohortId: string,
    @Body() dto: UpdateCohortDto,
  ) {
    return this.cohortsService.updateCohort(cohortId, dto);
  }

  @Post(':id/graduate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Graduate an active cohort (Admin only)' })
  @ApiOkResponse({ description: 'Cohort graduated successfully' })
  graduate(
    @Param('id', new ParseUUIDPipe({ version: '4' })) cohortId: string,
    @Body() dto: GraduateCohortDto,
  ) {
    return this.cohortsService.graduateCohort(cohortId, dto);
  }
}
