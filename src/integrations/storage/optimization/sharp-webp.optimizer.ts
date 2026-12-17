import { Injectable } from '@nestjs/common';
import sharp from 'sharp';
import type {
  ImageOptimizerPort,
  OptimizedImageResult,
  WebpOptimizeOptions,
} from '../ports/image-optimizer.port.js';

const DEFAULT_WEBP_QUALITY = 80;

@Injectable()
export class SharpWebpOptimizer implements ImageOptimizerPort {
  async optimizeToWebp(
    sourceBuffer: Buffer,
    options?: WebpOptimizeOptions,
  ): Promise<OptimizedImageResult> {
    const quality = options?.quality ?? DEFAULT_WEBP_QUALITY;

    let pipeline = sharp(sourceBuffer).rotate();

    if (options?.maxWidth || options?.maxHeight) {
      pipeline = pipeline.resize({
        width: options.maxWidth,
        height: options.maxHeight,
        fit: 'inside',
        withoutEnlargement: true,
      });
    }

    const { data, info } = await pipeline
      .webp({ quality })
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: data,
      contentType: 'image/webp',
      extension: 'webp',
      width: info.width,
      height: info.height,
    };
  }
}
