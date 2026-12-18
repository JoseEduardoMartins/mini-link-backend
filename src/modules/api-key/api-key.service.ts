import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { randomToken, sha256 } from '@/common/helpers/hash.helper';
import { PlanService } from '@/modules/plan/plan.service';
import { User } from '@/modules/user/user.entity';
import { ApiKey } from './api-key.entity';
import { CreateApiKeyDto } from './dto/api-key.dto';

export const API_KEY_PREFIX = 'mlk_';
const LAST_USED_DEBOUNCE_MS = 60_000;

@Injectable()
export class ApiKeyService {
  constructor(
    @InjectRepository(ApiKey) private readonly repo: Repository<ApiKey>,
    private readonly plans: PlanService,
  ) {}

  list(user: User): Promise<ApiKey[]> {
    return this.repo.find({ where: { userId: user.id }, order: { createdAt: 'DESC' } });
  }

  /** Devolve a chave completa UMA vez; depois só o prefixo fica visível. */
  async create(user: User, dto: CreateApiKeyDto): Promise<{ apiKey: ApiKey; key: string }> {
    const plan = await this.plans.assertFeature(user, 'apiAccess');
    const active = await this.repo.count({ where: { userId: user.id, revokedAt: IsNull() } });
    if (active >= plan.maxApiKeys) {
      throw new ForbiddenException(
        `O plano ${plan.name} permite até ${plan.maxApiKeys} chave(s) ativa(s). Revogue uma para criar outra.`,
      );
    }
    const visible = randomToken(6).replace(/[-_]/g, 'x').slice(0, 8);
    const key = `${API_KEY_PREFIX}${visible}_${randomToken(24)}`;
    const apiKey = await this.repo.save(
      this.repo.create({
        userId: user.id,
        name: dto.name,
        prefix: `${API_KEY_PREFIX}${visible}`,
        keyHash: sha256(key),
      }),
    );
    return { apiKey, key };
  }

  async revoke(user: User, id: string): Promise<void> {
    const apiKey = await this.repo.findOne({ where: { id, userId: user.id } });
    if (!apiKey) throw new NotFoundException('Chave não encontrada.');
    if (!apiKey.revokedAt) await this.repo.update(apiKey.id, { revokedAt: new Date() });
  }

  /** Chave ativa + dono (para o ApiKeyGuard). */
  async authenticate(key: string): Promise<ApiKey | null> {
    if (!key?.startsWith(API_KEY_PREFIX) || key.length > 120) return null;
    const apiKey = await this.repo.findOne({
      where: { keyHash: sha256(key), revokedAt: IsNull() },
      relations: { user: true },
    });
    if (!apiKey) return null;
    if (!apiKey.lastUsedAt || Date.now() - apiKey.lastUsedAt.getTime() > LAST_USED_DEBOUNCE_MS) {
      void this.repo.update(apiKey.id, { lastUsedAt: new Date() }).catch(() => undefined);
    }
    return apiKey;
  }
}
