---
name: typeorm-safe-migration
description: >-
  Creates or alters PostgreSQL entities and generates versioned TypeORM
  migrations while strictly keeping synchronize set to false. Use whenever
  modifying database schema, constraints, or indexes.
---

# TypeORM Safe Migration — Riwi Social

1. Confirm `synchronize: false` in `src/database/data-source.ts` and `src/config/database.config.ts`.
2. Update or create the entity in `src/modules/<domain>/entities/` using UUID PKs and `snake_case` column names.
3. Explicitly include required PostgreSQL integrity constraints and indexes:
   - `CHECK`: `end_date >= start_date`, `max_team_size >= min_team_size`.
   - Composite `UNIQUE` keys on pivot tables (`user_skills`, `user_badges`, `post_likes`, `post_bookmarks`, `talent_shortlist_items`, `project_members(project_id, user_id)`).
   - Partial unique index for `RN-01` (`idx_unique_active_pi_member`).
   - Performance indexes (`idx_users_lookup`, `idx_posts_feed`, `idx_comments_thread`, `idx_messages_chronological`, `idx_user_unread_notifs`).
   - `ON DELETE SET NULL` on `post_reports.post_id` with `post_content_snapshot` (`RN-09`).
4. Generate the migration via TypeORM CLI into `src/database/migrations/` and review both `up()` and `down()` for reversibility.
5. Update `src/database/seeds/` if initial master data is required.
6. Verify by running migrations against a clean local PostgreSQL instance.
