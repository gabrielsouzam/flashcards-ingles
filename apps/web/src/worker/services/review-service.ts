import {
  buildReviewQueue,
  formatInterval,
  getNextReviewDate,
  previewReview,
  REVIEW_RATINGS,
  scheduleReview,
  toLocalDate,
} from '@flashcards/core';
import type {
  CardSchedule,
  QueueItem,
  QueueWord,
  ReviewAnswer,
  ReviewAnswerResult,
  ReviewCard,
  ReviewContext,
  ReviewSession,
} from '@flashcards/core';

import type { CardReference, ReviewRepository } from '../db/repositories/reviews';
import type { SettingsRepository } from '../db/repositories/settings';

export type AnswerOutcome =
  | { status: 'saved'; result: ReviewAnswerResult }
  | { status: 'not-found' }
  /** O cartão mudou desde que foi mostrado: outra aba ou outro aparelho. */
  | { status: 'outdated' };

type ReviewServiceDependencies = {
  repository: ReviewRepository;
  settings: SettingsRepository;
  now: Date;
};

export function createReviewService({ repository, settings, now }: ReviewServiceDependencies) {
  const today = toLocalDate(now);

  const toContext = ({ wordId, kind }: CardReference, schedule: CardSchedule | null) =>
    ({ cardId: `${String(wordId)}:${kind}`, schedule, now, today }) satisfies ReviewContext;

  async function toReviewCard(
    userId: number,
    item: QueueItem,
    words: QueueWord[],
  ): Promise<ReviewCard | null> {
    const { wordId, kind } = item;
    const word = await repository.findWord(userId, wordId);
    if (!word) return null;

    const schedule = words.find(({ id }) => id === wordId)?.[kind] ?? null;
    const preview = previewReview(toContext(item, schedule));
    const intervals = Object.fromEntries(
      REVIEW_RATINGS.map((rating) => [
        rating,
        formatInterval(now, new Date(preview[rating].dueAt)),
      ]),
    ) as ReviewCard['intervals'];
    return { ...word, wordId, kind, reps: schedule?.reps ?? 0, intervals };
  }

  /** `preferredCard` vem primeiro, se estiver na fila: é o cartão que acabou de ser desfeito. */
  async function getSession(userId: number, preferredCard?: CardReference): Promise<ReviewSession> {
    const [words, { newCardsPerDay }] = await Promise.all([
      repository.listQueueWords(userId),
      settings.get(userId),
    ]);
    const { items, newCount, reviewCount } = buildReviewQueue({
      words,
      newCardsPerDay,
      now,
      today,
    });
    const preferredItem = items.find(
      ({ wordId, kind }) => wordId === preferredCard?.wordId && kind === preferredCard.kind,
    );
    const item = preferredItem ?? items[0];

    return {
      currentCard: item ? await toReviewCard(userId, item, words) : null,
      newCount,
      reviewCount,
      newCardsPerDay,
      nextReviewOn: getNextReviewDate({ words, newCardsPerDay, today }),
    };
  }

  async function answer(userId: number, input: ReviewAnswer): Promise<AnswerOutcome> {
    const { wordId, kind, rating, reps } = input;
    const words = await repository.listQueueWords(userId);
    const word = words.find(({ id }) => id === wordId);
    if (!word) return { status: 'not-found' };

    const previousSchedule = word[kind];
    const currentReps = previousSchedule?.reps ?? 0;
    if (currentReps !== reps) {
      // A mesma nota de novo: a primeira foi gravada, mas a tela não recebeu a confirmação.
      const lastReview = currentReps === reps + 1 ? await repository.findLastReview(input) : null;
      if (lastReview?.rating !== rating) return { status: 'outdated' };
      return {
        status: 'saved',
        result: { reviewId: lastReview.id, session: await getSession(userId) },
      };
    }

    const reviewId = await repository.save({
      wordId,
      kind,
      rating,
      reviewedAt: now,
      previousSchedule,
      schedule: scheduleReview(toContext(input, previousSchedule), rating),
    });
    return { status: 'saved', result: { reviewId, session: await getSession(userId) } };
  }

  /** Devolve `null` se não houver o que desfazer. */
  async function undo(userId: number, reviewId: number): Promise<ReviewSession | null> {
    const card = await repository.undo(userId, reviewId);
    return card && getSession(userId, card);
  }

  return { getSession: (userId: number) => getSession(userId), answer, undo };
}
