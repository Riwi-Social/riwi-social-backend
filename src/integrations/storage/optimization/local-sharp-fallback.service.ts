import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  IMAGE_OPTIMIZER_PORT,
  type ImageOptimizerPort,
} from '../ports/image-optimizer.port.js';

export interface LocalFallbackInput {
  rawKey: string;
  sourceBuffer?: Buffer;
  localRootDir?: string;
  quality?: number;
}

export interface LocalFallbackOutput {
  optimizedKey: string;
  outputPath: string;
  sizeBytes: number;
}

@Injectable()
export class LocalSharpFallbackService {
  constructor(
    @Inject(IMAGE_OPTIMIZER_PORT)
    private readonly optimizer: ImageOptimizerPort,
  ) {}

  isEnabled(): boolean {
    return process.env.STORAGE_LOCAL_SHARP_FALLBACK === 'true';
  }

  toOptimizedKey(rawKey: string): string {
    const normalized = rawKey.replace(/^uploads\/raw\//, 'uploads/optimized/');
    const currentExt = extname(normalized);
    return currentExt
      ? `${normalized.slice(0, -currentExt.length)}.webp`
      : `${normalized}.webp`;
  }

  async optimizeLocal(input: LocalFallbackInput): Promise<LocalFallbackOutput> {
    if (!this.isEnabled()) {
      throw new ServiceUnavailableException(
        'Local Sharp fallback is disabled. Set STORAGE_LOCAL_SHARP_FALLBACK=true to enable it.',
      );
    }

    const baseDir = resolve(
      input.localRootDir ?? process.env.STORAGE_LOCAL_DIR ?? '.tmp/storage',
    );
    const optimizedKey = this.toOptimizedKey(input.rawKey);
    const outputPath = join(baseDir, optimizedKey);

    const bufferToProcess =
      input.sourceBuffer ?? (await readFile(join(baseDir, input.rawKey)));

    const optimized = await this.optimizer.optimizeToWebp(bufferToProcess, {
      quality: input.quality,
    });

    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, optimized.buffer);

    return {
      optimizedKey,
      outputPath,
      sizeBytes: optimized.buffer.byteLength,
    };
  }
}
