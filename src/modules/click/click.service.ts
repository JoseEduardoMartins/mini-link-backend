import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { sha256 } from '@/common/helpers/hash.helper';
import { Url } from '@/modules/url/url.entity';
import { normalizeCountry, parseUserAgent, referrerHost } from './click-parser.helper';
import { Click } from './click.entity';

/** O que o redirect extrai da requisição (síncrono, antes de responder). */
export interface ClickContext {
  ip: string | undefined;
  userAgent: string | undefined;
  referer: string | undefined;
  /** Header cf-ipcountry, quando atrás da Cloudflare. */
  countryHeader: string | undefined;
}

type GeoLookup = (ip: string) => { country?: string; region?: string } | null;

@Injectable()
export class ClickService {
  private readonly logger = new Logger(ClickService.name);
  private geo: GeoLookup | null | undefined;

  constructor(
    @InjectRepository(Click) private readonly clicks: Repository<Click>,
    @InjectRepository(Url) private readonly urls: Repository<Url>,
    private readonly config: ConfigService,
  ) {}

  /**
   * Registra o clique sem atrasar o redirect: quem chama não espera (nem vê)
   * erros — falha de analytics nunca pode derrubar o link.
   */
  record(urlId: string, ctx: ClickContext): void {
    this.save(urlId, ctx).catch((error) =>
      this.logger.error(`Falha ao registrar clique: ${(error as Error).message}`),
    );
  }

  async save(urlId: string, ctx: ClickContext): Promise<void> {
    const agent = parseUserAgent(ctx.userAgent);
    const location = this.locate(ctx);
    await this.clicks.insert({
      urlId,
      ipHash: ctx.ip ? this.hashIp(ctx.ip) : null,
      country: location.country,
      region: location.region,
      device: agent.device,
      browser: agent.browser,
      os: agent.os,
      referrerHost: referrerHost(ctx.referer),
      isBot: agent.isBot,
    });
    if (!agent.isBot) {
      await this.urls
        .createQueryBuilder()
        .update()
        .set({ clickCount: () => 'click_count + 1', lastClickedAt: () => 'UTC_TIMESTAMP(3)' })
        .where('id = :urlId', { urlId })
        .execute();
    }
  }

  /** Hash com sal diário: conta visitantes únicos no dia sem guardar o IP (LGPD). */
  private hashIp(ip: string): string {
    const day = new Date().toISOString().slice(0, 10);
    return sha256(`${this.config.get('app.clickHashSalt')}:${day}:${ip}`);
  }

  private locate(ctx: ClickContext): { country: string | null; region: string | null } {
    const fromHeader = normalizeCountry(ctx.countryHeader);
    const geo = ctx.ip ? this.geoLookup()?.(ctx.ip) : null;
    return {
      country: fromHeader ?? normalizeCountry(geo?.country),
      region: geo?.region ? geo.region.slice(0, 80) : null,
    };
  }

  /** Carrega a base do geoip-lite só no primeiro uso (e só se habilitada). */
  private geoLookup(): GeoLookup | null {
    if (this.geo !== undefined) return this.geo;
    if (!this.config.get<boolean>('app.geoipEnabled')) return (this.geo = null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const geoip = require('geoip-lite');
      this.geo = (ip: string) => geoip.lookup(ip);
    } catch (error) {
      this.logger.warn(`geoip-lite indisponível: ${(error as Error).message}`);
      this.geo = null;
    }
    return this.geo;
  }
}
