import {
  fillSeries,
  offsetLabel,
  resolvePeriod,
  startOfDayIn,
  todayIn,
  tzOffsetMinutes,
} from './period.helper';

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

  it('fim no futuro é puxado para hoje', () => {
    const p = resolvePeriod({ from: '2026-12-01', to: '9999-12-31' }, 30, now);
    expect(p).toMatchObject({ from: '2026-12-01', to: '2026-12-16', days: 16 });
  });

  it('período todo no futuro vira só hoje', () => {
    const p = resolvePeriod({ from: '2027-01-01', to: '2027-12-31' }, 30, now);
    expect(p).toMatchObject({ from: '2026-12-16', to: '2026-12-16', days: 1 });
  });

  it('nunca passa do teto de dias', () => {
    const p = resolvePeriod({ from: '1900-01-01', to: '9999-12-31' }, 9999, now);
    expect(p.days).toBe(366);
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

  it('início do dia local em UTC', () => {
    expect(startOfDayIn('2026-12-16', 'America/Sao_Paulo').toISOString()).toBe(
      '2026-12-16T03:00:00.000Z',
    );
    expect(startOfDayIn('2026-12-16', 'Asia/Kolkata').toISOString()).toBe(
      '2026-12-15T18:30:00.000Z',
    );
    expect(startOfDayIn('2026-12-16', 'UTC').toISOString()).toBe('2026-12-16T00:00:00.000Z');
  });

  it('acompanha o horário de verão', () => {
    // Nova York: -05:00 em março antes da troca (dia 8) e -04:00 depois.
    expect(startOfDayIn('2026-03-08', 'America/New_York').toISOString()).toBe(
      '2026-03-08T05:00:00.000Z',
    );
    expect(startOfDayIn('2026-03-09', 'America/New_York').toISOString()).toBe(
      '2026-03-09T04:00:00.000Z',
    );
  });

  it('deslocamento no formato do MySQL', () => {
    expect(offsetLabel(tzOffsetMinutes('America/Sao_Paulo', now))).toBe('-03:00');
    expect(offsetLabel(tzOffsetMinutes('Asia/Kathmandu', now))).toBe('+05:45');
    expect(offsetLabel(0)).toBe('+00:00');
  });
});
