import { ApiProperty } from '@nestjs/swagger';
import { TlArea } from '../../../../shared/enums/domain.enums.js';

export class AcademicGroupTlAssignmentDto {
  @ApiProperty({ format: 'uuid' })
  tlId!: string;

  @ApiProperty()
  fullName!: string;

  @ApiProperty({ enum: TlArea })
  area!: TlArea;
}
