import { BadRequestException } from '@nestjs/common';

export const DEFAULT_TZ = 'America/Sao_Paulo';
export const DEFAULT_PERIOD_DAYS = 30;
export const MAX_PERIOD_DAYS = 366;

export interface Period {
  /** Dias locais (AAAA-MM-DD), ambos inclusivos. */
  from: string;
  to: string;
  tz: string;
  days: number;
}

/** Dia de hoje (AAAA-MM-DD) no fuso informado. */
export function todayIn(tz: string, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/**
 * Período do analytics. Padrão: os últimos 30 dias até hoje. `maxDays` limita
 * quanto do histórico o plano enxerga (o início é puxado para a frente). O fim
 * nunca passa de hoje: sem isso, `to=9000-12-31` montava uma série de milhões
 * de dias e travava a API.
 */
export function resolvePeriod(
  query: { from?: string; to?: string; tz?: string },
  maxDays = MAX_PERIOD_DAYS,
  now = new Date(),
): Period {
  const tz = query.tz || DEFAULT_TZ;
  const today = todayIn(tz, now);
  let to = query.to ?? today;
  let from = query.from ?? addDays(to, -(DEFAULT_PERIOD_DAYS - 1));
  if (
    Number.isNaN(Date.parse(`${from}T00:00:00Z`)) ||
    Number.isNaN(Date.parse(`${to}T00:00:00Z`))
  ) {
    throw new BadRequestException('Período inválido.');
  }
  if (from > to) throw new BadRequestException('A data inicial precisa ser antes da final.');
  if (to > today) to = today;
  const earliest = addDays(today, -(Math.min(maxDays, MAX_PERIOD_DAYS) - 1));
  if (from < earliest) from = earliest;
  if (from > to) from = to;
  return { from, to, tz, days: diffDays(from, to) + 1 };
}

/** Preenche com zero os dias sem cliques. */
export function fillSeries(
  period: Period,
  rows: { day: string; clicks: number }[],
): { date: string; clicks: number }[] {
  const byDay = new Map(rows.map((r) => [r.day, r.clicks]));
  return Array.from({ length: period.days }, (_, i) => {
    const date = addDays(period.from, i);
    return { date, clicks: byDay.get(date) ?? 0 };
  });
}

/** Diferença (minutos) entre o relógio do fuso e o UTC no instante dado. */
export function tzOffsetMinutes(tz: string, at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(at);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60_000);
}

/** Instante UTC em que o dia local (AAAA-MM-DD) começa no fuso. */
export function startOfDayIn(day: string, tz: string): Date {
  const midnightUtc = Date.parse(`${day}T00:00:00Z`);
  let t = midnightUtc - tzOffsetMinutes(tz, new Date(midnightUtc)) * 60_000;
  // Segunda passada acerta dias em que o horário de verão começa ou termina.
  t = midnightUtc - tzOffsetMinutes(tz, new Date(t)) * 60_000;
  return new Date(t);
}

/** Deslocamento no formato do MySQL ("-03:00"). */
export function offsetLabel(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+';
  const abs = Math.abs(minutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
}
