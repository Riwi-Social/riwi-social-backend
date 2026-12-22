import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLeaderReassignmentProposals1766400000000 implements MigrationInterface {
  name = 'AddLeaderReassignmentProposals1766400000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "leader_reassignment_proposals" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "previous_leader_id" uuid NOT NULL,
        "proposed_leader_id" uuid NOT NULL,
        "manual_leader_id" uuid,
        "status" varchar(20) NOT NULL DEFAULT 'PENDING',
        "resolved_by_id" uuid,
        "resolved_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_leader_reassignment_proposals" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_leader_reassignment_status"
          CHECK ("status" IN ('PENDING', 'APPROVED', 'REJECTED')),
        CONSTRAINT "FK_lrp_project" FOREIGN KEY ("project_id")
          REFERENCES "projects"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_lrp_previous_leader" FOREIGN KEY ("previous_leader_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_lrp_proposed_leader" FOREIGN KEY ("proposed_leader_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_lrp_manual_leader" FOREIGN KEY ("manual_leader_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_lrp_resolved_by" FOREIGN KEY ("resolved_by_id")
          REFERENCES "users"("id") ON DELETE SET NULL
      );

      CREATE UNIQUE INDEX "UQ_pending_leader_reassignment_per_project"
        ON "leader_reassignment_proposals" ("project_id")
        WHERE "status" = 'PENDING';
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE IF EXISTS "leader_reassignment_proposals";`,
    );
  }
}
