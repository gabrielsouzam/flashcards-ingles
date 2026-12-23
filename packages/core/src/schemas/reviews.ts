import { z } from 'zod';

import { CARD_KINDS, REVIEW_RATINGS } from './cards';

export const DEFAULT_NEW_CARDS_PER_DAY = 10;

/** Identifica o cartão e quantas vezes ele já foi respondido, para recusar resposta repetida. */
const CardReferenceSchema = z.object({
  wordId: z.number().int().positive(),
  kind: z.enum(CARD_KINDS),
  reps: z.number().int().nonnegative(),
});

export const ReviewCardSchema = CardReferenceSchema.extend({
  term: z.string(),
  translation: z.string(),
  sentence: z.string(),
  sentenceTranslation: z.string(),
  note: z.string(),
  /** Próximo prazo de cada nota, pronto para o botão: "3 dias". */
  intervals: z.record(z.enum(REVIEW_RATINGS), z.string()),
});
export type ReviewCard = z.infer<typeof ReviewCardSchema>;

export const ReviewSessionSchema = z.object({
  /** O próximo cartão a responder; `null` se a fila acabou. */
  currentCard: ReviewCardSchema.nullable(),
  newCount: z.number().int(),
  reviewCount: z.number().int(),
  newCardsPerDay: z.number().int(),
  /** Quando a fila volta a ter cartões; `null` se não há o que esperar. */
  nextReviewOn: z.string().nullable(),
});
export type ReviewSession = z.infer<typeof ReviewSessionSchema>;

export const ReviewAnswerSchema = CardReferenceSchema.extend({ rating: z.enum(REVIEW_RATINGS) });
export type ReviewAnswer = z.infer<typeof ReviewAnswerSchema>;

export const ReviewAnswerResultSchema = z.object({
  /** Para desfazer a resposta. */
  reviewId: z.number().int(),
  session: ReviewSessionSchema,
});
export type ReviewAnswerResult = z.infer<typeof ReviewAnswerResultSchema>;
