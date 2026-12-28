import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { sha256 } from '@/common/helpers/hash.helper';

/** Rotas da API pública (autenticadas por `x-api-key`). */
export const PUBLIC_API_PREFIX = '/api/v1/';

/**
 * Rate limit por chave de API na API pública (uma integração atrás de vários
 * IPs continua com um limite só); em todo o resto, por IP.
 *
 * A chave só vale em `/api/v1/`: nas outras rotas o header é ignorado, senão
 * um `x-api-key` aleatório por requisição criaria um contador novo a cada vez
 * e anularia o limite do login, da redefinição de senha, das denúncias etc.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    const path: string = req.originalUrl ?? req.url ?? '';
    const key = req.headers?.['x-api-key'];
    if (path.startsWith(PUBLIC_API_PREFIX) && typeof key === 'string' && key) {
      return `key:${sha256(key).slice(0, 24)}`;
    }
    return req.ip;
  }
}
