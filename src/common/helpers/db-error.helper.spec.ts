import { QueryFailedError } from 'typeorm';
import { isUniqueViolation } from './db-error.helper';

function dbError(driverError: Record<string, unknown>) {
  return new QueryFailedError('INSERT ...', [], Object.assign(new Error('x'), driverError));
}

describe('isUniqueViolation', () => {
  const dup = dbError({
    code: 'ER_DUP_ENTRY',
    errno: 1062,
    sqlMessage: "Duplicate entry 'abc' for key 'urls.uq_urls_code'",
  });

  it('reconhece chave duplicada do MySQL', () => {
    expect(isUniqueViolation(dup)).toBe(true);
    expect(isUniqueViolation(dup, 'uq_urls_code')).toBe(true);
    expect(isUniqueViolation(dup, 'uq_users_email')).toBe(false);
  });

  it('aceita o formato do TiDB (só o nome da chave)', () => {
    const tidb = dbError({
      errno: 1062,
      sqlMessage: "Duplicate entry 'a' for key 'uq_users_email'",
    });
    expect(isUniqueViolation(tidb, 'uq_users_email')).toBe(true);
  });

  it('ignora outros erros', () => {
    expect(isUniqueViolation(dbError({ code: 'ER_NO_REFERENCED_ROW_2', errno: 1452 }))).toBe(false);
    expect(isUniqueViolation(new Error('x'))).toBe(false);
  });
});
