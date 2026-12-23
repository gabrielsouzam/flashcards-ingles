import { MINUTE_IN_MS } from './dates';

const DAYS_IN_MONTH = 30.4;
const DAYS_IN_YEAR = 365;

function pluralize(count: number, singular: string, plural: string): string {
  return `${String(count).replace('.', ',')} ${count === 1 ? singular : plural}`;
}

/** Tempo entre dois instantes para os botões da revisão: "10 min", "3 dias", "1 mês". */
export function formatInterval(from: Date, to: Date): string {
  const minutes = Math.max(1, Math.round((to.getTime() - from.getTime()) / MINUTE_IN_MS));
  if (minutes < 60) return `${String(minutes)} min`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${String(hours)} h`;

  const days = Math.round(minutes / (24 * 60));
  if (days <= 30) return pluralize(days, 'dia', 'dias');

  const months = Math.round(days / DAYS_IN_MONTH);
  if (months < 12) return pluralize(months, 'mês', 'meses');

  return pluralize(Math.round((days / DAYS_IN_YEAR) * 10) / 10, 'ano', 'anos');
}
