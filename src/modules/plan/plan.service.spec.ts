import { ForbiddenException, HttpException } from '@nestjs/common';
import { User } from '@/modules/user/user.entity';
import { Plan } from './plan.entity';
import { PlanService, startOfMonthUtc } from './plan.service';
import { SubscriptionStatus } from './subscription.entity';

const free = {
  code: 'free',
  name: 'Grátis',
  maxLinksPerMonth: 30,
  customCodes: false,
  apiAccess: false,
  maxApiKeys: 0,
  analyticsDays: 30,
} as Plan;
const pro = {
  code: 'pro',
  name: 'Pro',
  maxLinksPerMonth: 500,
  customCodes: true,
  apiAccess: true,
  maxApiKeys: 2,
  analyticsDays: 180,
} as Plan;
const business = { ...pro, code: 'business', maxLinksPerMonth: null } as Plan;

describe('PlanService', () => {
  const user = { id: 'u1' } as User;
  const plans = {
    findOne: jest.fn(({ where }) => Promise.resolve({ free, pro, business }[where.code] ?? null)),
  };
  const subscriptions = { findOne: jest.fn(), create: jest.fn((x) => x), save: jest.fn((x) => x) };
  const urls = { count: jest.fn() };
  const apiKeys = { count: jest.fn().mockResolvedValue(0) };
  const service = new PlanService(plans as any, subscriptions as any, urls as any, apiKeys as any);

  beforeEach(() => {
    jest.clearAllMocks();
    subscriptions.findOne.mockResolvedValue(null);
    urls.count.mockResolvedValue(0);
  });

  it('sem assinatura → grátis', async () => {
    await expect(service.planOf('u1')).resolves.toBe(free);
  });

  it('assinatura cancelada ou vencida → grátis', async () => {
    subscriptions.findOne.mockResolvedValue({ plan: pro, status: SubscriptionStatus.CANCELED });
    await expect(service.planOf('u1')).resolves.toBe(free);
    subscriptions.findOne.mockResolvedValue({
      plan: pro,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodEnd: new Date(Date.now() - 1000),
    });
    await expect(service.planOf('u1')).resolves.toBe(free);
  });

  it('assinatura ativa → plano dela', async () => {
    subscriptions.findOne.mockResolvedValue({
      plan: pro,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodEnd: null,
    });
    await expect(service.planOf('u1')).resolves.toBe(pro);
  });

  it('cota mensal esgotada → 402', async () => {
    urls.count.mockResolvedValue(30);
    const error = await service.assertCanCreateLink(user).catch((e) => e);
    expect(error).toBeInstanceOf(HttpException);
    expect(error.getStatus()).toBe(402);
  });

  it('cota conta links do mês inclusive excluídos', async () => {
    urls.count.mockResolvedValue(29);
    await expect(service.assertCanCreateLink(user)).resolves.toBe(free);
    expect(urls.count).toHaveBeenCalledWith(expect.objectContaining({ withDeleted: true }));
  });

  it('plano ilimitado nem consulta o uso', async () => {
    subscriptions.findOne.mockResolvedValue({
      plan: business,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodEnd: null,
    });
    await expect(service.assertCanCreateLink(user)).resolves.toBe(business);
    expect(urls.count).not.toHaveBeenCalled();
  });

  it('recurso fora do plano → 403', async () => {
    await expect(service.assertFeature(user, 'customCodes')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(service.assertFeature(user, 'apiAccess', pro)).resolves.toBe(pro);
  });

  it('início do mês em UTC', () => {
    expect(startOfMonthUtc(new Date('2026-12-17T10:00:00Z')).toISOString()).toBe(
      '2026-12-01T00:00:00.000Z',
    );
  });
});
