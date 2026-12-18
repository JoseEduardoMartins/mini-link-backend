import { ClassSerializerInterceptor, Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR, RouterModule } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import appConfig from './config/app.config';
import jwtConfig from './config/jwt.config';
import mailConfig from './config/mail.config';
import { databaseOptions } from './config/database.config';
import { API_MODULES, routes } from './app.routes';
import { AppThrottlerGuard } from './common/guards/app-throttler.guard';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { MailModule } from './modules/mail/mail.module';
import { RedirectModule } from './modules/redirect/redirect.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [appConfig, jwtConfig, mailConfig] }),
    // Rate limit global por IP. Rotas sensíveis sobrescrevem com @Throttle.
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.THROTTLE_TTL ?? 60_000),
        limit: Number(process.env.THROTTLE_LIMIT ?? 120),
      },
    ]),
    TypeOrmModule.forRootAsync({ useFactory: () => databaseOptions() }),
    MailModule,
    ...API_MODULES,
    RouterModule.register(routes),
    // Por último: `GET /:code` na raiz não pode sombrear nenhuma outra rota.
    RedirectModule,
  ],
  providers: [
    // Ordem importa: throttle → autenticação → papel.
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    // Aplica @Exclude (ex.: passwordHash) nas respostas.
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
  ],
})
export class AppModule {}
