import { fillSeries, resolvePeriod, todayIn } from './period.helper';

const now = new Date('2026-12-17T02:00:00Z'); // 23h do dia 16 em São Paulo

describe('period.helper', () => {
  it('hoje respeita o fuso', () => {
    expect(todayIn('America/Sao_Paulo', now)).toBe('2026-12-16');
    expect(todayIn('UTC', now)).toBe('2026-12-17');
  });

  it('padrão: últimos 30 dias até hoje', () => {
    expect(resolvePeriod({}, 366, now)).toEqual({
      from: '2026-11-17',
      to: '2026-12-16',
      tz: 'America/Sao_Paulo',
      days: 30,
    });
  });

  it('limite do plano puxa o início para a frente', () => {
    const p = resolvePeriod({ from: '2026-01-01', to: '2026-12-16' }, 7, now);
    expect(p.from).toBe('2026-12-10');
    expect(p.days).toBe(7);
  });

  it('início depois do fim dá erro', () => {
    expect(() => resolvePeriod({ from: '2026-12-10', to: '2026-12-01' }, 366, now)).toThrow();
  });

  it('série sem buracos', () => {
    const p = resolvePeriod({ from: '2026-12-01', to: '2026-12-03', tz: 'UTC' }, 366, now);
    expect(fillSeries(p, [{ day: '2026-12-02', clicks: 4 }])).toEqual([
      { date: '2026-12-01', clicks: 0 },
      { date: '2026-12-02', clicks: 4 },
      { date: '2026-12-03', clicks: 0 },
    ]);
  });
});
