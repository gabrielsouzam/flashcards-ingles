import { Hono } from 'hono';

import { SettingsSchema } from '@flashcards/core';

import type { SettingsRepository } from '../db/repositories/settings';
import type { AppEnv } from '../env';

import { readBody } from './validation';

export function createSettingsRoutes(createSettings: (database: D1Database) => SettingsRepository) {
  return new Hono<AppEnv>()
    .get('/', async (c) => c.json(await createSettings(c.env.DB).get(c.get('userId'))))
    .put('/', async (c) => {
      const { data, error } = await readBody(c, SettingsSchema);
      if (error) return c.json(error, 400);

      await createSettings(c.env.DB).save(c.get('userId'), data);
      return c.json(data);
    });
}
