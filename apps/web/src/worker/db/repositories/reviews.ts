import { and, asc, desc, eq, getTableColumns } from 'drizzle-orm';

import { CardScheduleSchema, DEFAULT_NEW_CARDS_PER_DAY } from '@flashcards/core';
import type {
  CardKind,
  CardSchedule,
  QueueWord,
  ReviewRating,
  WordContent,
} from '@flashcards/core';

import { createDb } from '../client';
import { cards, reviews, settings, words } from '../schema';

export type CardReference = { wordId: number; kind: CardKind };

export type NewReview = CardReference & {
  rating: ReviewRating;
  reviewedAt: Date;
  previousSchedule: CardSchedule | null;
  schedule: CardSchedule;
};

export interface ReviewRepository {
  /** Agendamento de todos os cartões, na ordem em que as palavras foram criadas. */
  listQueueWords(userId: number): Promise<QueueWord[]>;
  getNewCardsPerDay(userId: number): Promise<number>;
  /** Devolve `null` se a palavra não for do usuário. */
  findWord(userId: number, wordId: number): Promise<WordContent | null>;
  findLastReview(card: CardReference): Promise<{ id: number; rating: ReviewRating } | null>;
  /** Grava a resposta e o novo agendamento juntos. A palavra já precisa ser do usuário. */
  save(review: NewReview): Promise<number>;
  /**
   * Apaga a resposta e devolve o cartão ao estado anterior. Devolve `null` se ela não for do
   * usuário ou não for a última do cartão.
   */
  undo(userId: number, reviewId: number): Promise<CardReference | null>;
}

const isCard = ({ wordId, kind }: CardReference) =>
  and(eq(cards.wordId, wordId), eq(cards.kind, kind));

export function createReviewRepository(database: D1Database): ReviewRepository {
  const db = createDb(database);

  const saveSchedule = (card: CardReference, schedule: CardSchedule) =>
    db
      .insert(cards)
      .values({ ...card, ...schedule })
      .onConflictDoUpdate({ target: [cards.wordId, cards.kind], set: schedule });

  async function findLastReview({ wordId, kind }: CardReference) {
    const review = await db
      .select({ id: reviews.id, rating: reviews.rating })
      .from(reviews)
      .where(and(eq(reviews.wordId, wordId), eq(reviews.kind, kind)))
      .orderBy(desc(reviews.id))
      .limit(1)
      .get();
    return review ?? null;
  }

  return {
    findLastReview,

    async listQueueWords(userId) {
      const rows = await db
        .select({ id: words.id, card: getTableColumns(cards) })
        .from(words)
        .leftJoin(cards, eq(cards.wordId, words.id))
        .where(eq(words.userId, userId))
        .orderBy(asc(words.id));

      const wordsById = new Map<number, QueueWord>();
      for (const { id, card } of rows) {
        const word = wordsById.get(id) ?? { id, recognize: null, produce: null };
        if (card) word[card.kind] = CardScheduleSchema.parse(card);
        wordsById.set(id, word);
      }
      return [...wordsById.values()];
    },

    async getNewCardsPerDay(userId) {
      const row = await db
        .select({ newCardsPerDay: settings.newCardsPerDay })
        .from(settings)
        .where(eq(settings.userId, userId))
        .get();
      return row?.newCardsPerDay ?? DEFAULT_NEW_CARDS_PER_DAY;
    },

    async findWord(userId, wordId) {
      const word = await db
        .select({
          term: words.term,
          translation: words.translation,
          sentence: words.sentence,
          sentenceTranslation: words.sentenceTranslation,
          note: words.note,
        })
        .from(words)
        .where(and(eq(words.userId, userId), eq(words.id, wordId)))
        .get();
      return word ?? null;
    },

    async save({ wordId, kind, rating, reviewedAt, previousSchedule, schedule }) {
      const [[review]] = await db.batch([
        db
          .insert(reviews)
          .values({
            wordId,
            kind,
            rating,
            reviewedAt: reviewedAt.toISOString(),
            previousSchedule,
          })
          .returning({ id: reviews.id }),
        saveSchedule({ wordId, kind }, schedule),
      ]);
      if (!review) throw new Error('A resposta não foi gravada.');
      return review.id;
    },

    async undo(userId, reviewId) {
      const review = await db
        .select({
          wordId: reviews.wordId,
          kind: reviews.kind,
          previousSchedule: reviews.previousSchedule,
        })
        .from(reviews)
        .innerJoin(words, eq(words.id, reviews.wordId))
        .where(and(eq(words.userId, userId), eq(reviews.id, reviewId)))
        .get();
      if (!review) return null;

      const { previousSchedule, ...card } = review;
      const lastReview = await findLastReview(card);
      if (lastReview?.id !== reviewId) return null;

      await db.batch([
        db.delete(reviews).where(eq(reviews.id, reviewId)),
        previousSchedule
          ? saveSchedule(card, CardScheduleSchema.parse(previousSchedule))
          : db.delete(cards).where(isCard(card)),
      ]);
      return card;
    },
  };
}
