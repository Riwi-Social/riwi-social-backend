import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  AcademicGroupType,
  TlArea,
} from '../../../../shared/enums/domain.enums.js';

export class CreateAcademicGroupDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  cohortId!: string;

  @ApiProperty({ example: 'Clan Hopper' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ enum: AcademicGroupType })
  @IsEnum(AcademicGroupType)
  type!: AcademicGroupType;

  @ApiPropertyOptional({ enum: TlArea, nullable: true })
  @IsOptional()
  @IsEnum(TlArea)
  specialty?: TlArea | null;

  @ApiProperty({ minimum: 1, example: 2 })
  @IsInt()
  @Min(1)
  minTeamSize!: number;

  @ApiProperty({ minimum: 1, example: 5 })
  @IsInt()
  @Min(1)
  maxTeamSize!: number;
}
