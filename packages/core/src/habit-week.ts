import { addDays, startOfWeek } from './dates';
import type { HabitWeek } from './schemas/habit';

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** `pending` é só hoje, enquanto não foi cumprido: ainda dá tempo. */
export type HabitDayStatus = 'done' | 'missed' | 'pending' | 'future';

export type HabitCalendarDay = {
  date: string;
  weekday: string;
  dayOfMonth: number;
  isToday: boolean;
  status: HabitDayStatus;
};

/** Os sete dias da semana, de segunda a domingo. */
export function buildHabitCalendar({ today, days }: HabitWeek): HabitCalendarDay[] {
  const monday = startOfWeek(today);
  const doneDates = new Set(days.map(({ date }) => date));

  function getStatus(date: string): HabitDayStatus {
    if (doneDates.has(date)) return 'done';
    if (date === today) return 'pending';
    return date < today ? 'missed' : 'future';
  }

  return WEEKDAYS.map((weekday, index) => {
    const date = addDays(monday, index);
    return {
      date,
      weekday,
      dayOfMonth: Number(date.slice(8)),
      isToday: date === today,
      status: getStatus(date),
    };
  });
}
