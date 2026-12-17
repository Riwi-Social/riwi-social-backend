import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { ServiceUnavailableException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ImageOptimizerPort } from '../ports/image-optimizer.port.js';
import { LocalSharpFallbackService } from '../optimization/local-sharp-fallback.service.js';
import { SharpWebpOptimizer } from '../optimization/sharp-webp.optimizer.js';

const { sharpMock, toBufferMock, webpMock, resizeMock, rotateMock } =
  vi.hoisted(() => {
    const toBuffer = vi.fn();
    const webp = vi.fn(() => ({ toBuffer }));
    const resize = vi.fn(() => ({ webp, resize, toBuffer }));
    const rotate = vi.fn(() => ({ webp, resize, toBuffer }));
    const sharpFactory = vi.fn(() => ({ rotate, webp, resize, toBuffer }));

    return {
      sharpMock: sharpFactory,
      toBufferMock: toBuffer,
      webpMock: webp,
      resizeMock: resize,
      rotateMock: rotate,
    };
  });

vi.mock('sharp', () => ({
  default: sharpMock,
}));

describe('SharpWebpOptimizer', () => {
  const optimizer = new SharpWebpOptimizer();

  beforeEach(() => {
    vi.clearAllMocks();
    toBufferMock.mockResolvedValue({
      data: Buffer.from('fake-webp-bytes'),
      info: { width: 800, height: 600 },
    });
  });

  it('rotates, converts to WebP with default quality, and returns metadata', async () => {
    const inputBuffer = Buffer.from('raw-image-bytes');
    const result = await optimizer.optimizeToWebp(inputBuffer);

    expect(sharpMock).toHaveBeenCalledWith(inputBuffer);
    expect(rotateMock).toHaveBeenCalledTimes(1);
    expect(webpMock).toHaveBeenCalledWith({ quality: 80 });
    expect(result).toEqual({
      buffer: Buffer.from('fake-webp-bytes'),
      contentType: 'image/webp',
      extension: 'webp',
      width: 800,
      height: 600,
    });
  });

  it('applies resize inside bounds without enlargement when maxWidth/maxHeight are passed', async () => {
    await optimizer.optimizeToWebp(Buffer.from('raw-image-bytes'), {
      quality: 75,
      maxWidth: 1200,
      maxHeight: 900,
    });

    expect(resizeMock).toHaveBeenCalledWith({
      width: 1200,
      height: 900,
      fit: 'inside',
      withoutEnlargement: true,
    });
    expect(webpMock).toHaveBeenCalledWith({ quality: 75 });
  });
});

describe('LocalSharpFallbackService', () => {
  const originalEnv = { ...process.env };
  let tempDir: string;
  let mockOptimizer: ImageOptimizerPort;
  let service: LocalSharpFallbackService;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    tempDir = await mkdtemp(join(tmpdir(), 'riwi-sharp-fallback-'));

    mockOptimizer = {
      optimizeToWebp: vi.fn().mockResolvedValue({
        buffer: Buffer.from('optimized-webp-content'),
        contentType: 'image/webp',
        extension: 'webp',
        width: 400,
        height: 400,
      }),
    };

    service = new LocalSharpFallbackService(mockOptimizer);
  });

  afterEach(async () => {
    process.env = { ...originalEnv };
    await rm(tempDir, { recursive: true, force: true });
  });

  it('throws ServiceUnavailableException when STORAGE_LOCAL_SHARP_FALLBACK is not true', async () => {
    process.env.STORAGE_LOCAL_SHARP_FALLBACK = 'false';

    await expect(
      service.optimizeLocal({
        rawKey: 'uploads/raw/avatar/user-1/photo.png',
        sourceBuffer: Buffer.from('raw-bytes'),
        localRootDir: tempDir,
      }),
    ).rejects.toThrow(ServiceUnavailableException);

    expect(mockOptimizer.optimizeToWebp).not.toHaveBeenCalled();
  });

  it('converts raw file to uploads/optimized/...webp when fallback is enabled', async () => {
    process.env.STORAGE_LOCAL_SHARP_FALLBACK = 'true';

    const rawKey = 'uploads/raw/post/user-1/imagen.jpg';
    const sourceFilePath = join(tempDir, rawKey);
    await mkdir(dirname(sourceFilePath), { recursive: true });
    await writeFile(sourceFilePath, Buffer.from('source-jpg'));

    const output = await service.optimizeLocal({
      rawKey,
      localRootDir: tempDir,
      quality: 82,
    });

    expect(output.optimizedKey).toBe(
      'uploads/optimized/post/user-1/imagen.webp',
    );
    expect(output.sizeBytes).toBe(
      Buffer.from('optimized-webp-content').byteLength,
    );
    expect(mockOptimizer.optimizeToWebp).toHaveBeenCalledWith(
      Buffer.from('source-jpg'),
      {
        quality: 82,
      },
    );

    const writtenBuffer = await readFile(output.outputPath);
    expect(writtenBuffer).toEqual(Buffer.from('optimized-webp-content'));
  });
});
