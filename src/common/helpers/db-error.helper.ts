import { QueryFailedError } from 'typeorm';

/** Violação de UNIQUE no MySQL/TiDB (ER_DUP_ENTRY, errno 1062). */
export function isUniqueViolation(error: unknown, constraint?: string): boolean {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = (
    error as QueryFailedError & {
      driverError?: { code?: string; errno?: number; sqlMessage?: string };
    }
  ).driverError;
  if (driverError?.code !== 'ER_DUP_ENTRY' && driverError?.errno !== 1062) return false;
  // A mensagem termina em "for key 'tabela.nome_da_constraint'" (ou só o nome).
  return !constraint || new RegExp(`['.]${constraint}'`).test(driverError.sqlMessage ?? '');
}
