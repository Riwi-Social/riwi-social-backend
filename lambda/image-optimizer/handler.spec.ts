import {
  GetObjectCommand,
  PutObjectCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildOptimizedKey, handler } from './handler.js';

const { sharpMock, toBufferMock, webpMock, rotateMock } = vi.hoisted(() => {
  const toBuffer = vi.fn();
  const webp = vi.fn(() => ({ toBuffer }));
  const rotate = vi.fn(() => ({ webp }));
  const sharpFactory = vi.fn(() => ({ rotate }));

  return {
    sharpMock: sharpFactory,
    toBufferMock: toBuffer,
    webpMock: webp,
    rotateMock: rotate,
  };
});

vi.mock('sharp', () => ({
  default: sharpMock,
}));

describe('lambda/image-optimizer handler (HU-05)', () => {
  const sendMock = vi.fn();
  const mockS3Client = { send: sendMock } as unknown as S3Client;

  beforeEach(() => {
    vi.clearAllMocks();
    toBufferMock.mockResolvedValue(Buffer.from('optimized-webp-image'));
  });

  it('builds the corresponding uploads/optimized/...webp key', () => {
    expect(buildOptimizedKey('uploads/raw/post/user-1/foto.png')).toBe(
      'uploads/optimized/post/user-1/foto.webp',
    );
    expect(buildOptimizedKey('uploads/raw/avatar/user-1/mi%20foto.jpeg')).toBe(
      'uploads/optimized/avatar/user-1/mi foto.webp',
    );
  });

  it('downloads from uploads/raw/, converts with sharp to webp, and uploads to uploads/optimized/', async () => {
    const rawBytes = new Uint8Array([1, 2, 3, 4]);
    sendMock
      .mockResolvedValueOnce({
        Body: {
          transformToByteArray: vi.fn().mockResolvedValue(rawBytes),
        },
      })
      .mockResolvedValueOnce({});

    await handler(
      {
        Records: [
          {
            s3: {
              bucket: { name: 'riwi-social-bucket' },
              object: { key: 'uploads/raw/post/user-1/sample.jpg' },
            },
          },
        ],
      },
      { s3Client: mockS3Client, webpQuality: 80 },
    );

    expect(sendMock).toHaveBeenCalledTimes(2);
    expect(sendMock.mock.calls[0]?.[0]).toBeInstanceOf(GetObjectCommand);
    expect(sendMock.mock.calls[0]?.[0].input).toEqual({
      Bucket: 'riwi-social-bucket',
      Key: 'uploads/raw/post/user-1/sample.jpg',
    });

    expect(sharpMock).toHaveBeenCalledWith(Buffer.from(rawBytes));
    expect(rotateMock).toHaveBeenCalledTimes(1);
    expect(webpMock).toHaveBeenCalledWith({ quality: 80 });

    expect(sendMock.mock.calls[1]?.[0]).toBeInstanceOf(PutObjectCommand);
    expect(sendMock.mock.calls[1]?.[0].input).toEqual({
      Bucket: 'riwi-social-bucket',
      Key: 'uploads/optimized/post/user-1/sample.webp',
      Body: Buffer.from('optimized-webp-image'),
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000, immutable',
    });
  });

  it('skips records whose key does not start with uploads/raw/', async () => {
    await handler(
      {
        Records: [
          {
            s3: {
              bucket: { name: 'riwi-social-bucket' },
              object: { key: 'uploads/optimized/post/user-1/already.webp' },
            },
          },
        ],
      },
      { s3Client: mockS3Client },
    );

    expect(sendMock).not.toHaveBeenCalled();
    expect(sharpMock).not.toHaveBeenCalled();
  });
});
