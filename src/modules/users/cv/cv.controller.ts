import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CvAccessGuard } from './cv-access.guard.js';
import { CvService } from './cv.service.js';
import { CvQueryDto } from './dto/cv-query.dto.js';

@ApiTags('users')
@Controller('users')
export class CvController {
  constructor(private readonly cvService: CvService) {}

  @Get(':id/cv')
  @UseGuards(CvAccessGuard)
  @ApiBearerAuth()
  @ApiProduces('application/pdf')
  @ApiOperation({ summary: 'Generate and download a CV as PDF (RN-13).' })
  async downloadCv(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: CvQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { buffer, fileName } = await this.cvService.generate(id, query.lang);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Cache-Control': 'private, no-store',
    });
    return new StreamableFile(buffer);
  }
}
