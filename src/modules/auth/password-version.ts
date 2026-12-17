import { createHash } from 'crypto';

/**
 * Marca da senha atual que vai no token. Como o hash bcrypt muda a cada troca
 * (salt novo), trocar ou redefinir a senha invalida todos os tokens emitidos
 * antes — sem coluna nova no banco. É um hash do hash: não revela a senha.
 */
export function passwordVersion(passwordHash: string): string {
  return createHash('sha256').update(passwordHash).digest('base64url').slice(0, 16);
}
