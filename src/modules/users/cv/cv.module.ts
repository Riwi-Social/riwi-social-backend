import { Module } from '@nestjs/common';
import { PdfModule } from '../../../integrations/pdf/pdf.module.js';
import { AuthModule } from '../../auth/auth.module.js';
import { CvAccessGuard } from './cv-access.guard.js';
import { CvController } from './cv.controller.js';
import { CvService } from './cv.service.js';
import { CV_DATA_PORT } from './ports/cv-data.port.js';
import { TypeOrmCvDataRepository } from './typeorm-cv-data.repository.js';

@Module({
  imports: [AuthModule, PdfModule],
  controllers: [CvController],
  providers: [
    CvService,
    CvAccessGuard,
    TypeOrmCvDataRepository,
    { provide: CV_DATA_PORT, useExisting: TypeOrmCvDataRepository },
  ],
})
export class CvModule {}
