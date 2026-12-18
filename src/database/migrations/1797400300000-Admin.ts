import { MigrationInterface, QueryRunner } from 'typeorm';
import { TABLE_OPTIONS } from '../table-options';

export class Admin1797400300000 implements MigrationInterface {
  name = 'Admin1797400300000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE \`abuse_reports\` (
        \`id\` varchar(36) NOT NULL,
        \`url_id\` varchar(36) NOT NULL,
        \`reason\` enum('spam', 'phishing', 'malware', 'illegal', 'other') NOT NULL,
        \`details\` varchar(1000) NULL,
        \`reporter_email\` varchar(254) NULL,
        \`status\` enum('open', 'resolved', 'dismissed') NOT NULL DEFAULT 'open',
        \`resolution_note\` varchar(500) NULL,
        \`resolved_by\` varchar(36) NULL,
        \`resolved_at\` datetime(3) NULL,
        \`created_at\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        KEY \`idx_abuse_reports_status_created\` (\`status\`, \`created_at\`),
        KEY \`idx_abuse_reports_url\` (\`url_id\`),
        KEY \`idx_abuse_reports_resolved_by\` (\`resolved_by\`),
        CONSTRAINT \`fk_abuse_reports_url\` FOREIGN KEY (\`url_id\`)
          REFERENCES \`urls\` (\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_abuse_reports_resolved_by\` FOREIGN KEY (\`resolved_by\`)
          REFERENCES \`users\` (\`id\`) ON DELETE SET NULL
      ) ${TABLE_OPTIONS}`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE `abuse_reports`');
  }
}
