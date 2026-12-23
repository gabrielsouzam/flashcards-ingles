import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { BackupSchema } from '@flashcards/core';
import type { BackupWord, CardSchedule } from '@flashcards/core';

import { createTestDatabase, OWNER, STRANGER } from '../../test/database';
import { cards, habitDays, reviews, settings, words } from '../schema';

import { createBackupRepository } from './backup';
import type { BackupContent } from './backup';

const { db, database, dispose } = await createTestDatabase();
const repository = createBackupRepository(database);

const SCHEDULE: CardSchedule = {
  state: 'review',
  dueAt: '2026-12-30T15:00:00.000Z',
  stability: 7.25,
  difficulty: 5,
  learningStep: 0,
  reps: 2,
  lapses: 1,
  introducedOn: '2026-12-22',
  lastReviewedOn: '2026-12-23',
};

function makeWord(overrides: Partial<BackupWord> = {}): BackupWord {
  return {
    term: 'spread',
    translation: 'espalhar',
    sentence: `They said "it's *spread*".`,
    sentenceTranslation: 'Eles disseram.',
    note: '',
    lessonDate: '2026-12-18',
    lessonTopic: 'Innovation',
    createdAt: '2026-12-20 12:00:00',
    recognize: null,
    produce: null,
    reviews: [],
    ...overrides,
  };
}

const CONTENT: BackupContent = {
  settings: { newCardsPerDay: 15 },
  words: [
    makeWord({
      recognize: SCHEDULE,
      produce: { ...SCHEDULE, state: 'learning' },
      reviews: [
        {
          kind: 'recognize',
          rating: 'again',
          reviewedAt: '2026-12-22T15:00:00.000Z',
          previousSchedule: null,
        },
        {
          kind: 'recognize',
          rating: 'easy',
          reviewedAt: '2026-12-23T15:00:00.000Z',
          previousSchedule: SCHEDULE,
        },
      ],
    }),
    makeWord({ term: 'gathering', lessonDate: null }),
  ],
  habitDays: [{ date: '2026-12-22', kind: 'podcast', source: '' }],
};

beforeEach(async () => {
  await db.delete(words);
  await db.delete(settings);
  await db.delete(habitDays);
});

afterAll(dispose);

describe('backup', () => {
  it('restaurado num banco vazio, devolve tudo igual, com o progresso', async () => {
    expect(await repository.restore(OWNER, CONTENT)).toBe(true);

    const restored = await repository.read(OWNER);
    expect(restored).toEqual(CONTENT);
    const file = { version: 1, exportedAt: '2026-12-23T15:00:00.000Z', ...restored };
    expect(BackupSchema.safeParse(file).success).toBe(true);
  });

  it('não mistura usuários', async () => {
    await repository.restore(STRANGER, CONTENT);

    expect(await repository.read(OWNER)).toEqual({
      settings: { newCardsPerDay: 10 },
      words: [],
      habitDays: [],
    });
    expect(await repository.restore(OWNER, CONTENT)).toBe(true);
    expect(await repository.read(STRANGER)).toEqual(CONTENT);
  });

  it('com palavras na conta, não muda nada', async () => {
    await repository.restore(OWNER, CONTENT);

    expect(await repository.restore(OWNER, { ...CONTENT, words: [makeWord()] })).toBe(false);
    expect(await repository.read(OWNER)).toEqual(CONTENT);
  });

  it('troca os ajustes e mantém os dias de hábito que já existiam', async () => {
    const existingDays = [
      { date: '2026-12-21', kind: 'video', source: 'fora do arquivo' },
      { date: '2026-12-22', kind: 'video', source: 'mesmo dia' },
    ] as const;
    await db.insert(settings).values({ userId: OWNER, newCardsPerDay: 3 });
    await db.insert(habitDays).values(existingDays.map((day) => ({ userId: OWNER, ...day })));
    const newDay = { date: '2026-12-23', kind: 'podcast', source: '' } as const;
    await repository.restore(OWNER, { ...CONTENT, habitDays: [...CONTENT.habitDays, newDay] });

    expect(await repository.read(OWNER)).toEqual({
      ...CONTENT,
      habitDays: [...existingDays, newDay],
    });
  });

  it('restaura anos de histórico', async () => {
    const [word = makeWord()] = CONTENT.words;
    const manyWords = Array.from({ length: 1200 }, () => ({
      ...word,
      reviews: Array.from({ length: 5 }, () => word.reviews).flat(),
    }));
    await repository.restore(OWNER, { ...CONTENT, words: manyWords });

    expect(await db.$count(words)).toBe(1200);
    expect(await db.$count(cards)).toBe(2400);
    expect(await db.$count(reviews)).toBe(12_000);
  });
});
