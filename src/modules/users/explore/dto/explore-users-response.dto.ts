import { ApiProperty } from '@nestjs/swagger';

export class ExploreUserDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  fullName!: string;

  @ApiProperty({ nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ nullable: true, format: 'uuid' })
  academicGroupId!: string | null;

  @ApiProperty({ type: [String] })
  skills!: string[];
}

export class ExploreUsersResponseDto {
  @ApiProperty({ type: [ExploreUserDto] })
  data!: ExploreUserDto[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  total!: number;
}
