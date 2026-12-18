import { isIP } from 'net';

export const MAX_URL_LENGTH = 2048;

export interface UrlValidationOptions {
  /** Hosts da própria plataforma (encurtar um link curto criaria um loop). */
  ownHosts: string[];
  /** Domínios bloqueados (o domínio e todos os subdomínios). */
  blockedDomains: string[];
}

/** Resultado: a URL normalizada ou a mensagem de erro em pt-BR. */
export type UrlValidationResult = { ok: true; url: string } | { ok: false; error: string };

function isPrivateIPv4(ip: string): boolean {
  const [a, b] = ip.split('.').map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

function isPrivateIPv6(ip: string): boolean {
  const v = ip.toLowerCase();
  if (v === '::' || v === '::1') return true;
  // IPv4 mapeado (::ffff:10.0.0.1 ou ::ffff:a00:1) — o WHATWG URL normaliza para hex.
  const mapped = /^::ffff:(.+)$/.exec(v);
  if (mapped) {
    const rest = mapped[1];
    if (isIP(rest) === 4) return isPrivateIPv4(rest);
    const hex = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(rest);
    if (hex) {
      const n = (parseInt(hex[1], 16) << 16) | parseInt(hex[2], 16);
      return isPrivateIPv4([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'));
    }
    return true;
  }
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v);
}

function matchesDomain(host: string, domain: string): boolean {
  const d = domain.toLowerCase().replace(/^\.+/, '');
  return host === d || host.endsWith(`.${d}`);
}

/**
 * Valida a URL de destino de um link curto: só http/https, tamanho máximo,
 * sem credenciais embutidas, sem hosts internos (localhost, IPs privados), sem
 * apontar para a própria plataforma e fora da lista de domínios bloqueados.
 */
export function validateDestinationUrl(
  raw: string,
  options: UrlValidationOptions,
): UrlValidationResult {
  const value = (raw ?? '').trim();
  if (!value) return { ok: false, error: 'Informe a URL.' };
  if (value.length > MAX_URL_LENGTH) {
    return { ok: false, error: `A URL pode ter no máximo ${MAX_URL_LENGTH} caracteres.` };
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, error: 'URL inválida. Use o endereço completo, com http:// ou https://.' };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, error: 'Só são aceitos links http:// ou https://.' };
  }
  if (url.username || url.password) {
    return { ok: false, error: 'A URL não pode conter usuário e senha.' };
  }

  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const bareHost = host.replace(/^\[|\]$/g, '');
  const ipVersion = isIP(bareHost);
  if (ipVersion === 4 ? isPrivateIPv4(bareHost) : ipVersion === 6 && isPrivateIPv6(bareHost)) {
    return { ok: false, error: 'Endereços de rede interna não são permitidos.' };
  }
  if (!ipVersion) {
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
      return { ok: false, error: 'Endereços de rede interna não são permitidos.' };
    }
    if (!host.includes('.')) {
      return { ok: false, error: 'URL inválida: o domínio precisa ter uma extensão (ex.: .com).' };
    }
  }
  if (options.ownHosts.some((own) => matchesDomain(host, own))) {
    return { ok: false, error: 'Não é possível encurtar um link do próprio mini-link.' };
  }
  if (options.blockedDomains.some((d) => matchesDomain(host, d))) {
    return { ok: false, error: 'Este domínio não é permitido na plataforma.' };
  }

  return { ok: true, url: url.toString() };
}
