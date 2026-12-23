import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import type { ReviewRating, ReviewSession } from '@flashcards/core';

import { createReviewRepository } from '../db/repositories/reviews';
import { createSettingsRepository } from '../db/repositories/settings';
import { cards, reviews, settings, words } from '../db/schema';
import { createTestDatabase, OWNER, STRANGER } from '../test/database';

import { createReviewService } from './review-service';

const { db, database, dispose } = await createTestDatabase();
const repository = createReviewRepository(database);
const settingsRepository = createSettingsRepository(database);

const NOON = '2026-12-23T15:00:00.000Z';
const NEXT_DAY = '2026-12-24T15:00:00.000Z';

const at = (instant: string) =>
  createReviewService({ repository, settings: settingsRepository, now: new Date(instant) });

async function addWords(terms: string[], userId = OWNER): Promise<number[]> {
  const rows = await db
    .insert(words)
    .values(
      terms.map((term) => ({
        userId,
        term,
        translation: 'tradução',
        sentence: `I see *${term}*.`,
        sentenceTranslation: 'Frase.',
        note: '',
        lessonTopic: '',
      })),
    )
    .returning({ id: words.id });
  return rows.map(({ id }) => id);
}

/** Responde o cartão atual da sessão. */
async function answerCurrent(instant: string, rating: ReviewRating) {
  const { currentCard } = await at(instant).getSession(OWNER);
  if (!currentCard) throw new Error('A fila está vazia.');
  const outcome = await at(instant).answer(OWNER, { ...currentCard, rating });
  if (outcome.status !== 'saved') throw new Error(outcome.status);
  return outcome.result;
}

const getTerm = ({ currentCard }: ReviewSession) => currentCard?.term;

beforeEach(async () => {
  await db.delete(words);
  await db.delete(settings);
});

afterAll(dispose);

describe('getSession', () => {
  it('traz o primeiro cartão com os prazos de cada nota', async () => {
    const [wordId] = await addWords(['gathering', 'spread']);

    expect(await at(NOON).getSession(OWNER)).toMatchObject({
      currentCard: {
        wordId,
        kind: 'recognize',
        reps: 0,
        term: 'gathering',
        intervals: { again: '1 min', hard: '6 min', good: '10 min' },
      },
      newCount: 2,
      reviewCount: 0,
      newCardsPerDay: 10,
    });
  });

  it('usa o limite de cartões novos do usuário', async () => {
    await addWords(['a', 'b', 'c']);
    await settingsRepository.save(OWNER, { newCardsPerDay: 2 });

    expect(await at(NOON).getSession(OWNER)).toMatchObject({ newCount: 2, newCardsPerDay: 2 });
  });

  it('não mostra palavras de outro usuário', async () => {
    await addWords(['secret'], STRANGER);

    expect(await at(NOON).getSession(OWNER)).toMatchObject({
      currentCard: null,
      nextReviewOn: null,
    });
  });
});

describe('answer', () => {
  it('grava a resposta e passa ao próximo cartão', async () => {
    await addWords(['gathering', 'spread']);
    const { session } = await answerCurrent(NOON, 'easy');

    expect(getTerm(session)).toBe('spread');
    expect(await db.$count(reviews)).toBe(1);
  });

  it('errar traz o cartão de volta no fim da mesma sessão', async () => {
    await addWords(['gathering', 'spread']);
    await answerCurrent(NOON, 'again');
    const { session } = await answerCurrent(NOON, 'easy');

    expect(session.currentCard).toMatchObject({ term: 'gathering', reps: 1 });
  });

  it('terminada a fila, diz quando ela volta, e no outro dia vem produzir', async () => {
    await addWords(['gathering']);
    const { session } = await answerCurrent(NOON, 'easy');
    expect(session).toMatchObject({ currentCard: null, nextReviewOn: '2026-12-24' });

    const tomorrow = await at(NEXT_DAY).getSession(OWNER);
    expect(tomorrow.currentCard).toMatchObject({ term: 'gathering', kind: 'produce' });
  });

  it('repetir o envio confirma a mesma resposta, sem gravar de novo', async () => {
    const [wordId = 0] = await addWords(['gathering']);
    const answer = { wordId, kind: 'recognize', reps: 0, rating: 'good' } as const;
    const first = await at(NOON).answer(OWNER, answer);

    expect(first.status).toBe('saved');
    expect(await at(NOON).answer(OWNER, answer)).toEqual(first);
    expect(await db.$count(reviews)).toBe(1);
  });

  it('recusa outra nota para um cartão que já mudou', async () => {
    const [wordId = 0] = await addWords(['gathering']);
    const answer = { wordId, kind: 'recognize', reps: 0 } as const;
    await at(NOON).answer(OWNER, { ...answer, rating: 'good' });

    expect((await at(NOON).answer(OWNER, { ...answer, rating: 'again' })).status).toBe('outdated');
    expect(await db.$count(reviews)).toBe(1);
  });

  it('não responde cartão de outro usuário', async () => {
    const [wordId = 0] = await addWords(['secret'], STRANGER);
    const answer = { wordId, kind: 'recognize', reps: 0, rating: 'good' } as const;

    expect((await at(NOON).answer(OWNER, answer)).status).toBe('not-found');
    expect(await db.$count(cards)).toBe(0);
  });
});

describe('undo', () => {
  it('devolve o cartão novo ao estado anterior', async () => {
    await addWords(['gathering', 'spread']);
    const before = await at(NOON).getSession(OWNER);
    const { reviewId } = await answerCurrent(NOON, 'easy');

    expect(await at(NOON).undo(OWNER, reviewId)).toEqual(before);
    expect(await db.$count(cards)).toBe(0);
    expect(await db.$count(reviews)).toBe(0);
  });

  it('devolve o cartão já visto ao agendamento anterior', async () => {
    await addWords(['gathering']);
    await answerCurrent(NOON, 'again');
    const [before] = await db.select().from(cards);
    const { reviewId } = await answerCurrent(NOON, 'good');
    await at(NOON).undo(OWNER, reviewId);

    expect(await db.select().from(cards)).toEqual([before]);
  });

  it('mostra o cartão desfeito, mesmo que outro tenha vencido enquanto isso', async () => {
    await addWords(['gathering', 'spread']);
    await answerCurrent(NOON, 'again');
    const { reviewId } = await answerCurrent(NOON, 'good');
    const twoMinutesLater = '2026-12-23T15:02:00.000Z';

    const session = await at(twoMinutesLater).undo(OWNER, reviewId);
    expect(session && getTerm(session)).toBe('spread');
  });

  it('só desfaz a última resposta do cartão, e só a do próprio usuário', async () => {
    await addWords(['gathering']);
    const first = await answerCurrent(NOON, 'again');
    const second = await answerCurrent(NOON, 'again');

    expect(await at(NOON).undo(OWNER, first.reviewId)).toBeNull();
    expect(await at(NOON).undo(STRANGER, second.reviewId)).toBeNull();
    expect(await db.$count(reviews)).toBe(2);
  });
});
