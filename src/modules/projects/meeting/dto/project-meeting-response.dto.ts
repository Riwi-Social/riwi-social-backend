import { ApiProperty } from '@nestjs/swagger';

export class ProjectMeetingResponseDto {
  @ApiProperty({ format: 'uuid' })
  projectId!: string;

  @ApiProperty()
  projectTitle!: string;

  @ApiProperty()
  roomName!: string;

  @ApiProperty()
  meetingRoomUrl!: string;

  @ApiProperty()
  jitsiDomain!: string;

  @ApiProperty()
  excalidrawEnabled!: boolean;

  @ApiProperty()
  participantDisplayName!: string;

  @ApiProperty()
  participantRole!: string;
}
