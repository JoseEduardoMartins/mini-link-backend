import { Injectable } from '@nestjs/common';
import { UrlStatus } from './url.entity';

export interface CachedUrl {
  id: string;
  originalUrl: string;
  status: UrlStatus;
  expiresAt: Date | null;
  /** Dono ativo. Conta desativada pela moderação tira todos os links do ar. */
  ownerActive: boolean;
}

const TTL_MS = 60_000;
const MAX_ENTRIES = 10_000;

/**
 * Cache em memória da resolução código → destino, para o redirect não ir ao
 * banco a cada clique. Invalidado em toda alteração do link. Ponto de troca
 * para Redis quando houver mais de uma instância (Fase 4).
 */
@Injectable()
export class UrlCacheService {
  private readonly entries = new Map<string, { value: CachedUrl | null; at: number }>();

  get(code: string): CachedUrl | null | undefined {
    const hit = this.entries.get(code);
    if (!hit) return undefined;
    if (Date.now() - hit.at > TTL_MS) {
      this.entries.delete(code);
      return undefined;
    }
    return hit.value;
  }

  /** `null` também é guardado (código inexistente), para aguentar varreduras. */
  set(code: string, value: CachedUrl | null): void {
    if (this.entries.size >= MAX_ENTRIES) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    this.entries.set(code, { value, at: Date.now() });
  }

  invalidate(code: string): void {
    this.entries.delete(code);
  }

  clear(): void {
    this.entries.clear();
  }
}
