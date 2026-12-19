import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Role, TlArea } from '../../../shared/enums/domain.enums.js';
import { Transform } from 'class-transformer';

const toUpperTrimmedEnum = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

export class CreateUserDto {
  @ApiProperty({ example: 'Freddy Villa' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  fullName!: string;

  @ApiProperty({ example: 'freddy.villa@riwi.io' })
  @IsEmail()
  @MaxLength(180)
  email!: string;

  @ApiProperty({ enum: Role, example: Role.CODER })
  @Transform(toUpperTrimmedEnum)
  @IsEnum(Role)
  role!: Role;

  @ApiProperty({
    description: 'Número de documento de identidad',
    example: '1045678901',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(8)
  @MaxLength(10)
  documentNumber!: string;

  @ApiPropertyOptional({ enum: TlArea, nullable: true, example: TlArea.DEV })
  @IsOptional()
  @Transform(({ value }) =>
    value === null || value === undefined || value === ''
      ? null
      : toUpperTrimmedEnum({ value }),
  )
  @IsEnum(TlArea)
  tlArea?: TlArea | null;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  academicGroupId?: string | null;
}

export interface BulkUploadRowError {
  row: number;
  field: 'fullName' | 'email' | 'role' | 'tlArea' | 'academicGroupId' | 'csv';
  value: string;
  reason: string;
}

export interface BulkUploadFailureResponse {
  message: string;
  errors: BulkUploadRowError[];
}
