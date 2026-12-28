import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import {
  ProjectMemberStatus,
  ProjectStatus,
  Role,
  UserStatus,
} from '../../../shared/enums/domain.enums.js';
import type {
  SaveShowcaseSelectionsResult,
  ShortlistSummary,
  ShowcaseBadgeRecord,
  ShowcaseCandidateRecord,
  ShowcaseProjectRecord,
  ShowcaseRepositoryPort,
} from './ports/showcase.repository.port.js';

interface ShortlistRow {
  id: string;
  created_by_id: string;
  company_name: string;
  share_token: string;
  expires_at: Date;
  is_active: boolean;
}

interface CandidateRow {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
  cohort_name: string | null;
  academic_group_name: string | null;
  bio_es: string | null;
  bio_en: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  selected_for_interview: boolean;
}

@Injectable()
export class TypeOrmShowcaseRepository implements ShowcaseRepositoryPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findShortlistByToken(token: string): Promise<ShortlistSummary | null> {
    const rows = await this.dataSource.query<ShortlistRow[]>(
      `SELECT id, created_by_id, company_name, share_token, expires_at, is_active
         FROM talent_shortlists
        WHERE share_token = $1`,
      [token],
    );

    const row = rows[0];
    if (!row) return null;

    return {
      id: row.id,
      createdById: row.created_by_id,
      companyName: row.company_name,
      shareToken: row.share_token,
      expiresAt: new Date(row.expires_at),
      isActive: row.is_active,
    };
  }

  async findCandidatesByShortlistId(
    shortlistId: string,
  ): Promise<ShowcaseCandidateRecord[]> {
    const candidateRows = await this.dataSource.query<CandidateRow[]>(
      `SELECT u.id, u.full_name, u.avatar_url, u.role,
              c.name AS cohort_name,
              ag.name AS academic_group_name,
              u.bio_es, u.bio_en, u.github_url, u.linkedin_url,
              tsi.selected_for_interview
         FROM talent_shortlist_items tsi
         JOIN users u ON u.id = tsi.coder_id
         LEFT JOIN academic_groups ag ON ag.id = u.academic_group_id
         LEFT JOIN cohorts c ON c.id = ag.cohort_id
        WHERE tsi.shortlist_id = $1
        ORDER BY u.full_name ASC`,
      [shortlistId],
    );

    if (candidateRows.length === 0) {
      return [];
    }

    const coderIds = candidateRows.map((row) => row.id);

    const [skillRows, badgeRows, projectRows] = await Promise.all([
      this.dataSource.query<{ user_id: string; name: string }[]>(
        `SELECT us.user_id, s.name
           FROM user_skills us
           JOIN skills s ON s.id = us.skill_id
          WHERE us.user_id = ANY($1::uuid[])
          ORDER BY s.name ASC`,
        [coderIds],
      ),
      this.dataSource.query<
        {
          user_id: string;
          name: string;
          description: string;
          icon_url: string | null;
          awarded_at: Date;
        }[]
      >(
        `SELECT ub.user_id, b.name, b.description, b.icon_url, ub.awarded_at
           FROM user_badges ub
           JOIN badges b ON b.id = ub.badge_id
          WHERE ub.user_id = ANY($1::uuid[])
          ORDER BY ub.awarded_at DESC`,
        [coderIds],
      ),
      this.dataSource.query<
        {
          user_id: string;
          id: string;
          title: string;
          description: string;
          github_repo_url: string | null;
          deploy_url: string | null;
          project_role: string;
        }[]
      >(
        `SELECT pm.user_id, p.id, p.title, p.description,
                p.github_repo_url, p.deploy_url, pm.project_role
           FROM project_members pm
           JOIN projects p ON p.id = pm.project_id
          WHERE pm.user_id = ANY($1::uuid[])
            AND pm.status = $2
            AND p.status = $3
          ORDER BY p.created_at DESC`,
        [coderIds, ProjectMemberStatus.APPROVED, ProjectStatus.COMPLETED],
      ),
    ]);

    const skillsMap = new Map<string, string[]>();
    for (const row of skillRows) {
      const list = skillsMap.get(row.user_id) ?? [];
      list.push(row.name);
      skillsMap.set(row.user_id, list);
    }

    const badgesMap = new Map<string, ShowcaseBadgeRecord[]>();
    for (const row of badgeRows) {
      const list = badgesMap.get(row.user_id) ?? [];
      list.push({
        name: row.name,
        description: row.description,
        iconUrl: row.icon_url,
        awardedAt: new Date(row.awarded_at),
      });
      badgesMap.set(row.user_id, list);
    }

    const projectsMap = new Map<string, ShowcaseProjectRecord[]>();
    for (const row of projectRows) {
      const list = projectsMap.get(row.user_id) ?? [];
      list.push({
        id: row.id,
        title: row.title,
        description: row.description,
        githubRepoUrl: row.github_repo_url,
        deployUrl: row.deploy_url,
        projectRole: row.project_role,
      });
      projectsMap.set(row.user_id, list);
    }

    return candidateRows.map((row) => ({
      id: row.id,
      fullName: row.full_name,
      avatarUrl: row.avatar_url,
      role: row.role,
      cohortName: row.cohort_name,
      academicGroupName: row.academic_group_name,
      bioEs: row.bio_es,
      bioEn: row.bio_en,
      githubUrl: row.github_url,
      linkedinUrl: row.linkedin_url,
      skills: skillsMap.get(row.id) ?? [],
      badges: badgesMap.get(row.id) ?? [],
      projects: projectsMap.get(row.id) ?? [],
      selectedForInterview: row.selected_for_interview,
    }));
  }

  async saveSelections(
    shortlist: ShortlistSummary,
    coderIds: string[],
  ): Promise<SaveShowcaseSelectionsResult> {
    const uniqueCoderIds = [...new Set(coderIds)];

    return this.dataSource.transaction(async (manager) => {
      const shortlistItems = await manager.query<{ coder_id: string }[]>(
        `SELECT coder_id FROM talent_shortlist_items WHERE shortlist_id = $1`,
        [shortlist.id],
      );

      const allowedIds = new Set(shortlistItems.map((item) => item.coder_id));
      const invalidIds = uniqueCoderIds.filter((id) => !allowedIds.has(id));
      if (invalidIds.length > 0) {
        throw new BadRequestException(
          'Uno o más candidatos seleccionados no pertenecen a esta shortlist.',
        );
      }

      await manager.query(
        `UPDATE talent_shortlist_items
            SET selected_for_interview = (coder_id = ANY($2::uuid[]))
          WHERE shortlist_id = $1`,
        [shortlist.id, uniqueCoderIds],
      );

      const adminRows = await manager.query<{ id: string }[]>(
        `SELECT id FROM users
          WHERE (role = $1 AND status = $2)
             OR id = $3`,
        [Role.ADMIN, UserStatus.ACTIVE, shortlist.createdById],
      );

      const recipientIds = [...new Set(adminRows.map((row) => row.id))];
      if (recipientIds.length > 0) {
        const title = `Selección corporativa · ${shortlist.companyName}`.slice(
          0,
          180,
        );
        const content =
          uniqueCoderIds.length === 0
            ? `${shortlist.companyName} actualizó su selección de entrevistas (0 candidatos seleccionados).`
            : `${shortlist.companyName} seleccionó ${uniqueCoderIds.length} candidato(s) para entrevista desde el showcase corporativo.`;

        await manager.query(
          `INSERT INTO notifications (user_id, title, content, link_url, is_read)
           SELECT recipient_id, $2, $3, $4, false
             FROM unnest($1::uuid[]) AS recipient_id`,
          [recipientIds, title, content, '/admin/employability'],
        );
      }

      return {
        companyName: shortlist.companyName,
        selectedCoderIds: uniqueCoderIds,
        notifiedAdminCount: recipientIds.length,
      };
    });
  }
}
