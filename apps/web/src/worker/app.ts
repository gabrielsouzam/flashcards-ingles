import { Hono } from 'hono';

import type { ApiErrorBody } from '@flashcards/core';

import { authenticate } from './auth/middleware';
import type { AuthDependencies } from './auth/middleware';
import { createBackupRepository } from './db/repositories/backup';
import type { BackupRepository } from './db/repositories/backup';
import { createHabitRepository } from './db/repositories/habit';
import type { HabitRepository } from './db/repositories/habit';
import { createReviewRepository } from './db/repositories/reviews';
import { createSettingsRepository } from './db/repositories/settings';
import { createUserRepository } from './db/repositories/users';
import type { UserRepository } from './db/repositories/users';
import { createWordRepository } from './db/repositories/words';
import type { WordRepository } from './db/repositories/words';
import type { AppEnv } from './env';
import { createBackupRoutes } from './routes/backup';
import { createHabitRoutes } from './routes/habit';
import { createReviewRoutes } from './routes/review';
import type { ReviewRouteDependencies } from './routes/review';
import { createSessionRoutes } from './routes/session';
import { createSettingsRoutes } from './routes/settings';
import { createWordRoutes } from './routes/words';

export type AppDependencies = {
  auth?: Partial<AuthDependencies>;
  createUsers?: (database: D1Database) => UserRepository;
  createWords?: (database: D1Database) => WordRepository;
  createBackups?: (database: D1Database) => BackupRepository;
  createHabits?: (database: D1Database) => HabitRepository;
} & Partial<ReviewRouteDependencies>;

export function createApp({
  auth,
  createUsers = createUserRepository,
  createWords = createWordRepository,
  createBackups = createBackupRepository,
  createHabits = createHabitRepository,
  createReviews = createReviewRepository,
  createSettings = createSettingsRepository,
  getNow = () => new Date(),
}: AppDependencies = {}) {
  const app = new Hono<AppEnv>().basePath('/api');

  app.onError((error, c) => {
    console.error(error);
    return c.json({ message: 'Erro inesperado no servidor.' } satisfies ApiErrorBody, 500);
  });
  app.notFound((c) => c.json({ message: 'Rota não encontrada.' } satisfies ApiErrorBody, 404));

  app.get('/saude', (c) => c.json({ ok: true }));

  // Só /saude é aberta: rotas novas entram depois desta linha.
  app.use(authenticate({ createUsers, ...auth }));
  app.route('/sessao', createSessionRoutes(createUsers));
  app.route('/palavras', createWordRoutes(createWords));
  app.route('/revisao', createReviewRoutes({ createReviews, createSettings, getNow }));
  app.route('/habito', createHabitRoutes({ createHabits, getNow }));
  app.route('/ajustes', createSettingsRoutes(createSettings));
  app.route('/backup', createBackupRoutes({ createBackups, getNow }));

  return app;
}
