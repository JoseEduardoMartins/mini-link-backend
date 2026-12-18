import { DataSourceOptions } from 'typeorm';

/**
 * TLS do banco. O TiDB Cloud exige TLS e usa certificado público, então a
 * verificação fica ligada; `DATABASE_SSL_REJECT_UNAUTHORIZED=false` só para
 * bancos com certificado próprio.
 */
function sslOptions() {
  if (process.env.DATABASE_SSL !== 'true') return undefined;
  return {
    minVersion: 'TLSv1.2' as const,
    rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false',
  };
}

/**
 * Opções de conexão compartilhadas entre a aplicação (TypeOrmModule) e a CLI de
 * migrations (data-source.ts). `DATABASE_URL` tem prioridade sobre os campos.
 *
 * Datas são gravadas e lidas em UTC (`timezone: 'Z'`); o fuso do usuário só
 * entra no agrupamento por dia do analytics.
 */
export function databaseOptions(): DataSourceOptions {
  const base = {
    type: 'mysql' as const,
    ssl: sslOptions(),
    charset: 'utf8mb4_unicode_ci',
    timezone: 'Z',
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
    synchronize: false,
    logging: false,
  };
  if (process.env.DATABASE_URL) return { ...base, url: process.env.DATABASE_URL };
  return {
    ...base,
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT, 10) || 3311,
    username: process.env.DATABASE_USERNAME || 'mini-link',
    password: process.env.DATABASE_PASSWORD || 'mini-link123',
    database: process.env.DATABASE_NAME || 'mini-link-database',
  };
}
