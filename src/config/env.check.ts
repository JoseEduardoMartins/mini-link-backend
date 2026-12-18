/** Valor do .env.example: nunca pode ir para produção. */
const EXAMPLE_SECRET = 'troque-este-segredo-em-producao';

/**
 * Confere as variáveis antes de subir. Em produção, segredo fraco ou URL
 * apontando para localhost viram erro (links curtos e e-mails sairiam quebrados);
 * o que só degrada a experiência vira aviso.
 */
export function checkEnv(env: NodeJS.ProcessEnv = process.env): {
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  const secret = env.JWT_SECRET ?? '';
  if (!secret) errors.push('JWT_SECRET não definido. Copie .env.example para .env.');

  if ((env.NODE_ENV ?? 'production') === 'production') {
    if (secret && (secret === EXAMPLE_SECRET || secret.length < 32)) {
      errors.push('JWT_SECRET fraco: use um valor aleatório com 32 caracteres ou mais.');
    }
    for (const key of ['SHORT_BASE_URL', 'FRONTEND_URL'] as const) {
      const value = env[key] ?? '';
      if (!value || /localhost|127\.0\.0\.1/.test(value)) {
        errors.push(`${key} precisa ser a URL pública em produção (está "${value || 'vazio'}").`);
      } else if (!value.startsWith('https://')) {
        warnings.push(`${key} sem https: ${value}`);
      }
    }
    if (!env.DATABASE_URL && !env.DATABASE_HOST) {
      errors.push('Defina DATABASE_URL (ou DATABASE_HOST e afins) em produção.');
    }
    if (!env.CLICK_HASH_SALT) {
      warnings.push('CLICK_HASH_SALT vazio: o hash dos visitantes usa o JWT_SECRET como sal.');
    }
    if ((env.MAIL_TRANSPORT ?? 'console') === 'console') {
      warnings.push('MAIL_TRANSPORT=console: e-mails de recuperação de senha só aparecem no log.');
    }
  }
  return { errors, warnings };
}
