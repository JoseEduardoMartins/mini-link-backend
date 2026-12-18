import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThanOrEqual, Repository } from 'typeorm';
import { ApiKey } from '@/modules/api-key/api-key.entity';
import { Url } from '@/modules/url/url.entity';
import { User } from '@/modules/user/user.entity';
import { Plan, PlanCode } from './plan.entity';
import { Subscription, SubscriptionStatus } from './subscription.entity';

export type PlanFeature = 'customCodes' | 'apiAccess';

const FEATURE_MESSAGES: Record<PlanFeature, string> = {
  customCodes: 'Links com código personalizado estão disponíveis a partir do plano Pro.',
  apiAccess: 'A API de integração está disponível a partir do plano Pro.',
};

export interface PlanUsage {
  linksThisMonth: number;
  maxLinksPerMonth: number | null;
  apiKeys: number;
  maxApiKeys: number;
  /** Primeiro dia do próximo mês (quando a cota renova), em UTC. */
  resetsAt: string;
}

/** Início do mês corrente (UTC). A cota mensal renova no dia 1º. */
export function startOfMonthUtc(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

@Injectable()
export class PlanService {
  constructor(
    @InjectRepository(Plan) private readonly plans: Repository<Plan>,
    @InjectRepository(Subscription) private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(Url) private readonly urls: Repository<Url>,
    @InjectRepository(ApiKey) private readonly apiKeys: Repository<ApiKey>,
  ) {}

  listPublic(): Promise<Plan[]> {
    return this.plans.find({ where: { isActive: true }, order: { sortOrder: 'ASC' } });
  }

  async getByCode(code: string): Promise<Plan> {
    const plan = await this.plans.findOne({ where: { code } });
    if (!plan) throw new NotFoundException('Plano não encontrado.');
    return plan;
  }

  /** Plano vigente: assinatura ativa e dentro do período; senão, o grátis. */
  async planOf(userId: string): Promise<Plan> {
    const sub = await this.subscriptions.findOne({ where: { userId }, relations: { plan: true } });
    const valid =
      sub?.plan &&
      sub.status === SubscriptionStatus.ACTIVE &&
      (!sub.currentPeriodEnd || sub.currentPeriodEnd.getTime() > Date.now());
    return valid ? sub.plan : this.getByCode(PlanCode.FREE);
  }

  async subscriptionOf(user: User) {
    const [plan, subscription, usage] = await Promise.all([
      this.planOf(user.id),
      this.subscriptions.findOne({ where: { userId: user.id } }),
      this.usage(user),
    ]);
    return { plan, subscription, usage };
  }

  async usage(user: User, plan?: Plan): Promise<PlanUsage> {
    const current = plan ?? (await this.planOf(user.id));
    const monthStart = startOfMonthUtc();
    const [linksThisMonth, apiKeys] = await Promise.all([
      // Conta os excluídos também: criar e apagar não "devolve" cota.
      this.urls.count({
        where: { userId: user.id, createdAt: MoreThanOrEqual(monthStart) },
        withDeleted: true,
      }),
      this.apiKeys.count({ where: { userId: user.id, revokedAt: IsNull() } }),
    ]);
    const next = new Date(monthStart);
    next.setUTCMonth(next.getUTCMonth() + 1);
    return {
      linksThisMonth,
      maxLinksPerMonth: current.maxLinksPerMonth,
      apiKeys,
      maxApiKeys: current.maxApiKeys,
      resetsAt: next.toISOString(),
    };
  }

  /** 402 quando a cota mensal de links acabou. */
  async assertCanCreateLink(user: User): Promise<Plan> {
    const plan = await this.planOf(user.id);
    if (plan.maxLinksPerMonth !== null) {
      const { linksThisMonth } = await this.usage(user, plan);
      if (linksThisMonth >= plan.maxLinksPerMonth) {
        throw new HttpException(
          `Você atingiu o limite de ${plan.maxLinksPerMonth} links por mês do plano ${plan.name}. ` +
            'Faça upgrade ou aguarde a renovação no dia 1º.',
          HttpStatus.PAYMENT_REQUIRED,
        );
      }
    }
    return plan;
  }

  /** 403 quando o plano não inclui o recurso. */
  async assertFeature(user: User, feature: PlanFeature, plan?: Plan): Promise<Plan> {
    const current = plan ?? (await this.planOf(user.id));
    if (!current[feature]) throw new ForbiddenException(FEATURE_MESSAGES[feature]);
    return current;
  }

  /** Troca o plano (administração; futuro webhook do gateway de pagamento). */
  async setPlan(userId: string, planCode: string): Promise<Subscription> {
    await this.getByCode(planCode);
    const existing = await this.subscriptions.findOne({ where: { userId } });
    const sub = existing ?? this.subscriptions.create({ userId });
    sub.planCode = planCode;
    sub.status = SubscriptionStatus.ACTIVE;
    sub.currentPeriodEnd = null;
    return this.subscriptions.save(sub);
  }
}
