import { Body, Controller, Inject, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { CreatePresignedUrlDto } from './dto/create-presigned-url.dto.js';
import type { PresignedUrlResponseDto } from './dto/presigned-url-response.dto.js';
import {
  MEDIA_STORAGE_PORT,
  type MediaStoragePort,
} from './ports/media-storage.port.js';

@ApiTags('Storage')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('storage')
export class StorageController {
  constructor(
    @Inject(MEDIA_STORAGE_PORT)
    private readonly mediaStorage: MediaStoragePort,
  ) {}

  @Post('presigned-url')
  @ApiOperation({
    summary: 'Generate a presigned S3 PUT URL for direct media uploads',
  })
  async createPresignedUrl(
    @Body() dto: CreatePresignedUrlDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PresignedUrlResponseDto> {
    return this.mediaStorage.createPresignedUploadUrl(dto, user.sub);
  }
}
