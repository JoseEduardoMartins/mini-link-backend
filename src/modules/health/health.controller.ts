import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '@/common/decorators/public.decorator';
import { HealthCheck, HealthCheckService, TypeOrmHealthIndicator } from '@nestjs/terminus';

/**
 * O padrão do Terminus é 1 s, pouco para um banco serverless que estava parado
 * (TiDB free) e em outra região. Fica abaixo dos 5 s que o Render espera.
 */
const DB_TIMEOUT_MS = 4000;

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
    return this.health.check([() => this.db.pingCheck('database', { timeout: DB_TIMEOUT_MS })]);
  }
}
