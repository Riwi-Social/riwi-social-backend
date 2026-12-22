import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { UserStatus } from '../../../shared/enums/domain.enums.js';
import type {
  DeactivateUserResult,
  UsersLifecycleRepositoryPort,
} from './ports/users-lifecycle.repository.port.js';

interface UserStatusRow {
  id: string;
  status: UserStatus;
}

@Injectable()
export class TypeOrmUsersLifecycleRepository implements UsersLifecycleRepositoryPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async deactivateUser(userId: string): Promise<DeactivateUserResult> {
    return this.dataSource.transaction(async (manager) => {
      const users = await manager.query<UserStatusRow[]>(
        `SELECT id, status
           FROM users
          WHERE id = $1
          FOR UPDATE`,
        [userId],
      );
      const user = users[0];
      if (!user) return { kind: 'not-found' } as const;

      if (user.status === UserStatus.INACTIVE) {
        return {
          kind: 'already-inactive',
          user: {
            id: user.id,
            status: user.status,
            releasedMembershipCount: 0,
          },
        } as const;
      }

      await manager.query(
        `UPDATE users
            SET status = $2::user_status_enum
          WHERE id = $1`,
        [userId, UserStatus.INACTIVE],
      );

      const released = await manager.query<
        { released_membership_count: string }[]
      >(
        `WITH released AS (
           UPDATE project_members pm
              SET status = 'RELEASED'::project_member_status_enum
             FROM projects p
            WHERE pm.project_id = p.id
              AND pm.user_id = $1
              AND pm.status::text IN ('PENDING', 'APPROVED')
              AND p.status::text IN ('RECRUITING', 'IN_PROGRESS')
           RETURNING pm.id
         )
         SELECT COUNT(*)::text AS released_membership_count
           FROM released`,
        [userId],
      );

      const activeLeaderProjects = await manager.query<
        { id: string; academic_group_id: string }[]
      >(
        `SELECT id, academic_group_id
           FROM projects
          WHERE leader_id = $1
            AND status::text IN ('RECRUITING', 'IN_PROGRESS')
          FOR UPDATE`,
        [userId],
      );

      for (const project of activeLeaderProjects) {
        const candidates = await manager.query<{ id: string }[]>(
          `SELECT pm.user_id AS id
             FROM project_members pm
            WHERE pm.project_id = $1
              AND pm.status = 'APPROVED'::project_member_status_enum
              AND pm.user_id <> $2
            ORDER BY pm.created_at ASC
            LIMIT 1`,
          [project.id, userId],
        );
        const candidate = candidates[0];
        if (!candidate) continue;

        await manager.query(
          `INSERT INTO leader_reassignment_proposals
             (project_id, previous_leader_id, proposed_leader_id, status)
           SELECT $1, $2, $3, 'PENDING'
            WHERE NOT EXISTS (
              SELECT 1 FROM leader_reassignment_proposals
               WHERE project_id = $1 AND status = 'PENDING'
            )
           ON CONFLICT DO NOTHING`,
          [project.id, userId, candidate.id],
        );

        await manager.query(
          `INSERT INTO notifications (user_id, title, content, link_url)
           SELECT u.id,
                  'Leader reassignment pending',
                  'A leader reassignment proposal requires your confirmation.',
                  $2
             FROM users u
             JOIN academic_group_tls agt ON agt.tl_id = u.id
            WHERE agt.academic_group_id = $1
              AND agt.area = 'DEV'::tl_area_enum
              AND u.role = 'TL'::role_enum
              AND u.status = 'ACTIVE'::user_status_enum`,
          [
            project.academic_group_id,
            `/projects/${project.id}/leader-confirmation`,
          ],
        );
      }

      return {
        kind: 'deactivated',
        user: {
          id: user.id,
          status: UserStatus.INACTIVE,
          releasedMembershipCount: Number(
            released[0]?.released_membership_count ?? 0,
          ),
        },
      } as const;
    });
  }

  async resolveLeaderReassignment(
    projectId: string,
    tlId: string,
    decision: 'CONFIRM' | 'REJECT',
    newLeaderId?: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const projects = await manager.query<
        { id: string; academic_group_id: string }[]
      >(
        `SELECT id, academic_group_id
           FROM projects
          WHERE id = $1
          FOR UPDATE`,
        [projectId],
      );
      const project = projects[0];
      if (!project) return { kind: 'not-found' } as const;

      const devTls = await manager.query<{ id: string }[]>(
        `SELECT agt.tl_id AS id
           FROM academic_group_tls agt
          WHERE agt.academic_group_id = $1
            AND agt.tl_id = $2
            AND agt.area = 'DEV'::tl_area_enum
            AND EXISTS (
              SELECT 1 FROM users
               WHERE id = $2
                 AND role = 'TL'::role_enum
                 AND status = 'ACTIVE'::user_status_enum
            )`,
        [project.academic_group_id, tlId],
      );
      if (devTls.length === 0) return { kind: 'not-dev-tl' } as const;

      const proposals = await manager.query<
        { id: string; proposed_leader_id: string }[]
      >(
        `SELECT id, proposed_leader_id
           FROM leader_reassignment_proposals
          WHERE project_id = $1 AND status = 'PENDING'
          FOR UPDATE`,
        [projectId],
      );
      const proposal = proposals[0];
      if (!proposal) return { kind: 'no-pending-proposal' } as const;

      let leaderId = proposal.proposed_leader_id;
      if (decision === 'REJECT') {
        if (!newLeaderId) return { kind: 'invalid-new-leader' } as const;

        const manualMembers = await manager.query<{ id: string }[]>(
          `SELECT pm.user_id AS id
             FROM project_members pm
             JOIN users u ON u.id = pm.user_id
            WHERE pm.project_id = $1
              AND pm.user_id = $2
              AND pm.status = 'APPROVED'::project_member_status_enum
              AND u.status = 'ACTIVE'::user_status_enum`,
          [projectId, newLeaderId],
        );
        if (manualMembers.length === 0) {
          return { kind: 'invalid-new-leader' } as const;
        }
        leaderId = newLeaderId;
      } else {
        const proposedMembers = await manager.query<{ id: string }[]>(
          `SELECT pm.user_id AS id
             FROM project_members pm
             JOIN users u ON u.id = pm.user_id
            WHERE pm.project_id = $1
              AND pm.user_id = $2
              AND pm.status = 'APPROVED'::project_member_status_enum
              AND u.status = 'ACTIVE'::user_status_enum`,
          [projectId, leaderId],
        );
        if (proposedMembers.length === 0) {
          return { kind: 'invalid-new-leader' } as const;
        }
      }

      await manager.query(
        `UPDATE projects
            SET leader_id = $2
          WHERE id = $1`,
        [projectId, leaderId],
      );
      await manager.query(
        `UPDATE project_members
            SET project_role = 'DEVELOPER'::project_role_enum
          WHERE project_id = $1
            AND project_role = 'LEADER'::project_role_enum
            AND status = 'APPROVED'::project_member_status_enum`,
        [projectId],
      );
      await manager.query(
        `UPDATE project_members
            SET project_role = 'LEADER'::project_role_enum,
                status = 'APPROVED'::project_member_status_enum
          WHERE project_id = $1 AND user_id = $2`,
        [projectId, leaderId],
      );
      await manager.query(
        `UPDATE leader_reassignment_proposals
            SET status = $2,
                manual_leader_id = $3,
                resolved_by_id = $4,
                resolved_at = NOW()
          WHERE id = $1`,
        [
          proposal.id,
          decision === 'CONFIRM' ? 'APPROVED' : 'REJECTED',
          decision === 'REJECT' ? leaderId : null,
          tlId,
        ],
      );

      return { kind: 'resolved', projectId, leaderId } as const;
    });
  }
}
