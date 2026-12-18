import { MigrationInterface, QueryRunner } from 'typeorm';

import { TABLE_OPTIONS } from '../table-options';

export class Foundation1797400000000 implements MigrationInterface {
  name = 'Foundation1797400000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE \`users\` (
        \`id\` varchar(36) NOT NULL,
        \`name\` varchar(120) NOT NULL,
        \`email\` varchar(254) NOT NULL,
        \`password_hash\` varchar(100) NOT NULL,
        \`role\` enum('user', 'admin') NOT NULL DEFAULT 'user',
        \`is_active\` tinyint(1) NOT NULL DEFAULT 1,
        \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_users_email\` (\`email\`)
      ) ${TABLE_OPTIONS}`);
    await q.query(`
      CREATE TABLE \`password_reset_tokens\` (
        \`id\` varchar(36) NOT NULL,
        \`user_id\` varchar(36) NOT NULL,
        \`token_hash\` varchar(64) NOT NULL,
        \`expires_at\` datetime(3) NOT NULL,
        \`used_at\` datetime(3) NULL,
        \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_password_reset_tokens_hash\` (\`token_hash\`),
        KEY \`idx_password_reset_tokens_user\` (\`user_id\`),
        CONSTRAINT \`fk_password_reset_tokens_user\` FOREIGN KEY (\`user_id\`)
          REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
      ) ${TABLE_OPTIONS}`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE `password_reset_tokens`');
    await q.query('DROP TABLE `users`');
  }
}
