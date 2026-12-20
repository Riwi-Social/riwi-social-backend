import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { CvProfile } from '../../../integrations/pdf/cv-profile.types.js';
import {
  ProjectMemberStatus,
  ProjectStatus,
} from '../../../shared/enums/domain.enums.js';
import type { CvDataPort, ShortlistGrant } from './ports/cv-data.port.js';

interface UserRow {
  full_name: string;
  github_url: string | null;
  linkedin_url: string | null;
  bio_es: string | null;
  bio_en: string | null;
  avatar_url: string | null;
}

@Injectable()
export class TypeOrmCvDataRepository implements CvDataPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findProfile(userId: string): Promise<CvProfile | null> {
    // Four independent, fixed queries: constant cost regardless of data size.
    const [users, skills, badges, projects] = await Promise.all([
      this.dataSource.query<UserRow[]>(
        `SELECT full_name, github_url, linkedin_url, bio_es, bio_en, avatar_url
           FROM users WHERE id = $1`,
        [userId],
      ),
      this.dataSource.query<{ name: string }[]>(
        `SELECT s.name FROM user_skills us
           JOIN skills s ON s.id = us.skill_id
          WHERE us.user_id = $1 ORDER BY s.name`,
        [userId],
      ),
      this.dataSource.query<
        { name: string; description: string; awarded_at: Date }[]
      >(
        `SELECT b.name, b.description, ub.awarded_at FROM user_badges ub
           JOIN badges b ON b.id = ub.badge_id
          WHERE ub.user_id = $1 ORDER BY ub.awarded_at DESC`,
        [userId],
      ),
      this.dataSource.query<
        {
          title: string;
          description: string;
          github_repo_url: string | null;
          deploy_url: string | null;
          project_role: string;
        }[]
      >(
        `SELECT p.title, p.description, p.github_repo_url, p.deploy_url,
                pm.project_role
           FROM project_members pm
           JOIN projects p ON p.id = pm.project_id
          WHERE pm.user_id = $1 AND pm.status = $2 AND p.status = $3
          ORDER BY p.created_at DESC`,
        [userId, ProjectMemberStatus.APPROVED, ProjectStatus.COMPLETED],
      ),
    ]);

    const user = users[0];
    if (!user) return null;

    return {
      fullName: user.full_name,
      githubUrl: user.github_url,
      linkedinUrl: user.linkedin_url,
      bioEs: user.bio_es,
      bioEn: user.bio_en,
      avatarUrl: user.avatar_url,
      skills: skills.map((s) => s.name),
      badges: badges.map((b) => ({
        name: b.name,
        description: b.description,
        awardedAt: new Date(b.awarded_at),
      })),
      projects: projects.map((p) => ({
        title: p.title,
        description: p.description,
        githubRepoUrl: p.github_repo_url,
        deployUrl: p.deploy_url,
        projectRole: p.project_role,
      })),
    };
  }

  async findShortlistGrant(
    shareToken: string,
    coderId: string,
  ): Promise<ShortlistGrant | null> {
    const rows = await this.dataSource.query<
      { is_active: boolean; expires_at: Date; includes_coder: boolean }[]
    >(
      `SELECT ts.is_active, ts.expires_at,
              EXISTS (
                SELECT 1 FROM talent_shortlist_items tsi
                 WHERE tsi.shortlist_id = ts.id AND tsi.coder_id = $2
              ) AS includes_coder
         FROM talent_shortlists ts
        WHERE ts.share_token = $1`,
      [shareToken, coderId],
    );
    const row = rows[0];
    if (!row) return null;
    return {
      isActive: row.is_active,
      expiresAt: new Date(row.expires_at),
      includesCoder: row.includes_coder,
    };
  }
}
