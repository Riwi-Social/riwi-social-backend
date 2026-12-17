export const IMAGE_OPTIMIZER_PORT = Symbol('IMAGE_OPTIMIZER_PORT');

export interface WebpOptimizeOptions {
  quality?: number;
  maxWidth?: number;
  maxHeight?: number;
}

export interface OptimizedImageResult {
  buffer: Buffer;
  contentType: 'image/webp';
  extension: 'webp';
  width?: number;
  height?: number;
}

export interface ImageOptimizerPort {
  optimizeToWebp(
    sourceBuffer: Buffer,
    options?: WebpOptimizeOptions,
  ): Promise<OptimizedImageResult>;
}
