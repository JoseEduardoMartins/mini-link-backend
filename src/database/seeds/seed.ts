/**
 * Dados de desenvolvimento. NÃO rodar em produção (senhas conhecidas).
 *   npm run seed
 */
import 'reflect-metadata';
import { config } from 'dotenv';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { databaseOptions } from '../../config/database.config';
import { seedLinks } from './links.seed';
import { seedSubscriptions } from './plans.seed';
import { seedUsers } from './users.seed';

config();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed bloqueado em produção.');
  }
  const ds = await new DataSource(databaseOptions()).initialize();
  try {
    const users = await seedUsers(ds, (password) => bcrypt.hash(password, 10));
    console.log(
      '✔ usuários:',
      Object.values(users)
        .map((u) => u.email)
        .join(', '),
    );
    await seedSubscriptions(ds, users.demo);
    console.log('✔ demo no plano Pro');
    console.log(`✔ links do demo criados: ${await seedLinks(ds, users.demo)}`);
  } finally {
    await ds.destroy();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
