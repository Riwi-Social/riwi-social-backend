import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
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
import { CohortsService } from './cohorts.service.js';
import { GraduateCohortDto } from './dto/graduate-cohort.dto.js';

@ApiTags('Cohorts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('cohorts')
export class CohortsController {
  constructor(private readonly cohortsService: CohortsService) {}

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
