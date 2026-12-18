import { MigrationInterface, QueryRunner } from 'typeorm';
import { TABLE_OPTIONS } from '../table-options';

export class Links1797400100000 implements MigrationInterface {
  name = 'Links1797400100000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE \`urls\` (
        \`id\` varchar(36) NOT NULL,
        \`user_id\` varchar(36) NOT NULL,
        \`code\` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
        \`original_url\` text NOT NULL,
        \`title\` varchar(200) NULL,
        \`is_custom\` tinyint(1) NOT NULL DEFAULT 0,
        \`expires_at\` datetime(3) NULL,
        \`status\` enum('active', 'blocked') NOT NULL DEFAULT 'active',
        \`blocked_reason\` varchar(300) NULL,
        \`click_count\` int NOT NULL DEFAULT 0,
        \`last_clicked_at\` datetime(3) NULL,
        \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`deleted_at\` datetime(3) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_urls_code\` (\`code\`),
        KEY \`idx_urls_user_created\` (\`user_id\`, \`created_at\`),
        CONSTRAINT \`fk_urls_user\` FOREIGN KEY (\`user_id\`)
          REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
      ) ${TABLE_OPTIONS}`);
    await q.query(`
      CREATE TABLE \`clicks\` (
        \`id\` bigint NOT NULL AUTO_INCREMENT,
        \`url_id\` varchar(36) NOT NULL,
        \`clicked_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`ip_hash\` varchar(64) NULL,
        \`country\` varchar(2) NULL,
        \`region\` varchar(80) NULL,
        \`device\` varchar(20) NULL,
        \`browser\` varchar(60) NULL,
        \`os\` varchar(60) NULL,
        \`referrer_host\` varchar(255) NULL,
        \`is_bot\` tinyint(1) NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        KEY \`idx_clicks_url_clicked\` (\`url_id\`, \`clicked_at\`),
        CONSTRAINT \`fk_clicks_url\` FOREIGN KEY (\`url_id\`)
          REFERENCES \`urls\` (\`id\`) ON DELETE CASCADE
      ) ${TABLE_OPTIONS}`);
    await q.query(`
      CREATE TABLE \`qr_codes\` (
        \`url_id\` varchar(36) NOT NULL,
        \`fg_color\` varchar(7) NOT NULL DEFAULT '#000000',
        \`bg_color\` varchar(7) NOT NULL DEFAULT '#ffffff',
        \`size\` int NOT NULL DEFAULT 512,
        \`margin\` int NOT NULL DEFAULT 2,
        \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`url_id\`),
        CONSTRAINT \`fk_qr_codes_url\` FOREIGN KEY (\`url_id\`)
          REFERENCES \`urls\` (\`id\`) ON DELETE CASCADE
      ) ${TABLE_OPTIONS}`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE `qr_codes`');
    await q.query('DROP TABLE `clicks`');
    await q.query('DROP TABLE `urls`');
  }
}
