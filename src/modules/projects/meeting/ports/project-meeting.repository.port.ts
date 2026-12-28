export const PROJECT_MEETING_REPOSITORY_PORT = Symbol(
  'PROJECT_MEETING_REPOSITORY_PORT',
);

export interface ProjectMeetingContext {
  projectId: string;
  projectTitle: string;
  cohortId: string;
  conversationId: string | null;
  meetingRoomUrl: string | null;
  isApprovedMember: boolean;
  participantDisplayName: string;
}

export interface ProjectMeetingRepositoryPort {
  findProjectMeetingContext(
    projectId: string,
    userId: string,
  ): Promise<ProjectMeetingContext | null>;
  persistMeetingRoomUrlIfEmpty(
    conversationId: string,
    meetingRoomUrl: string,
  ): Promise<string>;
}
