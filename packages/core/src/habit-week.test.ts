import { describe, expect, it } from 'vitest';

import { buildHabitCalendar } from './habit-week';

const done = (date: string) => ({ date, kind: 'video' as const, source: '' });

describe('buildHabitCalendar', () => {
  it('vai de segunda a domingo e separa cumprido, perdido, hoje e futuro', () => {
    const calendar = buildHabitCalendar({ today: '2026-12-23', days: [done('2026-12-21')] });

    expect(
      calendar.map(({ weekday, dayOfMonth, status }) => [weekday, dayOfMonth, status]),
    ).toEqual([
      ['Seg', 21, 'done'],
      ['Ter', 22, 'missed'],
      ['Qua', 23, 'pending'],
      ['Qui', 24, 'future'],
      ['Sex', 25, 'future'],
      ['Sáb', 26, 'future'],
      ['Dom', 27, 'future'],
    ]);
    expect(calendar.filter(({ isToday }) => isToday)).toHaveLength(1);
  });

  it('no domingo, ainda mostra a semana que começou na segunda, mesmo na virada do ano', () => {
    const calendar = buildHabitCalendar({ today: '2027-01-03', days: [done('2027-01-03')] });

    expect(calendar.map(({ dayOfMonth }) => dayOfMonth)).toEqual([28, 29, 30, 31, 1, 2, 3]);
    expect(calendar.at(-1)).toMatchObject({ isToday: true, status: 'done' });
  });
});
