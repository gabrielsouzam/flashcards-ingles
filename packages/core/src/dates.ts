/*
 * Datas do domínio são textos YYYY-MM-DD, sem fuso, para evitar erro na virada do dia.
 * Só `toLocalDate` lida com fuso, ao converter um instante em data.
 */

export const DEFAULT_TIME_ZONE = 'America/Fortaleza';

export const MINUTE_IN_MS = 60 * 1000;
export const HOUR_IN_MS = 60 * MINUTE_IN_MS;
export const DAY_IN_MS = 24 * HOUR_IN_MS;

export function isValidDate(date: string): boolean {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
  // Date.parse aceita 30 de fevereiro e avança para março; a volta para texto revela isso.
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === date;
}

function toUtcMidnight(date: string): number {
  if (!isValidDate(date)) throw new Error(`Data inválida: ${date}`);
  return Date.parse(`${date}T00:00:00Z`);
}

/** Data de um instante no fuso do usuário. */
export function toLocalDate(instant: Date, timeZone = DEFAULT_TIME_ZONE): string {
  // O formato curto do sueco já é YYYY-MM-DD.
  return new Intl.DateTimeFormat('sv-SE', { timeZone }).format(instant);
}

/** 0 = domingo ... 6 = sábado. */
export function getWeekday(date: string): number {
  return new Date(toUtcMidnight(date)).getUTCDay();
}

export function addDays(date: string, days: number): string {
  return new Date(toUtcMidnight(date) + days * DAY_IN_MS).toISOString().slice(0, 10);
}

/** Dias de calendário de uma data até outra. */
export function daysBetween(from: string, to: string): number {
  return (toUtcMidnight(to) - toUtcMidnight(from)) / DAY_IN_MS;
}

/** Segunda-feira da semana da data: a semana vai de segunda a domingo. */
export function startOfWeek(date: string): string {
  return addDays(date, -((getWeekday(date) + 6) % 7));
}
