import { Module } from '@nestjs/common';
import { MEDIA_STORAGE_PORT } from './ports/media-storage.port.js';
import { StorageController } from './storage.controller.js';
import { StorageService } from './storage.service.js';

@Module({
  controllers: [StorageController],
  providers: [
    StorageService,
    {
      provide: MEDIA_STORAGE_PORT,
      useExisting: StorageService,
    },
  ],
  exports: [MEDIA_STORAGE_PORT, StorageService],
})
export class StorageModule {}
