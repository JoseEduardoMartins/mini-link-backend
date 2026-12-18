/**
 * Convenções das migrations (MySQL 8 / TiDB):
 * - ids uuid gerados pela aplicação (varchar(36));
 * - datas em datetime(3) UTC (a conexão usa timezone 'Z');
 * - utf8mb4_unicode_ci nas tabelas (busca sem diferenciar maiúsculas) e
 *   utf8mb4_bin onde maiúscula importa (o código do link curto).
 */
export const TABLE_OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
