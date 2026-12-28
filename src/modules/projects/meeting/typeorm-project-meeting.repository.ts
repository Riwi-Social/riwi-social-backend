import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import {
  ConversationType,
  ProjectMemberStatus,
} from '../../../shared/enums/domain.enums.js';
import type {
  ProjectMeetingContext,
  ProjectMeetingRepositoryPort,
} from './ports/project-meeting.repository.port.js';

interface ProjectContextRow {
  project_id: string;
  project_title: string;
  cohort_id: string;
  conversation_id: string | null;
  meeting_room_url: string | null;
  is_approved_member: boolean;
  participant_display_name: string | null;
}

@Injectable()
export class TypeOrmProjectMeetingRepository implements ProjectMeetingRepositoryPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findProjectMeetingContext(
    projectId: string,
    userId: string,
  ): Promise<ProjectMeetingContext | null> {
    const rows = await this.dataSource.query<ProjectContextRow[]>(
      `SELECT p.id AS project_id,
              p.title AS project_title,
              ag.cohort_id,
              c.id AS conversation_id,
              c.meeting_room_url,
              EXISTS (
                SELECT 1 FROM project_members pm
                 WHERE pm.project_id = p.id
                   AND pm.user_id = $2
                   AND pm.status = $3
              ) AS is_approved_member,
              (SELECT u.full_name FROM users u WHERE u.id = $2) AS participant_display_name
         FROM projects p
         JOIN academic_groups ag ON ag.id = p.academic_group_id
         LEFT JOIN conversations c
                ON c.project_id = p.id
               AND c.type = $4
        WHERE p.id = $1
        LIMIT 1`,
      [
        projectId,
        userId,
        ProjectMemberStatus.APPROVED,
        ConversationType.PROJECT,
      ],
    );

    const row = rows[0];
    if (!row) return null;

    return {
      projectId: row.project_id,
      projectTitle: row.project_title,
      cohortId: row.cohort_id,
      conversationId: row.conversation_id,
      meetingRoomUrl: row.meeting_room_url,
      isApprovedMember: row.is_approved_member,
      participantDisplayName: row.participant_display_name ?? 'Riwi Member',
    };
  }

  async persistMeetingRoomUrlIfEmpty(
    conversationId: string,
    meetingRoomUrl: string,
  ): Promise<string> {
    await this.dataSource.query(
      `UPDATE conversations
          SET meeting_room_url = COALESCE(meeting_room_url, $2)
        WHERE id = $1`,
      [conversationId, meetingRoomUrl],
    );

    const rows = await this.dataSource.query<
      { meeting_room_url: string | null }[]
    >(`SELECT meeting_room_url FROM conversations WHERE id = $1`, [
      conversationId,
    ]);

    return rows[0]?.meeting_room_url ?? meetingRoomUrl;
  }
}
