import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ApiKeyGuard } from './api-key.guard';

describe('ApiKeyGuard', () => {
  const apiKeys = { authenticate: jest.fn() };
  const plans = { assertFeature: jest.fn() };
  const guard = new ApiKeyGuard(apiKeys as any, plans as any);
  const ctx = (headers: Record<string, string>) => {
    const req: any = { headers };
    return { req, context: { switchToHttp: () => ({ getRequest: () => req }) } as any };
  };

  beforeEach(() => jest.clearAllMocks());

  it('sem header → 401', async () => {
    await expect(guard.canActivate(ctx({}).context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('chave inválida ou revogada → 401', async () => {
    apiKeys.authenticate.mockResolvedValue(null);
    await expect(guard.canActivate(ctx({ 'x-api-key': 'mlk_x' }).context)).rejects.toThrow(
      'inválida ou revogada',
    );
  });

  it('dono desativado → 403', async () => {
    apiKeys.authenticate.mockResolvedValue({ user: { id: 'u1', isActive: false } });
    await expect(guard.canActivate(ctx({ 'x-api-key': 'mlk_x' }).context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('plano sem API (rebaixado) → barra', async () => {
    apiKeys.authenticate.mockResolvedValue({ user: { id: 'u1', isActive: true } });
    plans.assertFeature.mockRejectedValueOnce(new ForbiddenException());
    await expect(guard.canActivate(ctx({ 'x-api-key': 'mlk_x' }).context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('chave válida → req.user é o dono', async () => {
    const user = { id: 'u1', isActive: true };
    apiKeys.authenticate.mockResolvedValue({ user });
    const { req, context } = ctx({ 'x-api-key': 'mlk_ok' });
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(req.user).toBe(user);
  });
});
