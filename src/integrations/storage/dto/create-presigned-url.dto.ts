import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;
export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const STORAGE_CONTEXTS = ['avatar', 'post'] as const;
export type StorageContext = (typeof STORAGE_CONTEXTS)[number];

export class CreatePresignedUrlDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fileName!: string;

  @IsString()
  @IsIn(ALLOWED_IMAGE_MIME_TYPES)
  mimeType!: AllowedImageMimeType;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10 * 1024 * 1024)
  fileSize!: number;

  @IsOptional()
  @IsString()
  @IsIn(STORAGE_CONTEXTS)
  context?: StorageContext = 'post';
}
