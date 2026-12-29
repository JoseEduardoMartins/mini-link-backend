import { isIP } from 'net';

/** Padrão em produção: a Cloudflare (na frente do Render) manda o IP do visitante aqui. */
export const DEFAULT_CLIENT_IP_HEADER = 'cf-connecting-ip';

/**
 * Header de onde sai o IP do visitante, ou `null` para usar só o `req.ip` do
 * Express. `CLIENT_IP_HEADER=none` desliga; em desenvolvimento fica desligado
 * por padrão (sem Cloudflare na frente, o header poderia ser forjado).
 */
export function clientIpHeader(env: NodeJS.ProcessEnv = process.env): string | null {
  const value = env.CLIENT_IP_HEADER?.trim().toLowerCase();
  if (value === 'none' || value === '') return null;
  if (value) return value;
  return (env.NODE_ENV ?? 'production') === 'production' ? DEFAULT_CLIENT_IP_HEADER : null;
}

/** IP válido do header (o primeiro, se vier repetido); `null` se ausente ou inválido. */
export function ipFromHeader(
  headers: Record<string, string | string[] | undefined>,
  header: string,
): string | null {
  const raw = headers[header];
  const value = (Array.isArray(raw) ? raw[0] : raw)?.split(',')[0].trim();
  return value && isIP(value) ? value : null;
}
