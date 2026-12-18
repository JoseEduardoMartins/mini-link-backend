import { DataSource } from 'typeorm';
import { User, UserRole } from '../../modules/user/user.entity';

export const SEED_USERS = {
  admin: {
    name: 'Admin mini-link',
    email: 'admin@mini-link.dev',
    password: 'admin123',
    role: UserRole.ADMIN,
  },
  demo: {
    name: 'Demo mini-link',
    email: 'demo@mini-link.dev',
    password: 'demo1234',
    role: UserRole.USER,
  },
};

/** Cria (ou reaproveita) os usuários do seed. Idempotente. */
export async function seedUsers(
  ds: DataSource,
  hash: (password: string) => Promise<string>,
): Promise<Record<keyof typeof SEED_USERS, User>> {
  const repo = ds.getRepository(User);
  const result = {} as Record<keyof typeof SEED_USERS, User>;
  for (const [key, data] of Object.entries(SEED_USERS) as [
    keyof typeof SEED_USERS,
    (typeof SEED_USERS)['admin'],
  ][]) {
    let user = await repo.findOne({ where: { email: data.email } });
    if (!user) {
      user = await repo.save(
        repo.create({
          name: data.name,
          email: data.email,
          role: data.role,
          passwordHash: await hash(data.password),
        }),
      );
    }
    result[key] = user;
  }
  return result;
}
