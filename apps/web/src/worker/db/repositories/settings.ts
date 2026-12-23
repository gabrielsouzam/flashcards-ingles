import { eq } from 'drizzle-orm';

import { DEFAULT_NEW_CARDS_PER_DAY } from '@flashcards/core';
import type { Settings } from '@flashcards/core';

import { createDb } from '../client';
import { settings } from '../schema';

export interface SettingsRepository {
  /** A linha nasce na primeira mudança; antes dela, valem os padrões. */
  get(userId: number): Promise<Settings>;
  save(userId: number, values: Settings): Promise<void>;
}

export function createSettingsRepository(database: D1Database): SettingsRepository {
  const db = createDb(database);

  return {
    async get(userId) {
      const row = await db
        .select({ newCardsPerDay: settings.newCardsPerDay })
        .from(settings)
        .where(eq(settings.userId, userId))
        .get();
      return row ?? { newCardsPerDay: DEFAULT_NEW_CARDS_PER_DAY };
    },

    async save(userId, values) {
      await db
        .insert(settings)
        .values({ userId, ...values })
        .onConflictDoUpdate({ target: settings.userId, set: values });
    },
  };
}
