import { describe, expect, it, vi } from 'vitest';

import type { CardSchedule } from '@flashcards/core';

import { createApp } from '../app';
import type { ReviewRepository } from '../db/repositories/reviews';
import type { AppEnv } from '../env';

const USER_ID = 7;
const ANSWER = { wordId: 3, kind: 'recognize', reps: 0, rating: 'good' };

function setup(schedule: CardSchedule | null = null) {
  const repository = {
    listQueueWords: vi.fn<ReviewRepository['listQueueWords']>(() =>
      Promise.resolve([{ id: 3, recognize: schedule, produce: null }]),
    ),
    findWord: () =>
      Promise.resolve({
        term: 'spread',
        translation: 'espalhar',
        sentence: 'They *spread* it.',
        sentenceTranslation: 'Eles espalharam.',
        note: '',
      }),
    findLastReview: () => Promise.resolve(null),
    save: vi.fn<ReviewRepository['save']>(() => Promise.resolve(12)),
    undo: vi.fn<ReviewRepository['undo']>(() => Promise.resolve(null)),
  };
  const user = { id: USER_ID, name: 'Gabriel' };
  const app = createApp({
    auth: { isDevLoginEnabled: true },
    createUsers: () => ({
      findByEmail: () => Promise.resolve(user),
      findById: () => Promise.resolve(user),
    }),
    createReviews: () => repository,
    createSettings: () => ({
      get: () => Promise.resolve({ newCardsPerDay: 10 }),
      save: () => Promise.resolve(),
    }),
    getNow: () => new Date('2026-12-23T15:00:00Z'),
  });
  const env = { DEV_EMAIL: 'dev@local.test' } as unknown as AppEnv['Bindings'];
  const send = (method: string, path: string, body?: unknown) =>
    app.request(
      `/api/revisao${path}`,
      {
        method,
        ...(body !== undefined && {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      },
      env,
    );
  return { repository, send };
}

describe('rotas da revisão', () => {
  it('traz a sessão do usuário', async () => {
    const { repository, send } = setup();
    const response = await send('GET', '');

    expect(await response.json()).toMatchObject({ currentCard: { term: 'spread' }, newCount: 1 });
    expect(repository.listQueueWords).toHaveBeenCalledWith(USER_ID);
  });

  it('grava a resposta com o instante atual', async () => {
    const { repository, send } = setup();
    const response = await send('POST', '/respostas', ANSWER);

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ reviewId: 12 });
    expect(repository.save.mock.calls[0]?.[0]).toMatchObject({
      wordId: 3,
      rating: 'good',
      reviewedAt: new Date('2026-12-23T15:00:00Z'),
      schedule: { introducedOn: '2026-12-23' },
    });
  });

  it.each([
    ['nota desconhecida', { ...ANSWER, rating: 'otimo' }, 400, 'Dados inválidos.'],
    ['palavra que não é do usuário', { ...ANSWER, wordId: 9 }, 404, 'Cartão não encontrado.'],
    ['cartão que mudou', { ...ANSWER, reps: 2 }, 409, 'Este cartão já tinha sido respondido.'],
  ])('recusa %s', async (_case, body, status, message) => {
    const { repository, send } = setup();
    const response = await send('POST', '/respostas', body);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ message });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it.each(['/respostas/12', '/respostas/abc'])('responde 404 ao desfazer %s', async (path) => {
    expect((await setup().send('DELETE', path)).status).toBe(404);
  });
});
