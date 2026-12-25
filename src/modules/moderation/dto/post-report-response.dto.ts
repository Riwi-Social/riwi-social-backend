import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PostStatus } from '../../../shared/enums/domain.enums.js';

export class PostReportResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  postId!: string | null;

  @ApiProperty({ format: 'uuid' })
  reportedById!: string;

  @ApiProperty()
  reason!: string;

  @ApiProperty()
  postContentSnapshot!: string;

  @ApiPropertyOptional({ nullable: true })
  aiVerdict!: string | null;

  @ApiPropertyOptional({ nullable: true })
  humanVerdict!: string | null;

  @ApiProperty({ enum: PostStatus })
  postStatus!: PostStatus;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}
