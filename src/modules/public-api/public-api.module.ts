import { Module } from '@nestjs/common';
import { AnalyticsModule } from '@/modules/analytics/analytics.module';
import { ApiKeyModule } from '@/modules/api-key/api-key.module';
import { UrlModule } from '@/modules/url/url.module';
import { PublicApiController } from './public-api.controller';

@Module({
  imports: [UrlModule, AnalyticsModule, ApiKeyModule],
  controllers: [PublicApiController],
})
export class PublicApiModule {}
