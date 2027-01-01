import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsUUID } from 'class-validator';
import { TlArea } from '../../../../shared/enums/domain.enums.js';

export class AssignAcademicGroupTlDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  tlId!: string;

  @ApiProperty({ enum: TlArea })
  @IsEnum(TlArea)
  area!: TlArea;
}
