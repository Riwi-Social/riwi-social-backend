import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { S3Client } from '@aws-sdk/client-s3';
import { StorageService } from '../storage.service.js';

const { getSignedUrlMock } = vi.hoisted(() => ({
  getSignedUrlMock: vi.fn(),
}));

vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: getSignedUrlMock,
}));

describe('StorageService (HU-05)', () => {
  const mockS3Client = {} as unknown as S3Client;
  let service: StorageService;

  beforeEach(() => {
    vi.clearAllMocks();
    getSignedUrlMock.mockResolvedValue(
      'https://signed-upload-url.example.com/put',
    );

    service = new StorageService(
      {
        region: 'us-east-1',
        bucket: 'riwi-social-media-test',
        maxFileSizeBytes: 5 * 1024 * 1024,
        expiresInSeconds: 300,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        publicCdnUrl: 'https://cdn.example.com',
      },
      mockS3Client,
    );
  });

  it('generates a presigned PUT URL with raw and optimized WebP keys for a valid image', async () => {
    const result = await service.createPresignedUploadUrl(
      {
        fileName: 'photo.png',
        mimeType: 'image/png',
        fileSize: 1024 * 512,
        context: 'avatar',
      },
      'user-123',
    );

    expect(result.method).toBe('PUT');
    expect(result.uploadUrl).toBe('https://signed-upload-url.example.com/put');
    expect(result.key).toMatch(
      /^uploads\/raw\/avatar\/user-123\/[0-9a-f-]+\.png$/,
    );
    expect(result.optimizedKey).toMatch(
      /^uploads\/optimized\/avatar\/user-123\/[0-9a-f-]+\.webp$/,
    );
    expect(result.optimizedUrl).toMatch(
      /^https:\/\/cdn\.example\.com\/uploads\/optimized\/avatar\/user-123\/[0-9a-f-]+\.webp$/,
    );
    expect(result.expiresIn).toBe(300);
    expect(result.maxFileSizeBytes).toBe(5 * 1024 * 1024);
    expect(getSignedUrlMock).toHaveBeenCalledTimes(1);
  });

  it('rejects unsupported MIME types with BadRequestException', async () => {
    await expect(
      service.createPresignedUploadUrl({
        fileName: 'doc.pdf',
        mimeType: 'application/pdf' as never,
        fileSize: 1024,
        context: 'post',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(getSignedUrlMock).not.toHaveBeenCalled();
  });

  it('rejects files exceeding maxFileSizeBytes or with non-positive size', async () => {
    await expect(
      service.createPresignedUploadUrl({
        fileName: 'huge.jpg',
        mimeType: 'image/jpeg',
        fileSize: 5 * 1024 * 1024 + 1,
        context: 'post',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createPresignedUploadUrl({
        fileName: 'empty.jpg',
        mimeType: 'image/jpeg',
        fileSize: 0,
        context: 'post',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(getSignedUrlMock).not.toHaveBeenCalled();
  });
});
