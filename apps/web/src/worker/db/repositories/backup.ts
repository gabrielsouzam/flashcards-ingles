import { asc, count, eq, getTableColumns, max, sql } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';

import { CARD_KINDS, CardScheduleSchema, DEFAULT_NEW_CARDS_PER_DAY } from '@flashcards/core';
import type { Backup, BackupWord } from '@flashcards/core';

import { createDb } from '../client';
import { cards, habitDays, reviews, settings, words } from '../schema';

export type BackupContent = Omit<Backup, 'version' | 'exportedAt'>;

export interface BackupRepository {
  read(userId: number): Promise<BackupContent>;
  /** Grava tudo ou nada. Devolve `false`, sem mudar nada, se o usuário já tiver palavras. */
  restore(userId: number, content: BackupContent): Promise<boolean>;
}

/** Cada lote vai num parâmetro só, que o D1 limita a 2 MB. */
const ROWS_PER_INSERT = 500;

export function createBackupRepository(database: D1Database): BackupRepository {
  const db = createDb(database);

  /**
   * Insere a partir de uma lista em JSON: linha por linha, o histórico passaria do limite do D1.
   * O `where true` separa o `select` de um `on conflict`, como o SQLite pede. Coluna ausente vira nulo, e um `id` nulo é gerado pelo banco.
   */
  function insertRows<T extends SQLiteTable>(table: T, rows: T['$inferInsert'][]) {
    const values = Object.keys(getTableColumns(table)).map((key) =>
      sql.raw(`value ->> '$.${key}'`),
    );

    return Array.from({ length: Math.ceil(rows.length / ROWS_PER_INSERT) }, (_, index) => {
      const chunk = rows.slice(index * ROWS_PER_INSERT, (index + 1) * ROWS_PER_INSERT);
      return db
        .insert(table)
        .select(
          sql`select ${sql.join(values, sql`, `)} from json_each(${JSON.stringify(chunk)}) where true order by key`,
        );
    });
  }

  return {
    async read(userId) {
      const [wordRows, cardRows, reviewRows, habitRows, settingsRows] = await db.batch([
        db.select().from(words).where(eq(words.userId, userId)).orderBy(asc(words.id)),
        db
          .select(getTableColumns(cards))
          .from(cards)
          .innerJoin(words, eq(words.id, cards.wordId))
          .where(eq(words.userId, userId)),
        db
          .select(getTableColumns(reviews))
          .from(reviews)
          .innerJoin(words, eq(words.id, reviews.wordId))
          .where(eq(words.userId, userId))
          .orderBy(asc(reviews.id)),
        db
          .select({ date: habitDays.date, kind: habitDays.kind, source: habitDays.source })
          .from(habitDays)
          .where(eq(habitDays.userId, userId))
          .orderBy(asc(habitDays.date)),
        db
          .select({ newCardsPerDay: settings.newCardsPerDay })
          .from(settings)
          .where(eq(settings.userId, userId)),
      ]);

      const wordsById = new Map<number, BackupWord>(
        wordRows.map(({ id, userId: _userId, ...word }) => [
          id,
          { ...word, recognize: null, produce: null, reviews: [] },
        ]),
      );
      for (const card of cardRows) {
        const word = wordsById.get(card.wordId);
        if (word) word[card.kind] = CardScheduleSchema.parse(card);
      }
      for (const { wordId, kind, rating, reviewedAt, previousSchedule } of reviewRows) {
        wordsById.get(wordId)?.reviews.push({ kind, rating, reviewedAt, previousSchedule });
      }

      return {
        settings: settingsRows[0] ?? { newCardsPerDay: DEFAULT_NEW_CARDS_PER_DAY },
        words: [...wordsById.values()],
        habitDays: habitRows,
      };
    },

    async restore(userId, content) {
      // Ids definidos aqui, para ligar cartões e respostas no mesmo batch. Uma consulta só: se outra
      // gravação criar palavras depois dela, o `insert` repete um id, falha, e nada é gravado.
      const current = await db
        .select({
          lastId: max(words.id),
          ownCount: count(sql`case when ${words.userId} = ${userId} then 1 end`),
        })
        .from(words)
        .get();
      if (current && current.ownCount > 0) return false;
      const firstId = (current?.lastId ?? 0) + 1;
      const newWords = content.words.map((word, index) => ({ ...word, id: firstId + index }));

      const wordRows = newWords.map(
        ({ recognize: _recognize, produce: _produce, reviews: _reviews, ...word }) => ({
          ...word,
          userId,
        }),
      );
      const cardRows = newWords.flatMap((word) =>
        CARD_KINDS.flatMap((kind) => {
          const schedule = word[kind];
          return schedule ? [{ wordId: word.id, kind, ...schedule }] : [];
        }),
      );
      const reviewRows = newWords
        .flatMap(({ id, reviews: wordReviews }) =>
          wordReviews.map((review) => ({ wordId: id, ...review })),
        )
        .toSorted((a, b) => Date.parse(a.reviewedAt) - Date.parse(b.reviewedAt));

      await db.batch([
        db
          .insert(settings)
          .values({ userId, ...content.settings })
          .onConflictDoUpdate({ target: settings.userId, set: content.settings }),
        ...insertRows(words, wordRows),
        ...insertRows(cards, cardRows),
        ...insertRows(reviews, reviewRows),
        ...insertRows(
          habitDays,
          content.habitDays.map((day) => ({ userId, ...day })),
          // Um dia que já existe na conta fica como está.
        ).map((insert) => insert.onConflictDoNothing()),
      ]);
      return true;
    },
  };
}
