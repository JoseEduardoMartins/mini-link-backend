import { Module } from '@nestjs/common';
import { ClickModule } from '@/modules/click/click.module';
import { UrlModule } from '@/modules/url/url.module';
import { RedirectController } from './redirect.controller';

/** Fica FORA de API_MODULES (app.routes.ts): responde na raiz, sem /api. */
@Module({
  imports: [UrlModule, ClickModule],
  controllers: [RedirectController],
})
export class RedirectModule {}
