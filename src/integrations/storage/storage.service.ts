import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  Optional,
} from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  type AllowedImageMimeType,
  type CreatePresignedUrlDto,
} from './dto/create-presigned-url.dto.js';
import type { PresignedUrlResponseDto } from './dto/presigned-url-response.dto.js';
import type { MediaStoragePort } from './ports/media-storage.port.js';

const MIME_TO_EXT: Record<AllowedImageMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const DEFAULT_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const DEFAULT_EXPIRES_IN_SECONDS = 300;

export interface StorageConfig {
  region: string;
  bucket: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  maxFileSizeBytes: number;
  expiresInSeconds: number;
  allowedMimeTypes: readonly AllowedImageMimeType[];
  publicCdnUrl?: string;
}

export const STORAGE_CONFIG_TOKEN = Symbol('STORAGE_CONFIG_TOKEN');
export const STORAGE_S3_CLIENT_TOKEN = Symbol('STORAGE_S3_CLIENT_TOKEN');

@Injectable()
export class StorageService implements MediaStoragePort {
  private readonly config: StorageConfig;
  private readonly s3Client: S3Client;

  constructor(
    @Optional() @Inject(STORAGE_CONFIG_TOKEN) config?: Partial<StorageConfig>,
    @Optional() @Inject(STORAGE_S3_CLIENT_TOKEN) s3Client?: S3Client,
  ) {
    this.config = this.resolveConfig(config);
    this.s3Client = s3Client ?? this.createS3Client(this.config);
  }

  async createPresignedUploadUrl(
    input: CreatePresignedUrlDto,
    actorId?: string,
  ): Promise<PresignedUrlResponseDto> {
    this.validateUploadInput(input);

    const ext = MIME_TO_EXT[input.mimeType];
    const objectId = randomUUID();
    const contextPrefix = input.context ?? 'post';
    const ownerSegment = actorId ? `${actorId}/` : '';

    const key = `uploads/raw/${contextPrefix}/${ownerSegment}${objectId}.${ext}`;
    const optimizedKey = `uploads/optimized/${contextPrefix}/${ownerSegment}${objectId}.webp`;

    const command = new PutObjectCommand({
      Bucket: this.config.bucket,
      Key: key,
      ContentType: input.mimeType,
      ContentLength: input.fileSize,
    });

    const uploadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: this.config.expiresInSeconds,
    });

    const optimizedUrl = this.buildOptimizedUrl(optimizedKey);

    return {
      uploadUrl,
      method: 'PUT',
      key,
      optimizedKey,
      optimizedUrl,
      expiresIn: this.config.expiresInSeconds,
      maxFileSizeBytes: this.config.maxFileSizeBytes,
    };
  }

  private validateUploadInput(input: CreatePresignedUrlDto): void {
    if (!this.config.allowedMimeTypes.includes(input.mimeType)) {
      throw new BadRequestException(
        `Unsupported MIME type "${input.mimeType}". Allowed types: ${this.config.allowedMimeTypes.join(', ')}`,
      );
    }

    if (input.fileSize <= 0 || input.fileSize > this.config.maxFileSizeBytes) {
      throw new BadRequestException(
        `File size exceeds maximum allowed limit of ${this.config.maxFileSizeBytes} bytes`,
      );
    }
  }

  private buildOptimizedUrl(optimizedKey: string): string | null {
    const base = this.config.publicCdnUrl?.trim().replace(/\/+$/, '');
    if (!base) {
      return null;
    }
    return `${base}/${optimizedKey}`;
  }

  private resolveConfig(override?: Partial<StorageConfig>): StorageConfig {
    const envMimeTypes = process.env.STORAGE_ALLOWED_MIME_TYPES
      ? process.env.STORAGE_ALLOWED_MIME_TYPES.split(',')
          .map((item) => item.trim())
          .filter((item): item is AllowedImageMimeType =>
            (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(item),
          )
      : ALLOWED_IMAGE_MIME_TYPES;

    const parsedMaxSize = Number(process.env.STORAGE_MAX_FILE_SIZE_BYTES);
    const parsedExpiresIn = Number(process.env.STORAGE_PRESIGNED_EXPIRES_IN);

    return {
      region: override?.region ?? process.env.AWS_REGION ?? 'us-east-1',
      bucket:
        override?.bucket ??
        process.env.AWS_S3_BUCKET ??
        'riwi-social-media-dev',
      accessKeyId: override?.accessKeyId ?? process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey:
        override?.secretAccessKey ?? process.env.AWS_SECRET_ACCESS_KEY,
      maxFileSizeBytes:
        override?.maxFileSizeBytes ??
        (Number.isFinite(parsedMaxSize) && parsedMaxSize > 0
          ? parsedMaxSize
          : DEFAULT_MAX_FILE_SIZE_BYTES),
      expiresInSeconds:
        override?.expiresInSeconds ??
        (Number.isFinite(parsedExpiresIn) && parsedExpiresIn > 0
          ? parsedExpiresIn
          : DEFAULT_EXPIRES_IN_SECONDS),
      allowedMimeTypes:
        override?.allowedMimeTypes ??
        (envMimeTypes.length > 0 ? envMimeTypes : ALLOWED_IMAGE_MIME_TYPES),
      publicCdnUrl:
        override?.publicCdnUrl ?? process.env.STORAGE_PUBLIC_CDN_URL,
    };
  }

  private createS3Client(config: StorageConfig): S3Client {
    const hasExplicitCredentials = Boolean(
      config.accessKeyId && config.secretAccessKey,
    );

    return new S3Client({
      region: config.region,
      ...(hasExplicitCredentials
        ? {
            credentials: {
              accessKeyId: config.accessKeyId!,
              secretAccessKey: config.secretAccessKey!,
            },
          }
        : {}),
    });
  }
}
