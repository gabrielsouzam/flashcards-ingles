import {
  createEmptyCard,
  fsrs,
  GenSeedStrategyWithCardId,
  Rating,
  State,
  StrategyMode,
} from 'ts-fsrs';
import type { Card, Grade } from 'ts-fsrs';

import { DAY_IN_MS, daysBetween, HOUR_IN_MS } from './dates';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export type CardState = 'learning' | 'review' | 'relearning';

/** Agendamento de um cartão já visto. Cartão novo não tem agendamento (`null`). */
export type CardSchedule = {
  state: CardState;
  /** Instante em UTC, no formato ISO. */
  dueAt: string;
  stability: number;
  difficulty: number;
  learningStep: number;
  reps: number;
  lapses: number;
  /** Datas locais, YYYY-MM-DD. */
  introducedOn: string;
  lastReviewedOn: string;
};

export type ReviewContext = {
  /** Varia o intervalo de um cartão para outro, para não vencerem todos no mesmo dia. */
  cardId: string;
  schedule: CardSchedule | null;
  now: Date;
  today: string;
};

/** Até esse atraso, um passo do aprendizado (de minutos) ainda conta como a mesma sessão. */
const SAME_SESSION_IN_MS = 4 * HOUR_IN_MS;

const GRADES: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

const FSRS_STATES: Record<CardState, State> = {
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

// A semente padrão usa o horário da resposta, e o prazo mostrado no botão poderia não ser o gravado.
const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: true }).useStrategy(
  StrategyMode.SEED,
  GenSeedStrategyWithCardId('cardId'),
);

function toCardState(state: State): CardState {
  if (state === State.Review) return 'review';
  return state === State.Relearning ? 'relearning' : 'learning';
}

function getElapsedDays(schedule: CardSchedule, now: Date, today: string): number {
  // Numa sessão que atravessa a meia-noite, dez minutos não podem valer como um dia de memória.
  const isLearning = schedule.state !== 'review';
  const delay = now.getTime() - Date.parse(schedule.dueAt);
  if (isLearning && delay < SAME_SESSION_IN_MS) return 0;
  return daysBetween(schedule.lastReviewedOn, today);
}

function toFsrsCard({ schedule, now, today }: ReviewContext): Card {
  const emptyCard = createEmptyCard(now);
  if (!schedule) return emptyCard;

  // O ts-fsrs conta os dias em UTC, que viram às 21h de Fortaleza. Recuar dias inteiros a partir
  // de agora faz a conta dele bater com a nossa.
  const elapsedDays = getElapsedDays(schedule, now, today);
  return {
    ...emptyCard,
    state: FSRS_STATES[schedule.state],
    due: new Date(schedule.dueAt),
    stability: schedule.stability,
    difficulty: schedule.difficulty,
    learning_steps: schedule.learningStep,
    reps: schedule.reps,
    lapses: schedule.lapses,
    last_review: new Date(now.getTime() - elapsedDays * DAY_IN_MS),
  };
}

/** Novo agendamento do cartão depois da nota. */
export function scheduleReview(context: ReviewContext, rating: ReviewRating): CardSchedule {
  const { cardId, schedule, now, today } = context;
  const fsrsCard = { ...toFsrsCard(context), cardId };
  const { card } = scheduler.next(fsrsCard, now, GRADES[rating]);

  return {
    state: toCardState(card.state),
    dueAt: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    learningStep: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    introducedOn: schedule?.introducedOn ?? today,
    lastReviewedOn: today,
  };
}

/** O que cada nota faria com o cartão, para mostrar o próximo prazo nos botões. */
export function previewReview(context: ReviewContext): Record<ReviewRating, CardSchedule> {
  return {
    again: scheduleReview(context, 'again'),
    hard: scheduleReview(context, 'hard'),
    good: scheduleReview(context, 'good'),
    easy: scheduleReview(context, 'easy'),
  };
}
