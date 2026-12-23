import { Hono } from 'hono';

import type { ApiErrorBody, Session } from '@flashcards/core';

import type { UserRepository } from '../db/repositories/users';
import type { AppEnv } from '../env';

export function createSessionRoutes(createUsers: (database: D1Database) => UserRepository) {
  return new Hono<AppEnv>().get('/', async (c) => {
    const user = await createUsers(c.env.DB).findById(c.get('userId'));
    if (!user) {
      return c.json({ message: 'Usuário não encontrado.' } satisfies ApiErrorBody, 404);
    }
    return c.json({ name: user.name } satisfies Session);
  });
}
