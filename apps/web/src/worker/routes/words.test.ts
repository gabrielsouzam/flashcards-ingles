import { describe, expect, it, vi } from 'vitest';

import type { Word } from '@flashcards/core';

import { createApp } from '../app';
import type { WordRepository } from '../db/repositories/words';
import type { AppEnv } from '../env';

const USER_ID = 7;
const CONTENT = {
  term: 'spread',
  translation: 'espalhar-se',
  sentence: 'The news *spread* quickly.',
  sentenceTranslation: 'A notícia se espalhou.',
  note: '',
};
const IMPORTED = { ...CONTENT, lessonDate: '2026-12-18', lessonTopic: '', existingWordId: null };
const WORD: Word = {
  ...CONTENT,
  id: 3,
  lessonDate: '2026-12-18',
  lessonTopic: '',
  recognizeDueAt: null,
  produceDueAt: null,
};

function setup(overrides: Partial<WordRepository> = {}) {
  const repository = {
    list: vi.fn<WordRepository['list']>(() => Promise.resolve([WORD])),
    importAll: vi.fn<WordRepository['importAll']>(() => Promise.resolve(true)),
    update: vi.fn<WordRepository['update']>(() => Promise.resolve(WORD)),
    remove: vi.fn<WordRepository['remove']>(() => Promise.resolve(true)),
    ...overrides,
  };
  const user = { id: USER_ID, name: 'Gabriel' };
  const app = createApp({
    auth: { isDevLoginEnabled: true },
    createUsers: () => ({
      findByEmail: () => Promise.resolve(user),
      findById: () => Promise.resolve(user),
    }),
    createWords: () => repository,
  });
  const env = { DEV_EMAIL: 'dev@local.test' } as unknown as AppEnv['Bindings'];

  const send = (method: string, path: string, body?: unknown, type = 'application/json') =>
    app.request(
      `/api/palavras${path}`,
      body === undefined
        ? { method }
        : { method, headers: { 'Content-Type': type }, body: JSON.stringify(body) },
      env,
    );
  return { repository, send };
}

describe('rotas de palavras', () => {
  it('lista as palavras do usuário', async () => {
    const { repository, send } = setup();
    const response = await send('GET', '');

    expect(await response.json()).toEqual([WORD]);
    expect(repository.list).toHaveBeenCalledWith(USER_ID);
  });

  it('importa e conta criadas e atualizadas', async () => {
    const { repository, send } = setup();
    const words = [IMPORTED, IMPORTED, { ...IMPORTED, existingWordId: 3 }];
    const response = await send('POST', '/importar', { words });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ createdCount: 2, updatedCount: 1 });
    expect(repository.importAll).toHaveBeenCalledWith(USER_ID, words);
  });

  it('uma palavra inválida recusa a importação inteira, com a mensagem da regra', async () => {
    const { repository, send } = setup();
    const words = [IMPORTED, { ...IMPORTED, term: ' ' }];
    const response = await send('POST', '/importar', { words });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: 'Preencha a palavra.' });
    expect(repository.importAll).not.toHaveBeenCalled();
  });

  it.each([
    ['sem o campo esperado', {}, 'application/json'],
    ['com id impossível', { words: [{ ...IMPORTED, existingWordId: 0 }] }, 'application/json'],
    ['que não é JSON', { words: [IMPORTED] }, 'text/plain'],
  ])('responde 400 para corpo %s', async (_case, body, type) => {
    const response = await setup().send('POST', '/importar', body, type);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: 'Dados inválidos.' });
  });

  it('edita e devolve a palavra', async () => {
    const { repository, send } = setup();
    const response = await send('PUT', '/3', { ...CONTENT, term: ' spread ' });

    expect(await response.json()).toEqual(WORD);
    expect(repository.update).toHaveBeenCalledWith(USER_ID, 3, CONTENT);
  });

  it('exclui sem corpo na resposta', async () => {
    const { repository, send } = setup();

    expect((await send('DELETE', '/3')).status).toBe(204);
    expect(repository.remove).toHaveBeenCalledWith(USER_ID, 3);
  });

  it.each([
    ['importar por cima', 'POST', '/importar', { words: [{ ...IMPORTED, existingWordId: 9 }] }],
    ['editar', 'PUT', '/9', CONTENT],
    ['excluir', 'DELETE', '/9', undefined],
    ['editar com id inválido', 'PUT', '/abc', CONTENT],
    ['excluir com id inválido', 'DELETE', '/0', undefined],
  ])('responde 404 ao %s o que não é do usuário', async (_case, method, path, body) => {
    const { send } = setup({
      importAll: () => Promise.resolve(false),
      update: () => Promise.resolve(null),
      remove: () => Promise.resolve(false),
    });
    const response = await send(method, path, body);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: 'Palavra não encontrada.' });
  });
});
