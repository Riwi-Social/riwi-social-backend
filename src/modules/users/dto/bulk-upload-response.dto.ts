import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Role,
  TlArea,
  UserStatus,
} from '../../../shared/enums/domain.enums.js';

export type BulkUploadErrorField =
  | 'fullName'
  | 'email'
  | 'role'
  | 'documentNumber'
  | 'tlArea'
  | 'academicGroupId'
  | 'csv';

export class BulkUploadRowErrorDto {
  @ApiProperty({ example: 3, description: '1-based CSV row number' })
  row!: number;

  @ApiProperty({
    enum: ['fullName', 'email', 'role', 'tlArea', 'academicGroupId', 'csv'],
    example: 'email',
  })
  field!: BulkUploadErrorField;

  @ApiProperty({ example: 'dup@riwi.io' })
  value!: string;

  @ApiProperty({ example: 'Duplicate email in CSV or database' })
  reason!: string;
}

export class BulkUploadCreatedUserDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Freddy Villa' })
  fullName!: string;

  @ApiProperty({ example: 'freddy.villa@riwi.io' })
  email!: string;

  @ApiProperty({ enum: Role, example: Role.CODER })
  role!: Role;

  @ApiPropertyOptional({ enum: TlArea, nullable: true, example: null })
  tlArea!: TlArea | null;

  @ApiProperty({ enum: UserStatus, example: UserStatus.ACTIVE })
  status!: UserStatus;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  academicGroupId!: string | null;
}

export class BulkUploadSuccessResponseDto {
  @ApiProperty({ example: 2 })
  createdCount!: number;

  @ApiProperty({ type: [BulkUploadCreatedUserDto] })
  users!: BulkUploadCreatedUserDto[];
}

export class BulkUploadFailureResponseDto {
  @ApiProperty({ example: 'Bulk upload failed. No users were created.' })
  message!: string;

  @ApiProperty({ type: [BulkUploadRowErrorDto] })
  errors!: BulkUploadRowErrorDto[];
}
