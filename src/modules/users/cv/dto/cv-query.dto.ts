import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  CV_LANGUAGES,
  DEFAULT_CV_LANGUAGE,
  type CvLanguage,
} from '../../../../integrations/pdf/cv-profile.types.js';

export class CvQueryDto {
  @ApiPropertyOptional({ enum: CV_LANGUAGES, default: DEFAULT_CV_LANGUAGE })
  @IsOptional()
  @IsIn(CV_LANGUAGES)
  lang: CvLanguage = DEFAULT_CV_LANGUAGE;

  /** Read by CvAccessGuard; declared so the global whitelist accepts it. */
  @ApiPropertyOptional({ description: 'Corporate shortlist share token.' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  shortlistToken?: string;
}
