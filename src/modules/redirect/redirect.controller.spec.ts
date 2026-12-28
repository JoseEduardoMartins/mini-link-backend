import { UrlStatus } from '@/modules/url/url.entity';
import { RedirectController } from './redirect.controller';

describe('RedirectController', () => {
  const urls = { resolve: jest.fn() };
  const clicks = { record: jest.fn() };
  const config = { get: jest.fn().mockReturnValue('https://app.mini-link.app') };
  const controller = new RedirectController(urls as any, clicks as any, config as any);
  const res = () => ({ set: jest.fn(), redirect: jest.fn() }) as any;
  const req = (method = 'GET') =>
    ({ method, ip: '200.1.2.3', get: (h: string) => ({ 'user-agent': 'UA' })[h] }) as any;

  beforeEach(() => jest.clearAllMocks());

  it('link ativo: 302 para o destino e registra o clique', async () => {
    urls.resolve.mockResolvedValue({
      id: 'l1',
      originalUrl: 'https://destino.com',
      status: UrlStatus.ACTIVE,
      expiresAt: null,
      ownerActive: true,
    });
    const r = res();
    await controller.redirect('abc1234', req(), r);
    expect(r.redirect).toHaveBeenCalledWith(302, 'https://destino.com');
    expect(clicks.record).toHaveBeenCalledWith(
      'l1',
      expect.objectContaining({ ip: '200.1.2.3', userAgent: 'UA' }),
    );
  });

  it('HEAD redireciona sem contar clique', async () => {
    urls.resolve.mockResolvedValue({
      id: 'l1',
      originalUrl: 'https://destino.com',
      status: UrlStatus.ACTIVE,
      expiresAt: null,
      ownerActive: true,
    });
    await controller.redirect('abc1234', req('HEAD'), res());
    expect(clicks.record).not.toHaveBeenCalled();
  });

  it.each([
    ['inexistente', null, 'not-found'],
    [
      'bloqueado',
      { id: 'l1', originalUrl: 'x', status: UrlStatus.BLOCKED, expiresAt: null, ownerActive: true },
      'blocked',
    ],
    [
      'de conta desativada',
      { id: 'l1', originalUrl: 'x', status: UrlStatus.ACTIVE, expiresAt: null, ownerActive: false },
      'blocked',
    ],
    [
      'expirado',
      {
        id: 'l1',
        originalUrl: 'x',
        status: UrlStatus.ACTIVE,
        expiresAt: new Date(Date.now() - 1000),
        ownerActive: true,
      },
      'expired',
    ],
  ])('link %s vai para a página do front, sem clique', async (_label, resolved, reason) => {
    urls.resolve.mockResolvedValue(resolved);
    const r = res();
    await controller.redirect('abc1234', req(), r);
    expect(r.redirect).toHaveBeenCalledWith(
      302,
      `https://app.mini-link.app/link/${reason}?code=abc1234`,
    );
    expect(clicks.record).not.toHaveBeenCalled();
  });

  it('código com formato inválido nem consulta o banco', async () => {
    const r = res();
    await controller.redirect('favicon.ico', req(), r);
    expect(urls.resolve).not.toHaveBeenCalled();
    expect(r.redirect).toHaveBeenCalledWith(302, 'https://app.mini-link.app/link/not-found');
  });
});
