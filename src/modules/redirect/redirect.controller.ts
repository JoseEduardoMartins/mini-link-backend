import { Controller, Get, Param, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { Public } from '@/common/decorators/public.decorator';
import { ClickService } from '@/modules/click/click.service';
import { CUSTOM_CODE_PATTERN } from '@/modules/url/code-generator.helper';
import { UrlStatus } from '@/modules/url/url.entity';
import { UrlService } from '@/modules/url/url.service';

/**
 * Redirecionamento público dos links curtos, na raiz do domínio (fora do /api).
 * 302 (e não 301) para o navegador não guardar o destino em cache: cada acesso
 * passa por aqui e é contado, e a edição do destino vale na hora.
 */
@ApiExcludeController()
@Public()
@Controller()
export class RedirectController {
  constructor(
    private readonly urls: UrlService,
    private readonly clicks: ClickService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  root(@Res() res: Response) {
    res.redirect(302, this.config.get('app.frontendUrl'));
  }

  @Get(':code')
  @Throttle({ default: { limit: 600, ttl: 60_000 } })
  async redirect(@Param('code') code: string, @Req() req: Request, @Res() res: Response) {
    res.set('Cache-Control', 'private, no-store');
    if (!CUSTOM_CODE_PATTERN.test(code)) return this.fail(res, 'not-found', code);

    const url = await this.urls.resolve(code);
    if (!url) return this.fail(res, 'not-found', code);
    // Conta desativada pela moderação: os links dela param junto.
    if (url.status === UrlStatus.BLOCKED || !url.ownerActive) {
      return this.fail(res, 'blocked', code);
    }
    if (url.expiresAt && new Date(url.expiresAt).getTime() <= Date.now()) {
      return this.fail(res, 'expired', code);
    }

    // HEAD (pré-visualizações, verificadores de link) não conta como clique.
    if (req.method === 'GET') {
      this.clicks.record(url.id, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
        referer: req.get('referer'),
        countryHeader: req.get('cf-ipcountry'),
      });
    }
    res.redirect(302, url.originalUrl);
  }

  private fail(res: Response, reason: 'not-found' | 'expired' | 'blocked', code: string) {
    const target = new URL(`${this.config.get('app.frontendUrl')}/link/${reason}`);
    if (CUSTOM_CODE_PATTERN.test(code)) target.searchParams.set('code', code);
    res.redirect(302, target.toString());
  }
}
