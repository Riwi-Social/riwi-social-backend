import { Module } from '@nestjs/common';
import { PdfGeneratorService } from './pdf-generator.service.js';

@Module({
  providers: [PdfGeneratorService],
  exports: [PdfGeneratorService],
})
export class PdfModule {}
