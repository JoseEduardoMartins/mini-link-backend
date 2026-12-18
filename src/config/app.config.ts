import { registerAs } from '@nestjs/config';

const trimSlash = (url: string) => url.replace(/\/+$/, '');

export default registerAs('app', () => {
  const port = parseInt(process.env.PORT || process.env.APP_PORT, 10) || 3003;
  return {
    port,
    nodeEnv: process.env.NODE_ENV ?? 'production',
    /** Domínio público dos links curtos (onde `GET /:code` responde). */
    shortBaseUrl: trimSlash(process.env.SHORT_BASE_URL || `http://localhost:${port}`),
    /** Frontend: links dos e-mails e destino dos redirects que falham. */
    frontendUrl: trimSlash(process.env.FRONTEND_URL || 'http://localhost:5173'),
    /** Domínios que não podem ser encurtados (separados por vírgula). */
    blockedDomains: (process.env.BLOCKED_DOMAINS || '')
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean),
    /** Sal do hash de IP dos cliques (cai no JWT_SECRET se não definido). */
    clickHashSalt: process.env.CLICK_HASH_SALT || process.env.JWT_SECRET || 'mini-link',
    /** Geolocalização por IP com a base local do geoip-lite (~150 MB de RAM). */
    geoipEnabled: process.env.GEOIP_ENABLED !== 'false',
  };
});
