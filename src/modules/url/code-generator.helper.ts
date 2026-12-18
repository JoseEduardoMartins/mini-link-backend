import { randomInt } from 'crypto';

export const CODE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const GENERATED_CODE_LENGTH = 7;

/** Código aleatório base62 (62^7 ≈ 3,5 trilhões de combinações), com CSPRNG. */
export function generateCode(length = GENERATED_CODE_LENGTH): string {
  let code = '';
  for (let i = 0; i < length; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

/** Formato aceito para códigos personalizados. */
export const CUSTOM_CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

/**
 * Códigos que nunca podem ser usados: colidem com rotas da plataforma ou
 * poderiam enganar quem recebe o link. Comparação sem diferenciar maiúsculas.
 */
export const RESERVED_CODES = new Set([
  'api',
  'admin',
  'administrator',
  'app',
  'assets',
  'auth',
  'dashboard',
  'docs',
  'favicon.ico',
  'health',
  'help',
  'link',
  'login',
  'logout',
  'privacy',
  'register',
  'reset-password',
  'forgot-password',
  'robots.txt',
  'settings',
  'signup',
  'static',
  'status',
  'support',
  'suporte',
  'terms',
  'mini-link',
  'www',
]);

export function isReservedCode(code: string): boolean {
  return RESERVED_CODES.has(code.toLowerCase());
}
