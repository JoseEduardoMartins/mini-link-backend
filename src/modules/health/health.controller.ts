import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '@/common/decorators/public.decorator';
import { HealthCheck, HealthCheckService, TypeOrmHealthIndicator } from '@nestjs/terminus';

/**
 * Health check para probes de liveness/readiness do deploy. Público (sem auth)
 * e fora do rate limit (as probes batem com frequência).
 */
@ApiTags('health')
@Public()
@Controller('health')
@SkipThrottle()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Status da aplicação e do banco de dados' })
  check() {
    return this.health.check([() => this.db.pingCheck('database')]);
  }
}
