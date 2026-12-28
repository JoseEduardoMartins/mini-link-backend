import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';
import { paginated } from '@/common/dtos/paginated';
import { AbuseReport } from '@/modules/abuse-report/abuse-report.entity';
import { PlanService } from '@/modules/plan/plan.service';
import { Url, UrlStatus } from '@/modules/url/url.entity';
import { likeTerm, UrlService } from '@/modules/url/url.service';
import { User, UserRole } from '@/modules/user/user.entity';
import {
  AdminLinksQueryDto,
  AdminReportsQueryDto,
  AdminUpdateUserDto,
  AdminUsersQueryDto,
  ResolveReportDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly ds: DataSource,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Url) private readonly urls: Repository<Url>,
    @InjectRepository(AbuseReport) private readonly reports: Repository<AbuseReport>,
    private readonly urlService: UrlService,
    private readonly plans: PlanService,
  ) {}

  /** Indicadores gerais da plataforma (cliques sempre sem robôs). */
  async stats() {
    const [row] = await this.ds.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM users WHERE is_active = 1) AS activeUsers,
        (SELECT COUNT(*) FROM users WHERE created_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY) AS newUsers30d,
        (SELECT COUNT(*) FROM urls WHERE deleted_at IS NULL) AS links,
        (SELECT COUNT(*) FROM urls WHERE created_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY) AS newLinks30d,
        (SELECT COUNT(*) FROM urls WHERE deleted_at IS NULL AND status = 'blocked') AS blockedLinks,
        (SELECT COUNT(*) FROM clicks WHERE is_bot = 0) AS clicks,
        (SELECT COUNT(*) FROM clicks WHERE is_bot = 0 AND clicked_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY) AS clicks30d,
        (SELECT COUNT(*) FROM abuse_reports WHERE status = 'open') AS openReports`);
    const plans: { planCode: string; users: string }[] = await this.ds.query(`
      SELECT COALESCE(s.plan_code, 'free') AS planCode, COUNT(*) AS users
      FROM users u
      LEFT JOIN subscriptions s ON s.user_id = u.id AND s.status = 'active'
        AND (s.current_period_end IS NULL OR s.current_period_end > UTC_TIMESTAMP(3))
      GROUP BY 1 ORDER BY 2 DESC`);
    return {
      ...Object.fromEntries(Object.entries(row).map(([k, v]) => [k, Number(v)])),
      usersByPlan: plans.map((p) => ({ planCode: p.planCode, users: Number(p.users) })),
    };
  }

  async listUsers(query: AdminUsersQueryDto) {
    const { page = 1, limit = 10 } = query;
    const qb = this.users
      .createQueryBuilder('u')
      .leftJoin(
        'subscriptions',
        's',
        `s.user_id = u.id AND s.status = 'active' AND (s.current_period_end IS NULL OR s.current_period_end > UTC_TIMESTAMP(3))`,
      )
      .addSelect(`COALESCE(s.plan_code, 'free')`, 'plan_code')
      .addSelect(
        `(SELECT COUNT(*) FROM urls l WHERE l.user_id = u.id AND l.deleted_at IS NULL)`,
        'link_count',
      );
    if (query.search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('LOWER(u.name) LIKE :term', { term: likeTerm(query.search) })
            .orWhere('LOWER(u.email) LIKE :term'),
        ),
      );
    }
    if (query.status) qb.andWhere('u.is_active = :active', { active: query.status === 'active' });
    const total = await qb.getCount();
    const { entities, raw } = await qb
      .orderBy('u.created_at', 'DESC')
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawAndEntities();
    const data = entities.map((user, i) => ({
      ...user,
      passwordHash: undefined,
      planCode: raw[i].plan_code as string,
      linkCount: Number(raw[i].link_count),
    }));
    return paginated(data, total, page, limit);
  }

  async updateUser(admin: User, id: string, dto: AdminUpdateUserDto): Promise<User> {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Usuário não encontrado.');
    if (user.id === admin.id && (dto.isActive === false || dto.role === UserRole.USER)) {
      throw new BadRequestException('Você não pode desativar nem rebaixar a própria conta.');
    }
    const activeChanged = dto.isActive !== undefined && dto.isActive !== user.isActive;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;
    if (dto.role !== undefined) user.role = dto.role;
    const saved = await this.users.save(user);
    // Os links da conta saem (ou voltam) do ar na hora, sem esperar o cache vencer.
    if (activeChanged) this.urlService.clearResolveCache();
    return saved;
  }

  async setPlan(id: string, planCode: string) {
    if (!(await this.users.exists({ where: { id } }))) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    await this.plans.setPlan(id, planCode);
    return { userId: id, planCode };
  }

  async listLinks(query: AdminLinksQueryDto) {
    const { page = 1, limit = 10 } = query;
    const qb = this.urls
      .createQueryBuilder('url')
      .leftJoin('url.user', 'owner')
      .addSelect(['owner.id', 'owner.name', 'owner.email']);
    this.urlService.applyFilters(qb, { status: query.status });
    if (query.search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('LOWER(url.code) LIKE :term', { term: likeTerm(query.search) })
            .orWhere('LOWER(url.title) LIKE :term')
            .orWhere('LOWER(url.original_url) LIKE :term')
            .orWhere('LOWER(owner.email) LIKE :term'),
        ),
      );
    }
    const [rows, total] = await qb
      .orderBy('url.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    const data = rows.map((url) => {
      const owner = url.user
        ? { id: url.user.id, name: url.user.name, email: url.user.email }
        : null;
      return { ...this.urlService.withShortUrl(url), user: undefined, owner };
    });
    return paginated(data, total, page, limit);
  }

  blockLink(id: string, reason: string | null) {
    return this.urlService.setStatus(id, UrlStatus.BLOCKED, reason);
  }

  unblockLink(id: string) {
    return this.urlService.setStatus(id, UrlStatus.ACTIVE, null);
  }

  async listReports(query: AdminReportsQueryDto) {
    const { page = 1, limit = 10 } = query;
    const qb = this.reports
      .createQueryBuilder('r')
      .leftJoin('r.url', 'url')
      .addSelect(['url.id', 'url.code', 'url.originalUrl', 'url.status', 'url.title']);
    if (query.status) qb.andWhere('r.status = :status', { status: query.status });
    if (query.search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('LOWER(url.code) LIKE :term', { term: likeTerm(query.search) })
            .orWhere('LOWER(url.original_url) LIKE :term')
            .orWhere('LOWER(r.details) LIKE :term'),
        ),
      );
    }
    const [rows, total] = await qb
      .orderBy('r.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    const data = rows.map((r) => ({
      ...r,
      url: r.url ? { ...r.url, shortUrl: this.urlService.shortUrl(r.url.code) } : null,
    }));
    return paginated(data, total, page, limit);
  }

  async resolveReport(admin: User, id: string, dto: ResolveReportDto) {
    const report = await this.reports.findOne({ where: { id } });
    if (!report) throw new NotFoundException('Denúncia não encontrada.');
    if (dto.blockLink) await this.blockLink(report.urlId, dto.note ?? 'Denúncia procedente');
    report.status = dto.status;
    report.resolutionNote = dto.note ?? null;
    report.resolvedBy = admin.id;
    report.resolvedAt = new Date();
    return this.reports.save(report);
  }
}
