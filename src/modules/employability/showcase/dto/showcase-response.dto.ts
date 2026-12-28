import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ShowcaseBadgeDto {
  @ApiProperty()
  name!: string;

  @ApiProperty()
  description!: string;

  @ApiPropertyOptional({ nullable: true })
  iconUrl!: string | null;

  @ApiProperty({ format: 'date-time' })
  awardedAt!: string;
}

export class ShowcaseProjectDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiPropertyOptional({ nullable: true })
  githubRepoUrl!: string | null;

  @ApiPropertyOptional({ nullable: true })
  deployUrl!: string | null;

  @ApiProperty()
  projectRole!: string;
}

export class ShowcaseCandidateDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  fullName!: string;

  @ApiPropertyOptional({ nullable: true })
  avatarUrl!: string | null;

  @ApiProperty()
  role!: string;

  @ApiPropertyOptional({ nullable: true })
  cohortName!: string | null;

  @ApiPropertyOptional({ nullable: true })
  academicGroupName!: string | null;

  @ApiPropertyOptional({ nullable: true })
  bioEs!: string | null;

  @ApiPropertyOptional({ nullable: true })
  bioEn!: string | null;

  @ApiPropertyOptional({ nullable: true })
  githubUrl!: string | null;

  @ApiPropertyOptional({ nullable: true })
  linkedinUrl!: string | null;

  @ApiProperty({ type: [String] })
  skills!: string[];

  @ApiProperty({ type: [ShowcaseBadgeDto] })
  badges!: ShowcaseBadgeDto[];

  @ApiProperty({ type: [ShowcaseProjectDto] })
  projects!: ShowcaseProjectDto[];

  @ApiProperty()
  selectedForInterview!: boolean;
}

export class ShowcaseResponseDto {
  @ApiProperty()
  companyName!: string;

  @ApiProperty({ format: 'date-time' })
  expiresAt!: string;

  @ApiProperty({ type: [ShowcaseCandidateDto] })
  candidates!: ShowcaseCandidateDto[];
}

export class ShowcaseSelectionsResponseDto {
  @ApiProperty()
  companyName!: string;

  @ApiProperty({ type: [String], format: 'uuid' })
  selectedCoderIds!: string[];

  @ApiProperty()
  notifiedAdminCount!: number;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}
