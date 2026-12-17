import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1734350000000 implements MigrationInterface {
  name = 'InitialSchema1734350000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    await queryRunner.query(`
      CREATE TYPE "role_enum" AS ENUM ('CODER', 'GRADUATE', 'TL', 'ADMIN');
      CREATE TYPE "tl_area_enum" AS ENUM ('DEV', 'HSE', 'ENGLISH');
      CREATE TYPE "user_status_enum" AS ENUM ('ACTIVE', 'INACTIVE');
      CREATE TYPE "cohort_phase_enum" AS ENUM ('BASIC', 'ADVANCED', 'GRADUATED');
      CREATE TYPE "cohort_status_enum" AS ENUM ('ACTIVE', 'FINISHED');
      CREATE TYPE "academic_group_type_enum" AS ENUM ('CLAN', 'ROUTE');
      CREATE TYPE "permission_status_enum" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');
      CREATE TYPE "post_scope_enum" AS ENUM ('GENERAL', 'GROUP');
      CREATE TYPE "post_status_enum" AS ENUM ('PUBLISHED', 'UNDER_REVIEW', 'REPORTED', 'DELETED');
      CREATE TYPE "project_type_enum" AS ENUM ('INTEGRATIVE', 'GENERAL');
      CREATE TYPE "project_visibility_enum" AS ENUM ('COHORT_PUBLIC', 'GROUP_ONLY');
      CREATE TYPE "project_status_enum" AS ENUM ('RECRUITING', 'IN_PROGRESS', 'COMPLETED');
      CREATE TYPE "project_role_enum" AS ENUM ('LEADER', 'DEVELOPER');
      CREATE TYPE "project_member_status_enum" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'RELEASED');
      CREATE TYPE "conversation_type_enum" AS ENUM ('DIRECT', 'PROJECT');
    `);

    await queryRunner.query(`
      CREATE TABLE "cohorts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(120) NOT NULL,
        "start_date" date NOT NULL,
        "end_date" date NOT NULL,
        "current_phase" "cohort_phase_enum" NOT NULL DEFAULT 'BASIC',
        "status" "cohort_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_cohorts" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_cohorts_end_after_start" CHECK ("end_date" >= "start_date")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "academic_groups" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "cohort_id" uuid NOT NULL,
        "name" varchar(120) NOT NULL,
        "type" "academic_group_type_enum" NOT NULL,
        "specialty" "tl_area_enum",
        "min_team_size" integer NOT NULL DEFAULT 1,
        "max_team_size" integer NOT NULL DEFAULT 5,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_academic_groups" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_academic_groups_team_bounds" CHECK ("max_team_size" >= "min_team_size"),
        CONSTRAINT "FK_academic_groups_cohort" FOREIGN KEY ("cohort_id") REFERENCES "cohorts"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "full_name" varchar(150) NOT NULL,
        "email" varchar(180) NOT NULL UNIQUE,
        "password_hash" varchar(255) NOT NULL,
        "role" "role_enum" NOT NULL DEFAULT 'CODER',
        "tl_area" "tl_area_enum",
        "status" "user_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "academic_group_id" uuid,
        "github_url" varchar(255),
        "linkedin_url" varchar(255),
        "bio_es" text,
        "bio_en" text,
        "avatar_url" varchar(500),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "FK_users_academic_group" FOREIGN KEY ("academic_group_id") REFERENCES "academic_groups"("id") ON DELETE SET NULL
      );
      CREATE INDEX "idx_users_lookup" ON "users" ("role", "status", "academic_group_id");
    `);

    await queryRunner.query(`
      CREATE TABLE "academic_group_tls" (
        "academic_group_id" uuid NOT NULL,
        "tl_id" uuid NOT NULL,
        "area" "tl_area_enum" NOT NULL,
        CONSTRAINT "PK_academic_group_tls" PRIMARY KEY ("academic_group_id", "tl_id"),
        CONSTRAINT "FK_agt_group" FOREIGN KEY ("academic_group_id") REFERENCES "academic_groups"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_agt_tl" FOREIGN KEY ("tl_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "user_permissions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "issued_by_id" uuid NOT NULL,
        "permission_type" varchar(80) NOT NULL,
        "reason" text NOT NULL,
        "valid_from" TIMESTAMPTZ NOT NULL,
        "valid_until" TIMESTAMPTZ NOT NULL,
        "status" "permission_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_permissions" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_user_permissions_dates" CHECK ("valid_until" >= "valid_from"),
        CONSTRAINT "FK_up_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_up_issuer" FOREIGN KEY ("issued_by_id") REFERENCES "users"("id") ON DELETE RESTRICT
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "skills" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(100) NOT NULL UNIQUE,
        CONSTRAINT "PK_skills" PRIMARY KEY ("id")
      );

      CREATE TABLE "user_skills" (
        "user_id" uuid NOT NULL,
        "skill_id" uuid NOT NULL,
        CONSTRAINT "PK_user_skills" PRIMARY KEY ("user_id", "skill_id"),
        CONSTRAINT "FK_us_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_us_skill" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE CASCADE
      );

      CREATE TABLE "badges" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(120) NOT NULL UNIQUE,
        "description" text NOT NULL,
        "icon_url" varchar(500),
        CONSTRAINT "PK_badges" PRIMARY KEY ("id")
      );

      CREATE TABLE "user_badges" (
        "user_id" uuid NOT NULL,
        "badge_id" uuid NOT NULL,
        "awarded_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_badges" PRIMARY KEY ("user_id", "badge_id"),
        CONSTRAINT "FK_ub_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_ub_badge" FOREIGN KEY ("badge_id") REFERENCES "badges"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "posts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "author_id" uuid NOT NULL,
        "cohort_id" uuid,
        "academic_group_id" uuid,
        "scope" "post_scope_enum" NOT NULL DEFAULT 'GENERAL',
        "category" varchar(80),
        "title" varchar(200),
        "content" text NOT NULL,
        "image_url" varchar(500),
        "status" "post_status_enum" NOT NULL DEFAULT 'PUBLISHED',
        "is_pinned" boolean NOT NULL DEFAULT false,
        "is_official" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "reported_at" TIMESTAMPTZ,
        CONSTRAINT "PK_posts" PRIMARY KEY ("id"),
        CONSTRAINT "FK_posts_author" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_posts_cohort" FOREIGN KEY ("cohort_id") REFERENCES "cohorts"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_posts_group" FOREIGN KEY ("academic_group_id") REFERENCES "academic_groups"("id") ON DELETE SET NULL
      );
      CREATE INDEX "idx_posts_feed" ON "posts" ("scope", "status", "cohort_id", "academic_group_id", "created_at" DESC);

      CREATE TABLE "post_reports" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "post_id" uuid,
        "reported_by_id" uuid NOT NULL,
        "reason" text NOT NULL,
        "post_content_snapshot" text NOT NULL,
        "ai_verdict" varchar(50),
        "human_verdict" varchar(50),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_post_reports" PRIMARY KEY ("id"),
        CONSTRAINT "FK_pr_post" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_pr_reporter" FOREIGN KEY ("reported_by_id") REFERENCES "users"("id") ON DELETE CASCADE
      );

      CREATE TABLE "post_comments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "post_id" uuid NOT NULL,
        "author_id" uuid NOT NULL,
        "parent_comment_id" uuid,
        "content" text NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_post_comments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_pc_post" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_pc_author" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_pc_parent" FOREIGN KEY ("parent_comment_id") REFERENCES "post_comments"("id") ON DELETE CASCADE
      );
      CREATE INDEX "idx_comments_thread" ON "post_comments" ("post_id", "created_at" ASC);

      CREATE TABLE "post_likes" (
        "post_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_post_likes" PRIMARY KEY ("post_id", "user_id"),
        CONSTRAINT "FK_pl_post" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_pl_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      );

      CREATE TABLE "post_bookmarks" (
        "post_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_post_bookmarks" PRIMARY KEY ("post_id", "user_id"),
        CONSTRAINT "FK_pb_post" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_pb_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "projects" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "title" varchar(180) NOT NULL,
        "description" text NOT NULL,
        "type" "project_type_enum" NOT NULL,
        "visibility" "project_visibility_enum" NOT NULL DEFAULT 'COHORT_PUBLIC',
        "academic_group_id" uuid NOT NULL,
        "leader_id" uuid NOT NULL,
        "max_slots" integer NOT NULL,
        "status" "project_status_enum" NOT NULL DEFAULT 'RECRUITING',
        "github_repo_url" varchar(255),
        "deploy_url" varchar(255),
        "due_date" date,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_projects" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_projects_max_slots" CHECK ("max_slots" > 0),
        CONSTRAINT "FK_projects_group" FOREIGN KEY ("academic_group_id") REFERENCES "academic_groups"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_projects_leader" FOREIGN KEY ("leader_id") REFERENCES "users"("id") ON DELETE RESTRICT
      );

      CREATE TABLE "project_members" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "project_role" "project_role_enum" NOT NULL DEFAULT 'DEVELOPER',
        "status" "project_member_status_enum" NOT NULL DEFAULT 'PENDING',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_project_members" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_project_members_project_user" UNIQUE ("project_id", "user_id"),
        CONSTRAINT "FK_pm_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_pm_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
      CREATE UNIQUE INDEX "idx_unique_active_approved_member"
        ON "project_members" ("user_id")
        WHERE "status" = 'APPROVED' AND "project_role" = 'LEADER';
    `);

    await queryRunner.query(`
      CREATE TABLE "conversations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "type" "conversation_type_enum" NOT NULL,
        "project_id" uuid,
        "meeting_room_url" varchar(255),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_conversations" PRIMARY KEY ("id"),
        CONSTRAINT "FK_conv_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL
      );

      CREATE TABLE "conversation_participants" (
        "conversation_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        CONSTRAINT "PK_conversation_participants" PRIMARY KEY ("conversation_id", "user_id"),
        CONSTRAINT "FK_cp_conv" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_cp_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      );

      CREATE TABLE "messages" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "conversation_id" uuid NOT NULL,
        "sender_id" uuid NOT NULL,
        "client_message_id" varchar(120) NOT NULL UNIQUE,
        "content" text NOT NULL,
        "is_flagged" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_messages" PRIMARY KEY ("id"),
        CONSTRAINT "FK_msg_conv" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_msg_sender" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
      CREATE INDEX "idx_messages_chronological" ON "messages" ("conversation_id", "created_at" DESC);

      CREATE TABLE "notifications" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "title" varchar(180) NOT NULL,
        "content" text NOT NULL,
        "link_url" varchar(255),
        "is_read" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notifications" PRIMARY KEY ("id"),
        CONSTRAINT "FK_notif_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
      CREATE INDEX "idx_user_unread_notifs" ON "notifications" ("user_id", "is_read", "created_at" DESC);
    `);

    await queryRunner.query(`
      CREATE TABLE "talent_shortlists" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_by_id" uuid NOT NULL,
        "company_name" varchar(180) NOT NULL,
        "share_token" varchar(255) NOT NULL UNIQUE,
        "expires_at" TIMESTAMPTZ NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_talent_shortlists" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ts_creator" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT
      );

      CREATE TABLE "talent_shortlist_items" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "shortlist_id" uuid NOT NULL,
        "coder_id" uuid NOT NULL,
        "selected_for_interview" boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_talent_shortlist_items" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_shortlist_coder" UNIQUE ("shortlist_id", "coder_id"),
        CONSTRAINT "FK_tsi_shortlist" FOREIGN KEY ("shortlist_id") REFERENCES "talent_shortlists"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_tsi_coder" FOREIGN KEY ("coder_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "talent_shortlist_items";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "talent_shortlists";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_user_unread_notifs";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "notifications";`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_messages_chronological";`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "messages";`);
    await queryRunner.query(
      `DROP TABLE IF EXISTS "conversation_participants";`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "conversations";`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_unique_active_approved_member";`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "project_members";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "projects";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "post_bookmarks";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "post_likes";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_comments_thread";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "post_comments";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "post_reports";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_posts_feed";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "posts";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_badges";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "badges";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_skills";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "skills";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_permissions";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "academic_group_tls";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_users_lookup";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "academic_groups";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "cohorts";`);
    await queryRunner.query(`
      DROP TYPE IF EXISTS "conversation_type_enum";
      DROP TYPE IF EXISTS "project_member_status_enum";
      DROP TYPE IF EXISTS "project_role_enum";
      DROP TYPE IF EXISTS "project_status_enum";
      DROP TYPE IF EXISTS "project_visibility_enum";
      DROP TYPE IF EXISTS "project_type_enum";
      DROP TYPE IF EXISTS "post_status_enum";
      DROP TYPE IF EXISTS "post_scope_enum";
      DROP TYPE IF EXISTS "permission_status_enum";
      DROP TYPE IF EXISTS "academic_group_type_enum";
      DROP TYPE IF EXISTS "cohort_status_enum";
      DROP TYPE IF EXISTS "cohort_phase_enum";
      DROP TYPE IF EXISTS "user_status_enum";
      DROP TYPE IF EXISTS "tl_area_enum";
      DROP TYPE IF EXISTS "role_enum";
    `);
  }
}
