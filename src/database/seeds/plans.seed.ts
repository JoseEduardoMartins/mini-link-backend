import { DataSource } from 'typeorm';
import { Subscription, SubscriptionStatus } from '../../modules/plan/subscription.entity';
import { User } from '../../modules/user/user.entity';

/** Coloca o usuário demo no plano Pro (os planos em si vêm da migration). */
export async function seedSubscriptions(ds: DataSource, demo: User): Promise<void> {
  await ds.getRepository(Subscription).upsert(
    {
      userId: demo.id,
      planCode: 'pro',
      status: SubscriptionStatus.ACTIVE,
      currentPeriodEnd: null,
    },
    ['userId'],
  );
}
