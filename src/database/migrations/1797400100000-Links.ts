import { MigrationInterface, QueryRunner } from 'typeorm';

export class Links1797400100000 implements MigrationInterface {
  name = 'Links1797400100000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE "url_status" AS ENUM ('active', 'blocked')`);
    await q.query(`
      CREATE TABLE "urls" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "code" varchar(32) NOT NULL,
        "original_url" text NOT NULL,
        "title" varchar(200),
        "is_custom" boolean NOT NULL DEFAULT false,
        "expires_at" timestamptz,
        "status" "url_status" NOT NULL DEFAULT 'active',
        "blocked_reason" varchar(300),
        "click_count" integer NOT NULL DEFAULT 0,
        "last_clicked_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "uq_urls_code" UNIQUE ("code")
      )`);
    await q.query(`CREATE INDEX "idx_urls_user_created" ON "urls" ("user_id", "created_at")`);
    await q.query(`
      CREATE TABLE "clicks" (
        "id" bigserial PRIMARY KEY,
        "url_id" uuid NOT NULL REFERENCES "urls"("id") ON DELETE CASCADE,
        "clicked_at" timestamptz NOT NULL DEFAULT now(),
        "ip_hash" varchar(64),
        "country" varchar(2),
        "region" varchar(80),
        "device" varchar(20),
        "browser" varchar(60),
        "os" varchar(60),
        "referrer_host" varchar(255),
        "is_bot" boolean NOT NULL DEFAULT false
      )`);
    await q.query(`CREATE INDEX "idx_clicks_url_clicked" ON "clicks" ("url_id", "clicked_at")`);
    await q.query(`
      CREATE TABLE "qr_codes" (
        "url_id" uuid PRIMARY KEY REFERENCES "urls"("id") ON DELETE CASCADE,
        "fg_color" varchar(7) NOT NULL DEFAULT '#000000',
        "bg_color" varchar(7) NOT NULL DEFAULT '#ffffff',
        "size" integer NOT NULL DEFAULT 512,
        "margin" integer NOT NULL DEFAULT 2,
        "updated_at" timestamptz NOT NULL DEFAULT now()
      )`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "qr_codes"`);
    await q.query(`DROP TABLE "clicks"`);
    await q.query(`DROP TABLE "urls"`);
    await q.query(`DROP TYPE "url_status"`);
  }
}
