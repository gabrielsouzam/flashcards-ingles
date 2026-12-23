import { addDays, toLocalDate } from './dates';

/** Textos da interface com regra: quantidade, aula e datas. */

/** "1 palavra", "2 palavras". */
export function formatCount(count: number, singular: string, plural: string): string {
  return `${String(count)} ${count === 1 ? singular : plural}`;
}

type Lesson = { lessonDate: string | null; lessonTopic: string };

/** "Aula de 18/12, Innovation". */
export function formatLesson({ lessonDate, lessonTopic }: Lesson): string {
  const label = lessonDate ? `Aula de ${formatShortDate(lessonDate)}` : 'Aula sem data';
  return lessonTopic ? `${label}, ${lessonTopic}` : label;
}

function formatShortDate(date: string): string {
  const [, month = '', day = ''] = date.split('-');
  return `${day}/${month}`;
}

/** "amanhã" ou "em 27/12". */
export function formatUpcomingDate(date: string, today: string): string {
  return date === addDays(today, 1) ? 'amanhã' : `em ${formatShortDate(date)}`;
}

/** Vencimento de um cartão na lista: "Novo", "hoje", "amanhã", "27/12" ou "27/12/2027". */
export function formatDueDate(dueAt: string | null, today: string): string {
  if (dueAt === null) return 'Novo';
  const date = toLocalDate(new Date(dueAt));
  if (date <= today) return 'hoje';
  if (date === addDays(today, 1)) return 'amanhã';
  const year = date.slice(0, 4);
  return year === today.slice(0, 4) ? formatShortDate(date) : `${formatShortDate(date)}/${year}`;
}

/** "Quarta-feira, 23 de dezembro". */
export function formatLongDate(date: string): string {
  const text = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
