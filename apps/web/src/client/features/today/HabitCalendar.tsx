import { buildHabitCalendar, formatCount } from '@flashcards/core';
import type { HabitDayStatus, HabitWeek } from '@flashcards/core';

import { cn } from '@/lib/cn';

const STATUS_LABELS: Record<HabitDayStatus, string> = {
  done: 'cumprido',
  missed: 'não cumprido',
  pending: 'ainda não',
  future: 'ainda não chegou',
};

export function HabitCalendar({ week }: { week: HabitWeek }) {
  const doneCount = formatCount(week.days.length, 'dia cumprido', 'dias cumpridos');

  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="font-bold">
        {doneCount} nesta semana
      </p>
      <ul role="list" className="grid grid-cols-7 gap-1.5">
        {buildHabitCalendar(week).map(({ date, weekday, dayOfMonth, isToday, status }) => (
          <li
            key={date}
            aria-current={isToday ? 'date' : undefined}
            className="text-fg-muted flex flex-col items-center gap-1 text-sm"
          >
            {weekday}
            <span
              className={cn(
                'border-border flex h-13 w-full flex-col items-center justify-center rounded-lg border-[1.5px] leading-tight font-bold tabular-nums',
                status === 'done' && 'border-highlight-recognize bg-highlight-recognize text-fg',
                isToday && 'border-primary text-fg',
              )}
            >
              {dayOfMonth}
              {status === 'done' && <span aria-hidden="true">✓</span>}
              <span className="sr-only">, {STATUS_LABELS[status]}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
