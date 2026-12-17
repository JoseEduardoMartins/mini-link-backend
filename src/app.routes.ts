import { Routes } from '@nestjs/core';
import { AbuseReportModule } from './modules/abuse-report/abuse-report.module';
import { AdminModule } from './modules/admin/admin.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ApiKeyModule } from './modules/api-key/api-key.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { PlanModule } from './modules/plan/plan.module';
import { PublicApiModule } from './modules/public-api/public-api.module';
import { QrCodeModule } from './modules/qr-code/qr-code.module';
import { UrlModule } from './modules/url/url.module';
import { UserModule } from './modules/user/user.module';

/**
 * Módulos servidos sob `/api`. O redirecionamento público (`GET /:code`) fica
 * de fora de propósito, na raiz do domínio curto.
 *
 * Por que não `setGlobalPrefix('api', { exclude: [':code'] })`: o padrão
 * `:code` casa com qualquer rota GET de um segmento (`health`, `links`...),
 * que perderiam o prefixo.
 */
export const API_MODULES = [
  AuthModule,
  UserModule,
  PlanModule,
  UrlModule,
  QrCodeModule,
  AnalyticsModule,
  ApiKeyModule,
  PublicApiModule,
  AbuseReportModule,
  AdminModule,
  HealthModule,
];

export const routes: Routes = [{ path: 'api', children: API_MODULES }];
