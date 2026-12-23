import { sql } from 'drizzle-orm';
import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { CARD_KINDS, CARD_STATES, HABIT_KINDS, REVIEW_RATINGS } from '@flashcards/core';
import type { CardSchedule } from '@flashcards/core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  /** Sempre em minúsculas, como o login compara. */
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
});

/** A mesma palavra pode se repetir, com sentidos diferentes: não há índice único por `term`. */
export const words = sqliteTable(
  'words',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    term: text('term').notNull(),
    translation: text('translation').notNull(),
    /** Com o trecho estudado entre asteriscos. */
    sentence: text('sentence').notNull(),
    sentenceTranslation: text('sentence_translation').notNull(),
    note: text('note').notNull(),
    lessonDate: text('lesson_date'),
    lessonTopic: text('lesson_topic').notNull(),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (table) => [index('words_user_id_idx').on(table.userId)],
);

/** A linha nasce na primeira resposta: cartão novo não tem linha. O dono é o da palavra. */
export const cards = sqliteTable(
  'cards',
  {
    wordId: integer('word_id')
      .notNull()
      .references(() => words.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: CARD_KINDS }).notNull(),
    state: text('state', { enum: CARD_STATES }).notNull(),
    dueAt: text('due_at').notNull(),
    stability: real('stability').notNull(),
    difficulty: real('difficulty').notNull(),
    learningStep: integer('learning_step').notNull(),
    reps: integer('reps').notNull(),
    lapses: integer('lapses').notNull(),
    introducedOn: text('introduced_on').notNull(),
    lastReviewedOn: text('last_reviewed_on').notNull(),
  },
  (table) => [primaryKey({ columns: [table.wordId, table.kind] })],
);

export const reviews = sqliteTable(
  'reviews',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    wordId: integer('word_id')
      .notNull()
      .references(() => words.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: CARD_KINDS }).notNull(),
    rating: text('rating', { enum: REVIEW_RATINGS }).notNull(),
    reviewedAt: text('reviewed_at').notNull(),
    /** Agendamento antes da resposta, para desfazer; `null` se o cartão era novo. */
    previousSchedule: text('previous_schedule', { mode: 'json' }).$type<CardSchedule>(),
  },
  (table) => [index('reviews_word_id_idx').on(table.wordId)],
);

export const habitDays = sqliteTable(
  'habit_days',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Data local, YYYY-MM-DD. */
    date: text('date').notNull(),
    kind: text('kind', { enum: HABIT_KINDS }).notNull(),
    /** Título ou link. */
    source: text('source').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);

export const settings = sqliteTable('settings', {
  userId: integer('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  newCardsPerDay: integer('new_cards_per_day').notNull().default(10),
});
