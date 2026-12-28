import { Module } from '@nestjs/common';
import { AuthModule } from '../../modules/auth/auth.module.js';
import { LocalSharpFallbackService } from '../storage/optimization/local-sharp-fallback.service.js';
import { IMAGE_OPTIMIZER_PORT } from './ports/image-optimizer.port.js';
import { MEDIA_STORAGE_PORT } from './ports/media-storage.port.js';
import { SharpWebpOptimizer } from '../storage/optimization/sharp-webp.optimizer.js';
import { StorageController } from './storage.controller.js';
import { StorageService } from './storage.service.js';

@Module({
  imports: [AuthModule],
  controllers: [StorageController],
  providers: [
    StorageService,
    {
      provide: MEDIA_STORAGE_PORT,
      useExisting: StorageService,
    },
    SharpWebpOptimizer,
    {
      provide: IMAGE_OPTIMIZER_PORT,
      useExisting: SharpWebpOptimizer,
    },
    LocalSharpFallbackService,
  ],
  exports: [
    MEDIA_STORAGE_PORT,
    StorageService,
    IMAGE_OPTIMIZER_PORT,
    SharpWebpOptimizer,
    LocalSharpFallbackService,
  ],
})
export class StorageModule {}
