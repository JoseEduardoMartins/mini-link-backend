import { createHash, randomBytes } from 'crypto';

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Token aleatório seguro para URLs (redefinição de senha, chaves de API). */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}
