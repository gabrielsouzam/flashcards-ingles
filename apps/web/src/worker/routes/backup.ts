import { Hono } from 'hono';

import { BackupSchema } from '@flashcards/core';
import type { ApiErrorBody, Backup, RestoreResult } from '@flashcards/core';

import type { BackupRepository } from '../db/repositories/backup';
import type { AppEnv } from '../env';

import { readBody } from './validation';

type BackupRouteDependencies = {
  createBackups: (database: D1Database) => BackupRepository;
  getNow: () => Date;
};

const NOT_EMPTY: ApiErrorBody = {
  message: 'Você já tem palavras. O backup só pode ser restaurado quando não há nenhuma.',
};

export function createBackupRoutes({ createBackups, getNow }: BackupRouteDependencies) {
  return new Hono<AppEnv>()
    .get('/', async (c) => {
      const content = await createBackups(c.env.DB).read(c.get('userId'));
      return c.json({
        version: 1,
        exportedAt: getNow().toISOString(),
        ...content,
      } satisfies Backup);
    })
    .post('/restaurar', async (c) => {
      const { data, error } = await readBody(c, BackupSchema);
      if (error) return c.json(error, 400);

      const isRestored = await createBackups(c.env.DB).restore(c.get('userId'), data);
      if (!isRestored) return c.json(NOT_EMPTY, 409);
      return c.json({ wordCount: data.words.length } satisfies RestoreResult, 201);
    });
}
