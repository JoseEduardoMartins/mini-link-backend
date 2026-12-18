import { QueryFailedError } from 'typeorm';

/** Violação de UNIQUE no Postgres (código 23505). */
export function isUniqueViolation(error: unknown, constraint?: string): boolean {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = (
    error as QueryFailedError & { driverError?: { code?: string; constraint?: string } }
  ).driverError;
  if (driverError?.code !== '23505') return false;
  return !constraint || driverError.constraint === constraint;
}
