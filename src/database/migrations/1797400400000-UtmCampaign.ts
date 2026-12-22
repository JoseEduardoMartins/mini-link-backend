import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Campanha (utm_campaign) do destino numa coluna própria, para filtrar a lista.
 * Um comando por alteração: o TiDB não aceita várias mudanças num ALTER só.
 */
export class UtmCampaign1797400400000 implements MigrationInterface {
  name = 'UtmCampaign1797400400000';

  async up(q: QueryRunner): Promise<void> {
    await q.query('ALTER TABLE `urls` ADD COLUMN `utm_campaign` varchar(200) NULL');
    await q.query('CREATE INDEX `idx_urls_user_campaign` ON `urls` (`user_id`, `utm_campaign`)');

    // Links que já existem. Cópia congelada da regra de utm.helper (migrations não mudam).
    const rows: { id: string; original_url: string }[] = await q.query(
      "SELECT `id`, `original_url` FROM `urls` WHERE `original_url` LIKE '%utm\\_campaign=%'",
    );
    for (const row of rows) {
      let campaign: string | null = null;
      try {
        campaign =
          new URL(row.original_url).searchParams.get('utm_campaign')?.trim().slice(0, 200) || null;
      } catch {
        campaign = null;
      }
      if (campaign) {
        await q.query('UPDATE `urls` SET `utm_campaign` = ? WHERE `id` = ?', [campaign, row.id]);
      }
    }
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP INDEX `idx_urls_user_campaign` ON `urls`');
    await q.query('ALTER TABLE `urls` DROP COLUMN `utm_campaign`');
  }
}
