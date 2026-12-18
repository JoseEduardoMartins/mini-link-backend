import { MigrationInterface, QueryRunner } from 'typeorm';

export class Admin1797400300000 implements MigrationInterface {
  name = 'Admin1797400300000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `CREATE TYPE "abuse_reason" AS ENUM ('spam', 'phishing', 'malware', 'illegal', 'other')`,
    );
    await q.query(`CREATE TYPE "abuse_status" AS ENUM ('open', 'resolved', 'dismissed')`);
    await q.query(`
      CREATE TABLE "abuse_reports" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "url_id" uuid NOT NULL REFERENCES "urls"("id") ON DELETE CASCADE,
        "reason" "abuse_reason" NOT NULL,
        "details" varchar(1000),
        "reporter_email" varchar(254),
        "status" "abuse_status" NOT NULL DEFAULT 'open',
        "resolution_note" varchar(500),
        "resolved_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
        "resolved_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(
      `CREATE INDEX "idx_abuse_reports_status_created" ON "abuse_reports" ("status", "created_at")`,
    );
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "abuse_reports"`);
    await q.query(`DROP TYPE "abuse_status"`);
    await q.query(`DROP TYPE "abuse_reason"`);
  }
}
