import { Hono } from 'hono';

import { ImportRequestSchema, WordContentSchema } from '@flashcards/core';
import type { ApiErrorBody, ImportResult, Word } from '@flashcards/core';

import type { WordRepository } from '../db/repositories/words';
import type { AppEnv } from '../env';

import { parseId, readBody } from './validation';

const NOT_FOUND: ApiErrorBody = { message: 'Palavra não encontrada.' };

export function createWordRoutes(createWords: (database: D1Database) => WordRepository) {
  return new Hono<AppEnv>()
    .get('/', async (c) => {
      const words: Word[] = await createWords(c.env.DB).list(c.get('userId'));
      return c.json(words);
    })
    .post('/importar', async (c) => {
      const { data, error } = await readBody(c, ImportRequestSchema);
      if (error) return c.json(error, 400);

      const isImported = await createWords(c.env.DB).importAll(c.get('userId'), data.words);
      if (!isImported) return c.json(NOT_FOUND, 404);

      const updatedCount = data.words.filter((word) => word.existingWordId !== null).length;
      const createdCount = data.words.length - updatedCount;
      return c.json({ createdCount, updatedCount } satisfies ImportResult, 201);
    })
    .put('/:id', async (c) => {
      const id = parseId(c.req.param('id'));
      if (id === null) return c.json(NOT_FOUND, 404);
      const { data, error } = await readBody(c, WordContentSchema);
      if (error) return c.json(error, 400);

      const word = await createWords(c.env.DB).update(c.get('userId'), id, data);
      return word ? c.json(word) : c.json(NOT_FOUND, 404);
    })
    .delete('/:id', async (c) => {
      const id = parseId(c.req.param('id'));
      const isRemoved = id !== null && (await createWords(c.env.DB).remove(c.get('userId'), id));
      return isRemoved ? c.body(null, 204) : c.json(NOT_FOUND, 404);
    });
}
