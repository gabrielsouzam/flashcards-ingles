import { and, asc, between, eq } from 'drizzle-orm';

import type { HabitDay } from '@flashcards/core';

import { createDb } from '../client';
import { habitDays } from '../schema';

export interface HabitRepository {
  /** Dias cumpridos de uma data até outra, incluindo as duas, em ordem. */
  listDays(userId: number, from: string, to: string): Promise<HabitDay[]>;
  /** Marca o dia ou troca o que estava nele. */
  saveDay(userId: number, day: HabitDay): Promise<void>;
  removeDay(userId: number, date: string): Promise<void>;
}

export function createHabitRepository(database: D1Database): HabitRepository {
  const db = createDb(database);

  return {
    listDays(userId, from, to) {
      return db
        .select({ date: habitDays.date, kind: habitDays.kind, source: habitDays.source })
        .from(habitDays)
        .where(and(eq(habitDays.userId, userId), between(habitDays.date, from, to)))
        .orderBy(asc(habitDays.date));
    },

    async saveDay(userId, { date, kind, source }) {
      await db
        .insert(habitDays)
        .values({ userId, date, kind, source })
        .onConflictDoUpdate({
          target: [habitDays.userId, habitDays.date],
          set: { kind, source },
        });
    },

    async removeDay(userId, date) {
      await db.delete(habitDays).where(and(eq(habitDays.userId, userId), eq(habitDays.date, date)));
    },
  };
}
