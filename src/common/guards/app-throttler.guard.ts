import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { sha256 } from '@/common/helpers/hash.helper';

/**
 * Rate limit por chave de API quando a requisição traz `x-api-key` (uma
 * integração atrás de vários IPs continua com um limite só); senão, por IP.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    const key = req.headers?.['x-api-key'];
    if (typeof key === 'string' && key) return `key:${sha256(key).slice(0, 24)}`;
    return req.ip;
  }
}
