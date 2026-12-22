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
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Role } from '../../shared/enums/domain.enums.js';
import { CreatePostReportDto } from './dto/create-post-report.dto.js';
import { PostReportResponseDto } from './dto/post-report-response.dto.js';
import { PostReportsService } from './post-reports.service.js';

@ApiTags('Moderation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('posts')
export class PostReportsController {
  constructor(private readonly postReportsService: PostReportsService) {}

  @Post(':id/report')
  @Roles(Role.CODER, Role.GRADUATE, Role.TL, Role.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Report a post manually for human moderation review',
  })
  @ApiCreatedResponse({ type: PostReportResponseDto })
  @ApiForbiddenResponse({
    description: 'Cross-cohort or graduate group restriction violated',
  })
  @ApiNotFoundResponse({ description: 'Post not found' })
  @ApiConflictResponse({
    description: 'User already has an active report on this post',
  })
  reportPost(
    @Param('id', new ParseUUIDPipe({ version: '4' })) postId: string,
    @Body() dto: CreatePostReportDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PostReportResponseDto> {
    return this.postReportsService.reportPost(postId, dto, actor);
  }
}
