import { describe, expect, it } from 'vitest';

import { toLocalDate } from './dates';
import { formatInterval } from './interval';
import { previewReview, scheduleReview } from './scheduler';
import type { ReviewContext } from './scheduler';
import type { CardSchedule, ReviewRating } from './schemas/cards';

const RATINGS: ReviewRating[] = ['again', 'hard', 'good', 'easy'];

function contextAt(instant: string, schedule: CardSchedule | null = null, cardId = 'c1') {
  const now = new Date(instant);
  return { cardId, schedule, now, today: toLocalDate(now) } satisfies ReviewContext;
}

function review(instant: string, schedule: CardSchedule | null, rating: ReviewRating) {
  return scheduleReview(contextAt(instant, schedule), rating);
}

/** Cartão que saiu do aprendizado: duas respostas "Bom" no mesmo dia. */
function graduate(): CardSchedule {
  const first = review('2026-12-01T12:00:00Z', null, 'good');
  return review('2026-12-01T12:10:00Z', first, 'good');
}

describe('scheduleReview', () => {
  it('cartão novo entra em aprendizado e volta no mesmo dia', () => {
    expect(review('2026-12-01T12:00:00Z', null, 'good')).toMatchObject({
      state: 'learning',
      dueAt: '2026-12-01T12:10:00.000Z',
      reps: 1,
      lapses: 0,
      introducedOn: '2026-12-01',
      lastReviewedOn: '2026-12-01',
    });
  });

  it('segunda resposta boa leva o cartão para revisão, em dias', () => {
    const schedule = graduate();
    expect(schedule).toMatchObject({ state: 'review', reps: 2 });
    expect(toLocalDate(new Date(schedule.dueAt)) > '2026-12-01').toBe(true);
  });

  it('"Fácil" num cartão novo pula o aprendizado', () => {
    expect(review('2026-12-01T12:00:00Z', null, 'easy').state).toBe('review');
  });

  it('errar uma revisão leva a reaprender no mesmo dia e mantém o dia de introdução', () => {
    expect(review('2026-12-04T12:00:00Z', graduate(), 'again')).toMatchObject({
      state: 'relearning',
      dueAt: '2026-12-04T12:10:00.000Z',
      lapses: 1,
      introducedOn: '2026-12-01',
      lastReviewedOn: '2026-12-04',
    });
  });

  it('cartão reaprendido volta para revisão', () => {
    const lapsed = review('2026-12-04T12:00:00Z', graduate(), 'again');
    expect(review('2026-12-04T12:10:00Z', lapsed, 'good').state).toBe('review');
  });

  it('acertar aumenta a estabilidade da memória', () => {
    const before = graduate();
    expect(review('2026-12-04T12:00:00Z', before, 'good').stability).toBeGreaterThan(
      before.stability,
    );
  });

  it('conta os dias pela data de Fortaleza, e não pela UTC, que vira às 21h', () => {
    const schedule = graduate();
    const at20h = review('2026-12-04T23:00:00Z', schedule, 'good');
    const at22h = review('2026-12-05T01:00:00Z', schedule, 'good');
    const nextDay = review('2026-12-05T12:00:00Z', schedule, 'good');

    expect(at22h.stability).toBe(at20h.stability);
    expect(at22h.lastReviewedOn).toBe('2026-12-04');
    expect(nextDay.stability).toBeGreaterThan(at22h.stability);
  });

  it('aprendizado que atravessa a meia-noite continua sendo a mesma sessão', () => {
    const learning = review('2026-12-02T02:50:00Z', null, 'good');
    const before = review('2026-12-02T02:59:59Z', learning, 'good');
    const after = review('2026-12-02T03:00:01Z', learning, 'good');
    const nextMorning = review('2026-12-02T12:00:00Z', learning, 'good');

    expect(after.stability).toBe(before.stability);
    expect(after.lastReviewedOn).toBe('2026-12-02');
    expect(nextMorning.stability).toBeGreaterThan(after.stability);
  });

  it('não altera o agendamento recebido', () => {
    const schedule = graduate();
    const copy = structuredClone(schedule);
    review('2026-12-04T12:00:00Z', schedule, 'again');
    expect(schedule).toEqual(copy);
  });

  it('espalha os prazos de cartões respondidos juntos', () => {
    const dueDates = Array.from({ length: 20 }, (_, index) => {
      const context = contextAt('2026-12-01T12:00:00Z', null, `c${String(index)}`);
      return scheduleReview(context, 'easy').dueAt;
    });
    expect(new Set(dueDates).size).toBeGreaterThan(1);
  });
});

describe('previewReview', () => {
  it('mostra os prazos de um cartão novo', () => {
    const context = contextAt('2026-12-01T12:00:00Z');
    const preview = previewReview(context);
    const labels = RATINGS.map((rating) =>
      formatInterval(context.now, new Date(preview[rating].dueAt)),
    );

    expect(labels.slice(0, 3)).toEqual(['1 min', '6 min', '10 min']);
    expect(labels[3]).toMatch(/ dias$/);
  });

  it('quanto melhor a nota, maior o prazo', () => {
    const preview = previewReview(contextAt('2026-12-04T12:00:00Z', graduate()));
    const dueDates = RATINGS.map((rating) => preview[rating].dueAt);
    expect(dueDates).toEqual([...dueDates].sort());
    expect(new Set(dueDates).size).toBe(4);
  });

  it('o prazo mostrado é o gravado, mesmo respondendo minutos depois', () => {
    const schedule = graduate();
    const shown = previewReview(contextAt('2026-12-04T12:00:00Z', schedule));
    const saved = previewReview(contextAt('2026-12-04T12:03:00Z', schedule));
    const threeMinutes = 3 * 60 * 1000;

    for (const rating of RATINGS) {
      expect(Date.parse(saved[rating].dueAt) - Date.parse(shown[rating].dueAt)).toBe(threeMinutes);
    }
  });
});
