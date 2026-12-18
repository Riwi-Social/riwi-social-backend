import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { CvLanguage } from '../../../integrations/pdf/cv-profile.types.js';
import { PdfGeneratorService } from '../../../integrations/pdf/pdf-generator.service.js';
import { CV_DATA_PORT, type CvDataPort } from './ports/cv-data.port.js';

export interface GeneratedCv {
  buffer: Buffer;
  fileName: string;
}

@Injectable()
export class CvService {
  constructor(
    @Inject(CV_DATA_PORT) private readonly cvData: CvDataPort,
    private readonly pdfGenerator: PdfGeneratorService,
  ) {}

  async generate(userId: string, lang: CvLanguage): Promise<GeneratedCv> {
    const profile = await this.cvData.findProfile(userId);
    if (!profile) {
      throw new NotFoundException('User not found.');
    }
    const buffer = await this.pdfGenerator.generateCv(profile, lang);
    const slug = profile.fullName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    return { buffer, fileName: `cv-${slug || 'user'}-${lang}.pdf` };
  }
}
