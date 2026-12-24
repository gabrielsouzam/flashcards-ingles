import { Hono } from 'hono';

import { HabitDetailsSchema, startOfWeek, toLocalDate } from '@flashcards/core';
import type { ApiErrorBody, HabitWeek } from '@flashcards/core';

import type { HabitRepository } from '../db/repositories/habit';
import type { AppEnv } from '../env';

import { readBody } from './validation';

type HabitRouteDependencies = {
  createHabits: (database: D1Database) => HabitRepository;
  getNow: () => Date;
};

const NOT_TODAY: ApiErrorBody = { message: 'O dia virou. Marque de novo, agora para hoje.' };

async function getWeek(habits: HabitRepository, userId: number, today: string): Promise<HabitWeek> {
  return { today, days: await habits.listDays(userId, startOfWeek(today), today) };
}

/**
 * A data vem na URL para uma tela aberta desde ontem não marcar hoje por engano: só o dia atual pode
 * mudar.
 */
export function createHabitRoutes({ createHabits, getNow }: HabitRouteDependencies) {
  return new Hono<AppEnv>()
    .get('/', async (c) =>
      c.json(await getWeek(createHabits(c.env.DB), c.get('userId'), toLocalDate(getNow()))),
    )
    .put('/:date', async (c) => {
      const today = toLocalDate(getNow());
      if (c.req.param('date') !== today) return c.json(NOT_TODAY, 409);
      const { data, error } = await readBody(c, HabitDetailsSchema);
      if (error) return c.json(error, 400);

      const habits = createHabits(c.env.DB);
      await habits.saveDay(c.get('userId'), { date: today, ...data });
      return c.json(await getWeek(habits, c.get('userId'), today));
    })
    .delete('/:date', async (c) => {
      const today = toLocalDate(getNow());
      if (c.req.param('date') !== today) return c.json(NOT_TODAY, 409);

      const habits = createHabits(c.env.DB);
      await habits.removeDay(c.get('userId'), today);
      return c.json(await getWeek(habits, c.get('userId'), today));
    });
}
