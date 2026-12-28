import { AppThrottlerGuard } from './app-throttler.guard';

describe('AppThrottlerGuard.getTracker', () => {
  // Só o getTracker interessa: sem construtor (dispensa storage/reflector).
  const guard = Object.create(AppThrottlerGuard.prototype) as AppThrottlerGuard;
  const track = (originalUrl: string, headers: Record<string, string> = {}) =>
    (guard as any).getTracker({ originalUrl, headers, ip: '200.1.2.3' }) as Promise<string>;

  it('sem chave: conta por IP', async () => {
    expect(await track('/api/auth/login')).toBe('200.1.2.3');
  });

  it('API pública com chave: conta pela chave', async () => {
    const tracker = await track('/api/v1/links?page=2', { 'x-api-key': 'mlk_abc_123' });
    expect(tracker).toMatch(/^key:[0-9a-f]{24}$/);
    expect(await track('/api/v1/links', { 'x-api-key': 'mlk_abc_123' })).toBe(tracker);
  });

  it.each(['/api/auth/login', '/api/auth/reset-password', '/api/reports', '/abc1234'])(
    'fora da API pública o header é ignorado (%s)',
    async (path) => {
      expect(await track(path, { 'x-api-key': `mlk_${Math.random()}` })).toBe('200.1.2.3');
    },
  );
});
