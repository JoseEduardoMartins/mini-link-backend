import { DataSourceOptions } from 'typeorm';

/**
 * Opções de conexão compartilhadas entre a aplicação (TypeOrmModule) e a CLI de
 * migrations (data-source.ts). `DATABASE_URL` tem prioridade sobre os campos.
 */
export function databaseOptions(): DataSourceOptions {
  const ssl = process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined;
  const base = {
    type: 'postgres' as const,
    ssl,
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
    synchronize: false,
    logging: false,
  };
  if (process.env.DATABASE_URL) return { ...base, url: process.env.DATABASE_URL };
  return {
    ...base,
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT, 10) || 5434,
    username: process.env.DATABASE_USERNAME || 'mini-link',
    password: process.env.DATABASE_PASSWORD || 'mini-link123',
    database: process.env.DATABASE_NAME || 'mini-link-database',
  };
}
