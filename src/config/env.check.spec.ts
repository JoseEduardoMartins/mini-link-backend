import { checkEnv } from './env.check';

const prod = {
  NODE_ENV: 'production',
  JWT_SECRET: 'x'.repeat(40),
  SHORT_BASE_URL: 'https://mini-link.onrender.com',
  FRONTEND_URL: 'https://mini-link.vercel.app',
  DATABASE_URL: 'postgres://u:p@h/db',
  CLICK_HASH_SALT: 'sal',
  MAIL_TRANSPORT: 'smtp',
};

describe('checkEnv', () => {
  it('produção completa passa sem erros nem avisos', () => {
    expect(checkEnv(prod)).toEqual({ errors: [], warnings: [] });
  });

  it('exige JWT_SECRET sempre', () => {
    expect(checkEnv({ NODE_ENV: 'development' }).errors).toHaveLength(1);
  });

  it('dev aceita os valores do .env.example', () => {
    expect(
      checkEnv({ NODE_ENV: 'development', JWT_SECRET: 'troque-este-segredo-em-producao' }),
    ).toEqual({ errors: [], warnings: [] });
  });

  it('produção recusa segredo de exemplo e URLs locais', () => {
    const { errors } = checkEnv({
      ...prod,
      JWT_SECRET: 'troque-este-segredo-em-producao',
      SHORT_BASE_URL: 'http://localhost:3003',
      FRONTEND_URL: '',
    });
    expect(errors).toHaveLength(3);
  });

  it('produção avisa sobre e-mail no console e sal vazio', () => {
    const { errors, warnings } = checkEnv({
      ...prod,
      MAIL_TRANSPORT: undefined,
      CLICK_HASH_SALT: '',
    });
    expect(errors).toEqual([]);
    expect(warnings).toHaveLength(2);
  });
});
