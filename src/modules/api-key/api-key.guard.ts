import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PlanService } from '@/modules/plan/plan.service';
import { ApiKeyService } from './api-key.service';

export const API_KEY_HEADER = 'x-api-key';

/**
 * Autentica a API pública pelo header `x-api-key`. Coloca o dono da chave em
 * `req.user`, então os serviços aplicam o mesmo escopo e limites do painel.
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly apiKeys: ApiKeyService,
    private readonly plans: PlanService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const raw = req.headers[API_KEY_HEADER];
    const key = Array.isArray(raw) ? raw[0] : raw;
    if (!key) throw new UnauthorizedException(`Envie a chave de API no header ${API_KEY_HEADER}.`);

    const apiKey = await this.apiKeys.authenticate(String(key));
    if (!apiKey?.user) throw new UnauthorizedException('Chave de API inválida ou revogada.');
    if (!apiKey.user.isActive) throw new ForbiddenException('Conta desativada.');
    // Rebaixou de plano: as chaves existentes param de funcionar.
    await this.plans.assertFeature(apiKey.user, 'apiAccess');

    req.user = apiKey.user;
    return true;
  }
}
