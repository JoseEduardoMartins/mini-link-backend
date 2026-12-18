import { MigrationInterface, QueryRunner } from 'typeorm';
import { TABLE_OPTIONS } from '../table-options';

export class Saas1797400200000 implements MigrationInterface {
  name = 'Saas1797400200000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE \`plans\` (
        \`code\` varchar(20) NOT NULL,
        \`name\` varchar(60) NOT NULL,
        \`description\` varchar(300) NULL,
        \`price_cents\` int NOT NULL DEFAULT 0,
        \`max_links_per_month\` int NULL,
        \`custom_codes\` tinyint(1) NOT NULL DEFAULT 0,
        \`api_access\` tinyint(1) NOT NULL DEFAULT 0,
        \`max_api_keys\` int NOT NULL DEFAULT 0,
        \`analytics_days\` int NOT NULL DEFAULT 30,
        \`sort_order\` int NOT NULL DEFAULT 0,
        \`is_active\` tinyint(1) NOT NULL DEFAULT 1,
        PRIMARY KEY (\`code\`)
      ) ${TABLE_OPTIONS}`);
    // Catálogo inicial (dado de produção, não seed de dev). NULL = ilimitado.
    await q.query(`
      INSERT INTO \`plans\`
        (\`code\`, \`name\`, \`description\`, \`price_cents\`, \`max_links_per_month\`, \`custom_codes\`,
         \`api_access\`, \`max_api_keys\`, \`analytics_days\`, \`sort_order\`)
      VALUES
        ('free', 'Grátis', 'Para começar a encurtar e acompanhar seus links.', 0, 30, 0, 0, 0, 30, 1),
        ('pro', 'Pro', 'Para criadores e pequenos negócios que vivem de links.', 2900, 500, 1, 1, 2, 180, 2),
        ('business', 'Business', 'Para equipes e campanhas em escala, com API.', 9900, NULL, 1, 1, 10, 365, 3)`);
    await q.query(`
      CREATE TABLE \`subscriptions\` (
        \`id\` varchar(36) NOT NULL,
        \`user_id\` varchar(36) NOT NULL,
        \`plan_code\` varchar(20) NOT NULL,
        \`status\` enum('active', 'canceled') NOT NULL DEFAULT 'active',
        \`current_period_end\` datetime(3) NULL,
        \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_subscriptions_user\` (\`user_id\`),
        KEY \`idx_subscriptions_plan\` (\`plan_code\`),
        CONSTRAINT \`fk_subscriptions_user\` FOREIGN KEY (\`user_id\`)
          REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_subscriptions_plan\` FOREIGN KEY (\`plan_code\`) REFERENCES \`plans\` (\`code\`)
      ) ${TABLE_OPTIONS}`);
    await q.query(`
      CREATE TABLE \`api_keys\` (
        \`id\` varchar(36) NOT NULL,
        \`user_id\` varchar(36) NOT NULL,
        \`name\` varchar(80) NOT NULL,
        \`prefix\` varchar(16) NOT NULL,
        \`key_hash\` varchar(64) NOT NULL,
        \`last_used_at\` datetime(3) NULL,
        \`revoked_at\` datetime(3) NULL,
        \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_api_keys_hash\` (\`key_hash\`),
        KEY \`idx_api_keys_user\` (\`user_id\`),
        CONSTRAINT \`fk_api_keys_user\` FOREIGN KEY (\`user_id\`)
          REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
      ) ${TABLE_OPTIONS}`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE `api_keys`');
    await q.query('DROP TABLE `subscriptions`');
    await q.query('DROP TABLE `plans`');
  }
}
