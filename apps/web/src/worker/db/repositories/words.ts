import { and, asc, eq, getTableColumns, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

import type { ImportedWord, Word, WordContent } from '@flashcards/core';

import { createDb } from '../client';
import { cards, words } from '../schema';

export interface WordRepository {
  list(userId: number): Promise<Word[]>;
  /** Grava tudo ou nada. Devolve `false` se alguma palavra a atualizar não for do usuário. */
  importAll(userId: number, importedWords: ImportedWord[]): Promise<boolean>;
  /** Devolve `null` se a palavra não for do usuário. */
  update(userId: number, id: number, content: WordContent): Promise<Word | null>;
  /** Exclui também os cartões e as respostas. Devolve `false` se não for do usuário. */
  remove(userId: number, id: number): Promise<boolean>;
}

/** O D1 aceita até 100 parâmetros por comando, e cada palavra usa 9. */
const WORDS_PER_INSERT = 10;

const recognizeCards = alias(cards, 'recognize_cards');
const produceCards = alias(cards, 'produce_cards');

const { userId: _userId, createdAt: _createdAt, ...wordColumns } = getTableColumns(words);

/** Numa palavra que já existe, troca o conteúdo pelo importado. */
const IMPORTED_COLUMNS = {
  term: sql`excluded.term`,
  translation: sql`excluded.translation`,
  sentence: sql`excluded.sentence`,
  sentenceTranslation: sql`excluded.sentence_translation`,
  note: sql`excluded.note`,
  lessonDate: sql`excluded.lesson_date`,
  lessonTopic: sql`excluded.lesson_topic`,
};

function chunk<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}

export function createWordRepository(database: D1Database): WordRepository {
  const db = createDb(database);

  const selectWords = (condition: SQL | undefined) =>
    db
      .select({
        ...wordColumns,
        recognizeDueAt: recognizeCards.dueAt,
        produceDueAt: produceCards.dueAt,
      })
      .from(words)
      .leftJoin(
        recognizeCards,
        and(eq(recognizeCards.wordId, words.id), eq(recognizeCards.kind, 'recognize')),
      )
      .leftJoin(
        produceCards,
        and(eq(produceCards.wordId, words.id), eq(produceCards.kind, 'produce')),
      )
      .where(condition)
      .orderBy(asc(words.id));

  const isOwnWord = (userId: number, id: number) => and(eq(words.userId, userId), eq(words.id, id));

  async function ownsAll(userId: number, ids: number[]): Promise<boolean> {
    if (ids.length === 0) return true;
    // Um parâmetro só, com a lista em JSON, por causa do limite do D1.
    const isListed = sql`${words.id} in (select value from json_each(${JSON.stringify(ids)}))`;
    return (await db.$count(words, and(eq(words.userId, userId), isListed))) === ids.length;
  }

  return {
    async list(userId) {
      return selectWords(eq(words.userId, userId));
    },

    async importAll(userId, importedWords) {
      const existingIds = importedWords.flatMap(({ existingWordId }) => existingWordId ?? []);
      if (!(await ownsAll(userId, existingIds))) return false;

      const rows = importedWords.map(({ existingWordId, ...word }) => ({
        ...word,
        userId,
        ...(existingWordId !== null && { id: existingWordId }),
      }));
      const [first, ...rest] = chunk(rows, WORDS_PER_INSERT).map((values) =>
        db
          .insert(words)
          .values(values)
          .onConflictDoUpdate({
            target: words.id,
            set: IMPORTED_COLUMNS,
            setWhere: eq(words.userId, userId),
          }),
      );
      // O batch do D1 é uma transação: se um comando falhar, nenhum vale.
      if (first) await db.batch([first, ...rest]);
      return true;
    },

    async update(userId, id, content) {
      await db.update(words).set(content).where(isOwnWord(userId, id));
      return (await selectWords(isOwnWord(userId, id)).get()) ?? null;
    },

    async remove(userId, id) {
      const removed = await db
        .delete(words)
        .where(isOwnWord(userId, id))
        .returning({ id: words.id });
      return removed.length > 0;
    },
  };
}
