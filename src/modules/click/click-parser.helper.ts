import { isbot } from 'isbot';
import { UAParser } from 'ua-parser-js';

export interface ParsedAgent {
  device: 'desktop' | 'mobile' | 'tablet' | 'other';
  browser: string | null;
  os: string | null;
  isBot: boolean;
}

export function parseUserAgent(userAgent: string | undefined): ParsedAgent {
  const ua = (userAgent ?? '').slice(0, 512);
  // Sem User-Agent quase sempre é script/robô.
  const bot = !ua || isbot(ua);
  const result = new UAParser(ua).getResult();
  const type = result.device.type;
  const device =
    type === 'mobile' || type === 'tablet'
      ? type
      : type === undefined
        ? result.os.name || result.browser.name
          ? 'desktop'
          : 'other'
        : 'other';
  return {
    device,
    browser: result.browser.name?.slice(0, 60) ?? null,
    os: result.os.name?.slice(0, 60) ?? null,
    isBot: bot,
  };
}

/** Só o host do Referer (sem caminho nem query, que podem ter dados pessoais). */
export function referrerHost(referer: string | undefined): string | null {
  if (!referer) return null;
  try {
    const host = new URL(referer).hostname.toLowerCase().replace(/^www\./, '');
    return host ? host.slice(0, 255) : null;
  } catch {
    return null;
  }
}

/** Código de país válido (ex.: header cf-ipcountry); ignora XX/T1 da Cloudflare. */
export function normalizeCountry(value: string | undefined | null): string | null {
  const code = (value ?? '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== 'XX' && code !== 'T1' ? code : null;
}
