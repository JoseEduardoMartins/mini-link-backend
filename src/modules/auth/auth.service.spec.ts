import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { sha256 } from '@/common/helpers/hash.helper';
import { User, UserRole } from '@/modules/user/user.entity';
import { AuthService } from './auth.service';
import { passwordVersion } from './password-version';

describe('AuthService', () => {
  let user: User;
  const users = {
    create: jest.fn(),
    findByEmail: jest.fn(),
    setPassword: jest.fn(),
  };
  const jwt = { sign: jest.fn().mockReturnValue('jwt') };
  const mail = { send: jest.fn() };
  const config = { get: jest.fn().mockReturnValue('http://front') };
  const resetRepo = {
    create: jest.fn((x) => x),
    save: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };
  const dataSource = {
    transaction: jest.fn((fn) => fn({ getRepository: () => resetRepo })),
  };
  const service = new AuthService(
    users as any,
    jwt as any,
    mail as any,
    config as any,
    dataSource as any,
    resetRepo as any,
  );

  beforeAll(async () => {
    user = {
      id: 'u1',
      name: 'Ana',
      email: 'ana@ex.com',
      passwordHash: await bcrypt.hash('senha1234', 4),
      role: UserRole.USER,
      isActive: true,
    } as User;
  });
  beforeEach(() => jest.clearAllMocks());

  it('login devolve token com a versão da senha', async () => {
    users.findByEmail.mockResolvedValue(user);
    const result = await service.login({ email: 'ana@ex.com', password: 'senha1234' });
    expect(result.accessToken).toBe('jwt');
    expect(jwt.sign).toHaveBeenCalledWith(
      expect.objectContaining({ sub: 'u1', pv: passwordVersion(user.passwordHash) }),
    );
  });

  it('login com senha errada ou e-mail inexistente dá a mesma mensagem', async () => {
    users.findByEmail.mockResolvedValue(user);
    await expect(service.login({ email: 'ana@ex.com', password: 'x' })).rejects.toThrow(
      'E-mail ou senha incorretos.',
    );
    users.findByEmail.mockResolvedValue(null);
    await expect(service.login({ email: 'no@ex.com', password: 'x' })).rejects.toThrow(
      'E-mail ou senha incorretos.',
    );
  });

  it('login de conta desativada é barrado', async () => {
    users.findByEmail.mockResolvedValue({ ...user, isActive: false });
    await expect(
      service.login({ email: 'ana@ex.com', password: 'senha1234' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('forgot-password de e-mail inexistente não envia nada nem falha', async () => {
    users.findByEmail.mockResolvedValue(null);
    await expect(service.forgotPassword({ email: 'no@ex.com' })).resolves.toBeUndefined();
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('forgot-password guarda só o hash do token e manda o link', async () => {
    users.findByEmail.mockResolvedValue(user);
    await service.forgotPassword({ email: 'ana@ex.com' });
    const saved = resetRepo.save.mock.calls[0][0];
    const text: string = mail.send.mock.calls[0][0].text;
    const token = /token=([\w-]+)/.exec(text)[1];
    expect(saved.tokenHash).toBe(sha256(token));
    expect(saved.tokenHash).not.toBe(token);
  });

  it('reset-password com token inválido dá 400', async () => {
    resetRepo.findOne.mockResolvedValue(null);
    await expect(
      service.resetPassword({ token: 'x', newPassword: 'nova12345' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('reset-password troca a senha e queima os tokens pendentes', async () => {
    resetRepo.findOne.mockResolvedValue({ userId: 'u1' });
    await service.resetPassword({ token: 'x', newPassword: 'nova12345' });
    expect(users.setPassword).toHaveBeenCalledWith('u1', 'nova12345', expect.anything());
    expect(resetRepo.update).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1' }),
      expect.objectContaining({ usedAt: expect.any(Date) }),
    );
  });
});
