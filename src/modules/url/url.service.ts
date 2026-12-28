import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { paginated, Paginated } from '@/common/dtos/paginated';
import { isUniqueViolation } from '@/common/helpers/db-error.helper';
import { PlanService } from '@/modules/plan/plan.service';
import { User } from '@/modules/user/user.entity';
import { generateCode, isReservedCode } from './code-generator.helper';
import { CachedUrl, UrlCacheService } from './url-cache.service';
import { validateDestinationUrl } from './url-validation.helper';
import { utmCampaignOf } from './utm.helper';
import { Url, UrlStatus } from './url.entity';
import { CreateUrlDto, ListUrlsQueryDto, UpdateUrlDto } from './dto/url.dto';

const MAX_GENERATE_ATTEMPTS = 5;

/** Termo de busca para `LOWER(coluna) LIKE :term` (escapa curingas, ignora maiúsculas). */
export const likeTerm = (search: string) =>
  `%${search.toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export interface CampaignSummary {
  campaign: string;
  links: number;
  clicks: number;
}

export type CodeAvailability = { available: true } | { available: false; reason: string };

@Injectable()
export class UrlService {
  constructor(
    @InjectRepository(Url) private readonly repo: Repository<Url>,
    private readonly cache: UrlCacheService,
    private readonly config: ConfigService,
    private readonly plans: PlanService,
  ) {}

  /** URL curta completa de um código. */
  shortUrl(code: string): string {
    return `${this.config.get('app.shortBaseUrl')}/${code}`;
  }

  withShortUrl<T extends Url>(url: T): T {
    url.shortUrl = this.shortUrl(url.code);
    return url;
  }

  async create(user: User, dto: CreateUrlDto): Promise<Url> {
    const originalUrl = this.assertDestination(dto.originalUrl);
    const expiresAt = this.parseExpiration(dto.expiresAt);
    const plan = await this.plans.assertCanCreateLink(user);

    if (dto.code) {
      await this.plans.assertFeature(user, 'customCodes', plan);
      const availability = await this.checkCode(dto.code);
      if (availability.available === false) throw new ConflictException(availability.reason);
      return this.insert({
        userId: user.id,
        originalUrl,
        title: dto.title ?? null,
        expiresAt,
        code: dto.code,
        isCustom: true,
      });
    }

    // Código gerado: em caso (raríssimo) de colisão, tenta outro.
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.insert({
          userId: user.id,
          originalUrl,
          title: dto.title ?? null,
          expiresAt,
          code: generateCode(),
          isCustom: false,
        });
      } catch (error) {
        if (!(error instanceof ConflictException) || attempt >= MAX_GENERATE_ATTEMPTS) throw error;
      }
    }
  }

  async findAll(user: User, query: ListUrlsQueryDto): Promise<Paginated<Url>> {
    const { page = 1, limit = 10 } = query;
    const qb = this.repo
      .createQueryBuilder('url')
      .where('url.user_id = :userId', { userId: user.id });
    this.applyFilters(qb, query);
    const sort = query.sort ?? 'createdAt';
    const order = (query.order ?? 'desc').toUpperCase() as 'ASC' | 'DESC';
    // O MySQL não tem NULLS LAST: links nunca clicados vão para o fim nos dois sentidos.
    if (sort === 'lastClickedAt') qb.orderBy('url.last_clicked_at IS NULL', 'ASC');
    const [rows, total] = await qb
      .addOrderBy(`url.${sort}`, order)
      .addOrderBy('url.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return paginated(
      rows.map((u) => this.withShortUrl(u)),
      total,
      page,
      limit,
    );
  }

  /** Campanhas (utm_campaign) dos links do usuário, para o filtro da lista. */
  async campaigns(user: User): Promise<CampaignSummary[]> {
    const rows: { campaign: string; links: string; clicks: string | null }[] = await this.repo
      .createQueryBuilder('url')
      .select('url.utm_campaign', 'campaign')
      .addSelect('COUNT(*)', 'links')
      .addSelect('SUM(url.click_count)', 'clicks')
      .where('url.user_id = :userId', { userId: user.id })
      .andWhere('url.utm_campaign IS NOT NULL')
      .groupBy('url.utm_campaign')
      .orderBy('links', 'DESC')
      .addOrderBy('campaign', 'ASC')
      .limit(100)
      .getRawMany();
    return rows.map((r) => ({
      campaign: r.campaign,
      links: Number(r.links),
      clicks: Number(r.clicks ?? 0),
    }));
  }

  /** Filtros de busca/status/campanha reaproveitados pela listagem do admin. */
  applyFilters(
    qb: ReturnType<Repository<Url>['createQueryBuilder']>,
    query: { search?: string; status?: string; campaign?: string },
  ): void {
    if (query.campaign) qb.andWhere('url.utm_campaign = :campaign', { campaign: query.campaign });
    if (query.search) {
      const term = likeTerm(query.search);
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('LOWER(url.code) LIKE :term', { term })
            .orWhere('LOWER(url.title) LIKE :term', { term })
            .orWhere('LOWER(url.original_url) LIKE :term', { term }),
        ),
      );
    }
    if (query.status === 'blocked') qb.andWhere(`url.status = 'blocked'`);
    if (query.status === 'expired') {
      qb.andWhere(
        `url.status = 'active' AND url.expires_at IS NOT NULL AND url.expires_at <= UTC_TIMESTAMP(3)`,
      );
    }
    if (query.status === 'active') {
      qb.andWhere(
        `url.status = 'active' AND (url.expires_at IS NULL OR url.expires_at > UTC_TIMESTAMP(3))`,
      );
    }
  }

  /** Link do usuário; 404 se não existir ou for de outra pessoa (não revela qual). */
  async findOwned(user: User, id: string): Promise<Url> {
    const url = await this.repo.findOne({ where: { id, userId: user.id } });
    if (!url) throw new NotFoundException('Link não encontrado.');
    return this.withShortUrl(url);
  }

  async update(user: User, id: string, dto: UpdateUrlDto): Promise<Url> {
    const url = await this.findOwned(user, id);
    if (dto.originalUrl !== undefined) {
      url.originalUrl = this.assertDestination(dto.originalUrl);
      url.utmCampaign = utmCampaignOf(url.originalUrl);
    }
    if (dto.title !== undefined) url.title = dto.title;
    if (dto.expiresAt !== undefined) url.expiresAt = this.parseExpiration(dto.expiresAt);
    await this.repo.save(url);
    this.cache.invalidate(url.code);
    return this.withShortUrl(url);
  }

  /** Soft delete: o código fica reservado para sempre (QR Codes impressos não mudam de destino). */
  async remove(user: User, id: string): Promise<void> {
    const url = await this.findOwned(user, id);
    await this.repo.softDelete(url.id);
    this.cache.invalidate(url.code);
  }

  async checkCode(code: string): Promise<CodeAvailability> {
    if (isReservedCode(code))
      return { available: false, reason: 'Este código é reservado. Escolha outro.' };
    // Inclui os excluídos: código usado uma vez nunca volta a ficar livre.
    const taken = await this.repo.exists({ where: { code }, withDeleted: true });
    if (taken) return { available: false, reason: 'Este código já está em uso. Escolha outro.' };
    return { available: true };
  }

  /** Resolução usada pelo redirect (com cache). Ignora links excluídos. */
  async resolve(code: string): Promise<CachedUrl | null> {
    const cached = this.cache.get(code);
    if (cached !== undefined) return cached;
    const url = await this.repo.findOne({
      where: { code },
      relations: { user: true },
      select: {
        id: true,
        originalUrl: true,
        status: true,
        expiresAt: true,
        user: { id: true, isActive: true },
      },
    });
    const value: CachedUrl | null = url
      ? {
          id: url.id,
          originalUrl: url.originalUrl,
          status: url.status,
          expiresAt: url.expiresAt,
          ownerActive: url.user?.isActive ?? false,
        }
      : null;
    this.cache.set(code, value);
    return value;
  }

  /**
   * Esquece todas as resoluções em cache. Usado quando uma conta é ativada ou
   * desativada: muda o destino de todos os links dela de uma vez.
   */
  clearResolveCache(): void {
    this.cache.clear();
  }

  /** Bloqueio/desbloqueio pela moderação. */
  async setStatus(id: string, status: UrlStatus, reason: string | null): Promise<Url> {
    const url = await this.repo.findOne({ where: { id } });
    if (!url) throw new NotFoundException('Link não encontrado.');
    url.status = status;
    url.blockedReason = status === UrlStatus.BLOCKED ? reason : null;
    await this.repo.save(url);
    this.cache.invalidate(url.code);
    return this.withShortUrl(url);
  }

  private async insert(data: Partial<Url>): Promise<Url> {
    try {
      const utmCampaign = data.originalUrl ? utmCampaignOf(data.originalUrl) : null;
      const saved = await this.repo.save(this.repo.create({ ...data, utmCampaign }));
      return this.withShortUrl(saved);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Este código já está em uso. Escolha outro.');
      }
      throw error;
    }
  }

  private assertDestination(raw: string): string {
    const hosts = [
      this.config.get<string>('app.shortBaseUrl'),
      this.config.get<string>('app.frontendUrl'),
    ]
      .map((u) => {
        try {
          return new URL(u).hostname;
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    const result = validateDestinationUrl(raw, {
      ownHosts: hosts,
      blockedDomains: this.config.get<string[]>('app.blockedDomains') ?? [],
    });
    if (result.ok === false) throw new BadRequestException(result.error);
    return result.url;
  }

  private parseExpiration(value: string | null | undefined): Date | null {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new BadRequestException('Expiração: data inválida.');
    if (date.getTime() <= Date.now()) {
      throw new BadRequestException('A expiração precisa ser uma data futura.');
    }
    return date;
  }
}
