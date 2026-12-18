import { MigrationInterface, QueryRunner } from 'typeorm';

export class Saas1797400200000 implements MigrationInterface {
  name = 'Saas1797400200000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE "plans" (
        "code" varchar(20) PRIMARY KEY,
        "name" varchar(60) NOT NULL,
        "description" varchar(300),
        "price_cents" integer NOT NULL DEFAULT 0,
        "max_links_per_month" integer,
        "custom_codes" boolean NOT NULL DEFAULT false,
        "api_access" boolean NOT NULL DEFAULT false,
        "max_api_keys" integer NOT NULL DEFAULT 0,
        "analytics_days" integer NOT NULL DEFAULT 30,
        "sort_order" integer NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true
      )`);
    // Catálogo inicial (dado de produção, não seed de dev). NULL = ilimitado.
    await q.query(`
      INSERT INTO "plans"
        ("code", "name", "description", "price_cents", "max_links_per_month", "custom_codes",
         "api_access", "max_api_keys", "analytics_days", "sort_order")
      VALUES
        ('free', 'Grátis', 'Para começar a encurtar e acompanhar seus links.', 0, 30, false, false, 0, 30, 1),
        ('pro', 'Pro', 'Para criadores e pequenos negócios que vivem de links.', 2900, 500, true, true, 2, 180, 2),
        ('business', 'Business', 'Para equipes e campanhas em escala, com API.', 9900, NULL, true, true, 10, 365, 3)`);
    await q.query(`CREATE TYPE "subscription_status" AS ENUM ('active', 'canceled')`);
    await q.query(`
      CREATE TABLE "subscriptions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "plan_code" varchar(20) NOT NULL REFERENCES "plans"("code"),
        "status" "subscription_status" NOT NULL DEFAULT 'active',
        "current_period_end" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "uq_subscriptions_user" UNIQUE ("user_id")
      )`);
    await q.query(`
      CREATE TABLE "api_keys" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "name" varchar(80) NOT NULL,
        "prefix" varchar(16) NOT NULL,
        "key_hash" varchar(64) NOT NULL,
        "last_used_at" timestamptz,
        "revoked_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "uq_api_keys_hash" UNIQUE ("key_hash")
      )`);
    await q.query(`CREATE INDEX "idx_api_keys_user" ON "api_keys" ("user_id")`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "api_keys"`);
    await q.query(`DROP TABLE "subscriptions"`);
    await q.query(`DROP TYPE "subscription_status"`);
    await q.query(`DROP TABLE "plans"`);
  }
}
