import { migrate } from 'drizzle-orm/d1/migrator';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';

import type { ImportedWord } from '@flashcards/core';

import { createDb } from '../client';
import { cards, reviews, users, words } from '../schema';

import { createWordRepository } from './words';

// D1 local de verdade, em memória: transação e exclusão em cascata não dá para simular.
const platform = await getPlatformProxy<Env>({ persist: false, envFiles: [] });
const db = createDb(platform.env.DB);
const repository = createWordRepository(platform.env.DB);

const OWNER = 1;
const STRANGER = 2;

function makeWord(term: string, overrides: Partial<ImportedWord> = {}): ImportedWord {
  return {
    term,
    translation: 'tradução',
    sentence: `I see *${term}* here.`,
    sentenceTranslation: 'Frase.',
    note: '',
    lessonDate: '2026-12-18',
    lessonTopic: 'Innovation',
    existingWordId: null,
    ...overrides,
  };
}

async function importOne(term: string, userId = OWNER): Promise<number> {
  await repository.importAll(userId, [makeWord(term)]);
  const id = (await repository.list(userId)).find((word) => word.term === term)?.id;
  if (id === undefined) throw new Error('A palavra não foi importada.');
  return id;
}

async function addProgress(wordId: number): Promise<void> {
  await db.insert(cards).values({
    wordId,
    kind: 'recognize',
    state: 'review',
    dueAt: '2026-12-30T12:00:00.000Z',
    stability: 5,
    difficulty: 5,
    learningStep: 0,
    reps: 2,
    lapses: 0,
    introducedOn: '2026-12-20',
    lastReviewedOn: '2026-12-20',
  });
  await db.insert(reviews).values({
    wordId,
    kind: 'recognize',
    rating: 'good',
    reviewedAt: '2026-12-20T12:00:00.000Z',
  });
}

beforeAll(async () => {
  await migrate(db, { migrationsFolder: './src/worker/db/migrations' });
  await db.insert(users).values([
    { id: OWNER, email: 'dono@local.test', name: 'Dono' },
    { id: STRANGER, email: 'outro@local.test', name: 'Outro' },
  ]);
});

beforeEach(async () => {
  await db.delete(words);
});

afterAll(() => platform.dispose());

describe('importAll', () => {
  it('cria as palavras na ordem do arquivo, sem cartões vistos', async () => {
    await repository.importAll(OWNER, [makeWord('gathering'), makeWord('spread')]);

    expect(await repository.list(OWNER)).toMatchObject([
      { term: 'gathering', lessonTopic: 'Innovation', recognizeDueAt: null, produceDueAt: null },
      { term: 'spread' },
    ]);
  });

  it('aceita uma importação do tamanho máximo', async () => {
    const many = Array.from({ length: 200 }, (_, index) => makeWord(`w${String(index)}`));
    await repository.importAll(OWNER, many);

    const created = await repository.list(OWNER);
    expect(created.map(({ term }) => term)).toEqual(many.map(({ term }) => term));

    const updates = created.map(({ id, term }) =>
      makeWord(term, { note: 'nova', existingWordId: id }),
    );
    await repository.importAll(OWNER, updates);
    const updated = await repository.list(OWNER);
    expect(updated).toEqual(created.map((word) => ({ ...word, note: 'nova' })));
  });

  it('atualizar uma repetida troca o conteúdo e mantém o progresso', async () => {
    const id = await importOne('spread');
    await addProgress(id);

    const updated = makeWord('spread', {
      translation: 'espalhar',
      lessonDate: null,
      existingWordId: id,
    });
    await repository.importAll(OWNER, [makeWord('new'), updated]);

    expect(await repository.list(OWNER)).toMatchObject([
      {
        id,
        translation: 'espalhar',
        lessonDate: null,
        recognizeDueAt: '2026-12-30T12:00:00.000Z',
        produceDueAt: null,
      },
      { term: 'new' },
    ]);
    expect(await db.$count(reviews)).toBe(1);
  });

  it('cria outro sentido para a mesma palavra', async () => {
    await importOne('spread');
    await repository.importAll(OWNER, [makeWord('spread', { translation: 'pasta de pão' })]);

    expect(await repository.list(OWNER)).toHaveLength(2);
  });

  it('se um comando falhar, não grava nenhuma palavra', async () => {
    const many = Array.from({ length: 20 }, (_, index) => makeWord(`w${String(index)}`));
    // O banco recusa a última, que fica no segundo comando.
    const invalid = { ...makeWord('broken'), note: null } as unknown as ImportedWord;

    await expect(repository.importAll(OWNER, [...many, invalid])).rejects.toThrow();
    expect(await repository.list(OWNER)).toEqual([]);
  });

  it('não atualiza palavra de outro usuário nem grava as demais', async () => {
    const id = await importOne('spread', STRANGER);
    const isImported = await repository.importAll(OWNER, [
      makeWord('new'),
      makeWord('stolen', { existingWordId: id }),
    ]);

    expect(isImported).toBe(false);
    expect(await repository.list(OWNER)).toEqual([]);
    expect(await repository.list(STRANGER)).toMatchObject([{ id, term: 'spread' }]);
  });
});

describe('update e remove', () => {
  const content = {
    term: 'spread out',
    translation: 'espalhar',
    sentence: 'They *spread out*.',
    sentenceTranslation: 'Eles se espalharam.',
    note: 'Nota.',
  };

  it('edita o conteúdo e mantém aula e progresso', async () => {
    const id = await importOne('spread');
    await addProgress(id);

    expect(await repository.update(OWNER, id, content)).toEqual({
      ...content,
      id,
      lessonDate: '2026-12-18',
      lessonTopic: 'Innovation',
      recognizeDueAt: '2026-12-30T12:00:00.000Z',
      produceDueAt: null,
    });
  });

  it('exclui a palavra com os cartões e as respostas', async () => {
    const id = await importOne('spread');
    await addProgress(id);

    expect(await repository.remove(OWNER, id)).toBe(true);
    expect(await repository.list(OWNER)).toEqual([]);
    expect(await db.$count(cards)).toBe(0);
    expect(await db.$count(reviews)).toBe(0);
  });

  it('não alcança palavra de outro usuário', async () => {
    const id = await importOne('spread', STRANGER);

    expect(await repository.update(OWNER, id, content)).toBeNull();
    expect(await repository.remove(OWNER, id)).toBe(false);
    expect(await repository.list(STRANGER)).toMatchObject([{ id, term: 'spread' }]);
  });
});
