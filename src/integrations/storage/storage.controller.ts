import { Body, Controller, Inject, Post, Req } from '@nestjs/common';
import { CreatePresignedUrlDto } from './dto/create-presigned-url.dto.js';
import type { PresignedUrlResponseDto } from './dto/presigned-url-response.dto.js';
import {
  MEDIA_STORAGE_PORT,
  type MediaStoragePort,
} from './ports/media-storage.port.js';

interface RequestWithUser {
  user?: {
    sub?: string;
    id?: string;
  };
}

@Controller('storage')
export class StorageController {
  constructor(
    @Inject(MEDIA_STORAGE_PORT)
    private readonly mediaStorage: MediaStoragePort,
  ) {}

  @Post('presigned-url')
  async createPresignedUrl(
    @Body() dto: CreatePresignedUrlDto,
    @Req() req: RequestWithUser,
  ): Promise<PresignedUrlResponseDto> {
    const actorId = req.user?.sub ?? req.user?.id;
    return this.mediaStorage.createPresignedUploadUrl(dto, actorId);
  }
}
