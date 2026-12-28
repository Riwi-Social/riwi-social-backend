import { ArrayUnique, IsArray, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateShowcaseSelectionsDto {
  @ApiProperty({
    type: [String],
    format: 'uuid',
    description:
      'Complete list of candidate UUIDs selected for interview within this shortlist',
  })
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  coderIds!: string[];
}
