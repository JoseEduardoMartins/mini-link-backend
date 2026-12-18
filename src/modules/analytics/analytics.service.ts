import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { paginated } from '@/common/dtos/paginated';
import { Click } from '@/modules/click/click.entity';
import { Url } from '@/modules/url/url.entity';
import { PlanService } from '@/modules/plan/plan.service';
import { UrlService } from '@/modules/url/url.service';
import { User } from '@/modules/user/user.entity';
import { AnalyticsQueryDto, ClickHistoryQueryDto } from './dto/analytics.dto';
import {
  addDays,
  fillSeries,
  MAX_PERIOD_DAYS,
  offsetLabel,
  Period,
  resolvePeriod,
  startOfDayIn,
  tzOffsetMinutes,
} from './period.helper';

export interface BreakdownItem {
  /** null = não identificado */
  key: string | null;
  clicks: number;
}

export interface Breakdowns {
  countries: BreakdownItem[];
  devices: BreakdownItem[];
  browsers: BreakdownItem[];
  os: BreakdownItem[];
  referrers: BreakdownItem[];
}

export interface AnalyticsSummary extends Breakdowns {
  period: Period;
  totalClicks: number;
  uniqueVisitors: number;
  series: { date: string; clicks: number }[];
}

type Scope = { userId: string } | { urlId: string };

const BREAKDOWN_COLUMNS: Record<keyof Breakdowns, string> = {
  countries: 'c.country',
  devices: 'c.device',
  browsers: 'c.browser',
  os: 'c.os',
  referrers: 'c.referrer_host',
};
const BREAKDOWN_LIMIT = 10;

/**
 * Data local do clique. CONVERT_TZ com o nome do fuso acerta o horário de
 * verão; se o banco não tiver as tabelas de fuso (devolve NULL), cai no
 * deslocamento fixo do fim do período.
 */
const LOCAL_DAY = `DATE(COALESCE(CONVERT_TZ(c.clicked_at, '+00:00', :tz), CONVERT_TZ(c.clicked_at, '+00:00', :tzOffset)))`;

/**
 * Métricas de acesso. Robôs são gravados mas ficam fora de todos os números.
 * Os dias são agrupados no fuso pedido (padrão: São Paulo).
 */
@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Click) private readonly clicks: Repository<Click>,
    @InjectRepository(Url) private readonly urls: Repository<Url>,
    private readonly urlService: UrlService,
    private readonly plans: PlanService,
  ) {}

  /** Quanto histórico o plano do usuário enxerga. */
  private async maxDays(user: User): Promise<number> {
    return (await this.plans.planOf(user.id)).analyticsDays ?? MAX_PERIOD_DAYS;
  }

  async overview(user: User, query: AnalyticsQueryDto) {
    const period = resolvePeriod(query, await this.maxDays(user));
    const scope: Scope = { userId: user.id };
    const [summary, topLinks, totalLinks] = await Promise.all([
      this.summary(scope, period),
      this.topLinks(user.id, period),
      this.urls.count({ where: { userId: user.id } }),
    ]);
    return { ...summary, totalLinks, topLinks };
  }

  async forLink(user: User, urlId: string, query: AnalyticsQueryDto) {
    const link = await this.urlService.findOwned(user, urlId);
    const period = resolvePeriod(query, await this.maxDays(user));
    return { link, ...(await this.summary({ urlId: link.id }, period)) };
  }

  /** Histórico de acessos de um link (inclui robôs, marcados). */
  async history(user: User, urlId: string, query: ClickHistoryQueryDto) {
    const link = await this.urlService.findOwned(user, urlId);
    const { page = 1, limit = 10 } = query;
    const [rows, total] = await this.clicks.findAndCount({
      where: { urlId: link.id },
      select: {
        id: true,
        clickedAt: true,
        country: true,
        region: true,
        device: true,
        browser: true,
        os: true,
        referrerHost: true,
        isBot: true,
      },
      order: { clickedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginated(rows, total, page, limit);
  }

  async summary(scope: Scope, period: Period): Promise<AnalyticsSummary> {
    const [totals, seriesRows, ...breakdowns] = await Promise.all([
      this.base(scope, period)
        .select('COUNT(*)', 'clicks')
        .addSelect(`COUNT(DISTINCT c.ip_hash, ${LOCAL_DAY})`, 'visitors')
        .getRawOne<{ clicks: string; visitors: string }>(),
      this.base(scope, period)
        .select(`DATE_FORMAT(${LOCAL_DAY}, '%Y-%m-%d')`, 'day')
        .addSelect('COUNT(*)', 'clicks')
        .groupBy('day')
        .getRawMany<{ day: string; clicks: string }>(),
      ...Object.values(BREAKDOWN_COLUMNS).map((column) => this.breakdown(scope, period, column)),
    ]);
    const keys = Object.keys(BREAKDOWN_COLUMNS) as (keyof Breakdowns)[];
    return {
      period,
      totalClicks: Number(totals?.clicks ?? 0),
      uniqueVisitors: Number(totals?.visitors ?? 0),
      series: fillSeries(
        period,
        seriesRows.map((r) => ({ day: r.day, clicks: Number(r.clicks) })),
      ),
      ...(Object.fromEntries(keys.map((k, i) => [k, breakdowns[i]])) as unknown as Breakdowns),
    };
  }

  private async topLinks(userId: string, period: Period) {
    const rows = await this.base({ userId }, period)
      .select('u.id', 'id')
      .addSelect('u.code', 'code')
      .addSelect('u.title', 'title')
      .addSelect('u.original_url', 'originalUrl')
      .addSelect('COUNT(*)', 'clicks')
      .groupBy('u.id')
      .addGroupBy('u.code')
      .addGroupBy('u.title')
      .addGroupBy('u.original_url')
      .orderBy('clicks', 'DESC')
      .limit(5)
      .getRawMany<{
        id: string;
        code: string;
        title: string | null;
        originalUrl: string;
        clicks: string;
      }>();
    return rows.map((r) => ({
      ...r,
      clicks: Number(r.clicks),
      shortUrl: this.urlService.shortUrl(r.code),
    }));
  }

  private async breakdown(scope: Scope, period: Period, column: string): Promise<BreakdownItem[]> {
    const rows = await this.base(scope, period)
      .select(column, 'key')
      .addSelect('COUNT(*)', 'clicks')
      .groupBy(column)
      .orderBy('clicks', 'DESC')
      .limit(BREAKDOWN_LIMIT)
      .getRawMany<{ key: string | null; clicks: string }>();
    return rows.map((r) => ({ key: r.key, clicks: Number(r.clicks) }));
  }

  /** Cliques humanos do escopo no período (dias locais, fim inclusivo). */
  private base(scope: Scope, period: Period): SelectQueryBuilder<Click> {
    const qb = this.clicks
      .createQueryBuilder('c')
      .innerJoin('c.url', 'u')
      .where('c.is_bot = 0')
      .andWhere('c.clicked_at >= :from', { from: startOfDayIn(period.from, period.tz) })
      .andWhere('c.clicked_at < :until', { until: startOfDayIn(addDays(period.to, 1), period.tz) })
      .setParameters({
        tz: period.tz,
        tzOffset: offsetLabel(tzOffsetMinutes(period.tz, startOfDayIn(period.to, period.tz))),
      });
    if ('urlId' in scope) qb.andWhere('c.url_id = :urlId', { urlId: scope.urlId });
    else qb.andWhere('u.user_id = :userId', { userId: scope.userId });
    return qb;
  }
}
