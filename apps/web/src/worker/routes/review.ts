import { Hono } from 'hono';
import type { Context } from 'hono';

import { ReviewAnswerSchema } from '@flashcards/core';
import type { ApiErrorBody } from '@flashcards/core';

import type { ReviewRepository } from '../db/repositories/reviews';
import type { SettingsRepository } from '../db/repositories/settings';
import type { AppEnv } from '../env';
import { createReviewService } from '../services/review-service';

import { parseId, readBody } from './validation';

export type ReviewRouteDependencies = {
  createReviews: (database: D1Database) => ReviewRepository;
  createSettings: (database: D1Database) => SettingsRepository;
  getNow: () => Date;
};

const CARD_NOT_FOUND: ApiErrorBody = { message: 'Cartão não encontrado.' };
const CARD_OUTDATED: ApiErrorBody = { message: 'Este cartão já tinha sido respondido.' };
const NOTHING_TO_UNDO: ApiErrorBody = { message: 'Esta resposta não pode mais ser desfeita.' };

export function createReviewRoutes({
  createReviews,
  createSettings,
  getNow,
}: ReviewRouteDependencies) {
  const createService = (c: Context<AppEnv>) =>
    createReviewService({
      repository: createReviews(c.env.DB),
      settings: createSettings(c.env.DB),
      now: getNow(),
    });

  return new Hono<AppEnv>()
    .get('/', async (c) => c.json(await createService(c).getSession(c.get('userId'))))
    .post('/respostas', async (c) => {
      const { data, error } = await readBody(c, ReviewAnswerSchema);
      if (error) return c.json(error, 400);

      const outcome = await createService(c).answer(c.get('userId'), data);
      if (outcome.status === 'not-found') return c.json(CARD_NOT_FOUND, 404);
      if (outcome.status === 'outdated') return c.json(CARD_OUTDATED, 409);
      return c.json(outcome.result, 201);
    })
    .delete('/respostas/:id', async (c) => {
      const id = parseId(c.req.param('id'));
      const session = id === null ? null : await createService(c).undo(c.get('userId'), id);
      return session ? c.json(session) : c.json(NOTHING_TO_UNDO, 404);
    });
}
