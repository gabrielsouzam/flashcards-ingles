import { z } from 'zod';

export const CARD_KINDS = ['recognize', 'produce'] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export const CARD_STATES = ['learning', 'review', 'relearning'] as const;
export type CardState = (typeof CARD_STATES)[number];

export const REVIEW_RATINGS = ['again', 'hard', 'good', 'easy'] as const;
export type ReviewRating = (typeof REVIEW_RATINGS)[number];

/** Agendamento de um cartão já visto. Cartão novo não tem agendamento (`null`). */
export const CardScheduleSchema = z.object({
  state: z.enum(CARD_STATES),
  /** Instante em UTC. */
  dueAt: z.iso.datetime(),
  stability: z.number(),
  difficulty: z.number(),
  learningStep: z.number().int(),
  reps: z.number().int(),
  lapses: z.number().int(),
  /** Datas locais. */
  introducedOn: z.iso.date(),
  lastReviewedOn: z.iso.date(),
});
export type CardSchedule = z.infer<typeof CardScheduleSchema>;
