import { Hono } from 'hono';

import type { ApiErrorBody } from '@flashcards/core';

import { authenticate } from './auth/middleware';
import type { AuthDependencies } from './auth/middleware';
import { createUserRepository } from './db/repositories/users';
import type { UserRepository } from './db/repositories/users';
import { createWordRepository } from './db/repositories/words';
import type { WordRepository } from './db/repositories/words';
import type { AppEnv } from './env';
import { createSessionRoutes } from './routes/session';
import { createWordRoutes } from './routes/words';

export type AppDependencies = {
  auth?: Partial<AuthDependencies>;
  createUsers?: (database: D1Database) => UserRepository;
  createWords?: (database: D1Database) => WordRepository;
};

export function createApp({
  auth,
  createUsers = createUserRepository,
  createWords = createWordRepository,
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

  return app;
}
