import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

export enum LeaderConfirmationDecision {
  CONFIRM = 'CONFIRM',
  REJECT = 'REJECT',
}

export class LeaderConfirmationDto {
  @ApiProperty({ enum: LeaderConfirmationDecision })
  @IsEnum(LeaderConfirmationDecision)
  decision!: LeaderConfirmationDecision;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  newLeaderId?: string;
}
