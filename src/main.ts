import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { checkEnv } from './config/env.check';
import { validationExceptionFactory } from './common/validation/validation-messages';

async function bootstrap() {
  const { errors, warnings } = checkEnv();
  warnings.forEach((w) => console.warn(`⚠️  ${w}`));
  if (errors.length) throw new Error(`Configuração inválida:\n- ${errors.join('\n- ')}`);

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Atrás do proxy do Render/Cloudflare, req.ip vira o IP real do cliente
  // (rate limit e analytics dependem disso).
  app.set('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));

  const origins = [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    ...(process.env.CORS_ORIGINS?.split(',')
      .map((s) => s.trim())
      .filter(Boolean) ?? []),
  ];
  app.enableCors({
    origin: (origin, callback) => callback(null, !origin || origins.includes(origin)),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key', 'Accept'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );

  // O prefixo /api vem do RouterModule (ver app.routes.ts), não de setGlobalPrefix.

  const swaggerEnabled =
    process.env.SWAGGER_ENABLED === 'true' ||
    (process.env.NODE_ENV ?? 'production') !== 'production';
  if (swaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle('mini-link API')
      .setDescription('Seus links menores, suas possibilidades maiores.')
      .setVersion('1.0')
      .addBearerAuth()
      .addApiKey({ type: 'apiKey', in: 'header', name: 'x-api-key' }, 'api-key')
      .build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
  }

  const port = process.env.PORT || process.env.APP_PORT || 3003;
  await app.listen(port, '0.0.0.0');
  console.log(`\n🚀 mini-link API: http://localhost:${port}/api`);
  if (swaggerEnabled) console.log(`📚 Swagger: http://localhost:${port}/api/docs\n`);
}

bootstrap();
