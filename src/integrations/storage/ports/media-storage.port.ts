import type { CreatePresignedUrlDto } from '../dto/create-presigned-url.dto.js';
import type { PresignedUrlResponseDto } from '../dto/presigned-url-response.dto.js';

export const MEDIA_STORAGE_PORT = Symbol('MEDIA_STORAGE_PORT');

export interface MediaStoragePort {
  createPresignedUploadUrl(
    input: CreatePresignedUrlDto,
    actorId?: string,
  ): Promise<PresignedUrlResponseDto>;
}
