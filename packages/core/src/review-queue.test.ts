import { describe, expect, it } from 'vitest';

import { addDays, toLocalDate } from './dates';
import { buildReviewQueue, getNextReviewDate } from './review-queue';
import type { QueueWord } from './review-queue';
import { scheduleReview } from './scheduler';
import type { CardKind, CardSchedule } from './schemas/cards';

const NOW = '2026-12-23T12:00:00Z';

function makeSchedule(overrides: Partial<CardSchedule> = {}): CardSchedule {
  return {
    state: 'review',
    dueAt: '2027-01-10T12:00:00.000Z',
    stability: 5,
    difficulty: 5,
    learningStep: 0,
    reps: 2,
    lapses: 0,
    introducedOn: '2026-12-01',
    lastReviewedOn: '2026-12-20',
    ...overrides,
  };
}

const names: string[] = [];

/** Os testes citam as palavras por nome; a fila usa o id. */
function getId(name: string): number {
  const index = names.indexOf(name);
  return index === -1 ? names.push(name) : index + 1;
}

function makeWord(name: string, cards: Partial<Record<CardKind, CardSchedule>> = {}): QueueWord {
  return { id: getId(name), recognize: null, produce: null, ...cards };
}

function makeNewWords(count: number): QueueWord[] {
  return Array.from({ length: count }, (_, index) => makeWord(`w${String(index + 1)}`));
}

function buildQueue(words: QueueWord[], { instant = NOW, newCardsPerDay = 10 } = {}) {
  const now = new Date(instant);
  return buildReviewQueue({ words, newCardsPerDay, now, today: toLocalDate(now) });
}

function getLabels(words: QueueWord[], options?: Parameters<typeof buildQueue>[1]): string[] {
  return buildQueue(words, options).items.map(
    ({ wordId, kind }) => `${names[wordId - 1] ?? ''}:${kind}`,
  );
}

describe('cartões novos', () => {
  it('respeita o limite por dia, na ordem das palavras', () => {
    const queue = buildQueue(makeNewWords(12));
    expect(queue.items).toHaveLength(10);
    expect(queue.items[0]).toEqual({ wordId: getId('w1'), kind: 'recognize', isNew: true });
    expect(queue).toMatchObject({ newCount: 10, reviewCount: 0 });
  });

  it('desconta do limite os que já foram vistos hoje', () => {
    const seenToday = makeSchedule({ introducedOn: '2026-12-23', lastReviewedOn: '2026-12-23' });
    const words = [makeWord('seen', { recognize: seenToday }), ...makeNewWords(5)];
    expect(buildQueue(words, { newCardsPerDay: 3 }).newCount).toBe(2);
    expect(buildQueue(words, { newCardsPerDay: 0 }).newCount).toBe(0);
  });

  it('o limite não esconde revisões', () => {
    const word = makeWord('a', { recognize: makeSchedule({ dueAt: '2026-12-22T12:00:00.000Z' }) });
    expect(getLabels([word], { newCardsPerDay: 0 })).toEqual(['a:recognize']);
  });

  it('produzir vem antes de palavras ainda não vistas', () => {
    const words = [makeWord('new'), makeWord('started', { recognize: makeSchedule() })];
    expect(getLabels(words)).toEqual(['started:produce', 'new:recognize']);
  });
});

describe('os dois cartões da mesma palavra', () => {
  it('produzir não aparece no dia em que a palavra foi vista pela primeira vez', () => {
    const recognize = makeSchedule({ introducedOn: '2026-12-23', lastReviewedOn: '2026-12-23' });
    expect(getLabels([makeWord('a', { recognize })])).toEqual([]);
  });

  it('com entender vencido, produzir novo espera', () => {
    const recognize = makeSchedule({ dueAt: '2026-12-23T10:00:00.000Z' });
    expect(getLabels([makeWord('a', { recognize })])).toEqual(['a:recognize']);
  });

  it('com os dois vencidos, mostra só o mais atrasado', () => {
    const recognize = makeSchedule({ dueAt: '2026-12-22T12:00:00.000Z' });
    const produce = makeSchedule({ dueAt: '2026-12-21T12:00:00.000Z' });
    expect(getLabels([makeWord('a', { recognize, produce })])).toEqual(['a:produce']);
  });

  it('depois de responder um, o outro fica para outro dia', () => {
    const recognize = makeSchedule({ dueAt: '2026-12-22T12:00:00.000Z' });
    const produce = makeSchedule({ lastReviewedOn: '2026-12-23' });
    const words = [makeWord('a', { recognize, produce })];
    expect(getLabels(words)).toEqual([]);
    expect(getLabels(words, { instant: '2026-12-24T12:00:00Z' })).toEqual(['a:recognize']);
  });

  it('o que ficou no meio do aprendizado tem preferência sobre a revisão', () => {
    const recognize = makeSchedule({ dueAt: '2026-12-20T12:00:00.000Z' });
    const produce = makeSchedule({ state: 'learning', dueAt: '2026-12-22T12:00:00.000Z' });
    expect(getLabels([makeWord('a', { recognize, produce })])).toEqual(['a:produce']);
  });

  it.each([
    ['às 20h50, atravessando a virada do dia em UTC', '23:50'],
    ['às 23h40, atravessando a meia-noite', '02:40'],
  ])('em 60 dias, com sessões %s, não se repetem no dia e o limite vale', (_case, startsAt) => {
    const words = makeNewWords(30);
    const kindsByDay = new Map<string, Set<CardKind>>();
    const introducedByDay = new Map<string, number>();

    for (let count = 0; count < 60; count += 1) {
      let now = new Date(`${addDays('2026-12-02', count)}T${startsAt}:00Z`);

      for (let step = 0; step < 200; step += 1) {
        const today = toLocalDate(now);
        const item = buildReviewQueue({ words, newCardsPerDay: 10, now, today }).items[0];
        const word = words.find(({ id }) => id === item?.wordId);
        if (!item || !word) break;

        const key = `${today}:${String(word.id)}`;
        kindsByDay.set(key, (kindsByDay.get(key) ?? new Set()).add(item.kind));
        if (item.isNew) introducedByDay.set(today, (introducedByDay.get(today) ?? 0) + 1);

        const cardId = `${String(word.id)}:${item.kind}`;
        word[item.kind] = scheduleReview(
          { cardId, schedule: word[item.kind], now, today },
          step % 5 === 0 ? 'again' : 'good',
        );
        now = new Date(now.getTime() + 60_000);
      }
    }

    expect(Math.max(...introducedByDay.values())).toBe(10);
    expect([...kindsByDay.values()].every((kinds) => kinds.size === 1)).toBe(true);
    expect(words.every(({ recognize, produce }) => recognize && produce)).toBe(true);
  });
});

describe('vencimento', () => {
  const dueTomorrow = [
    makeWord('a', {
      recognize: makeSchedule({ dueAt: '2026-12-24T15:00:00.000Z' }),
      produce: makeSchedule(),
    }),
  ];

  it('às 21h de Fortaleza, quando a data em UTC muda, o dia ainda é o mesmo', () => {
    expect(getLabels(dueTomorrow, { instant: '2026-12-23T23:59:59Z' })).toEqual([]);
    expect(getLabels(dueTomorrow, { instant: '2026-12-24T00:00:00Z' })).toEqual([]);
  });

  it('à meia-noite de Fortaleza, libera as revisões do novo dia', () => {
    expect(getLabels(dueTomorrow, { instant: '2026-12-24T02:59:59Z' })).toEqual([]);
    expect(getLabels(dueTomorrow, { instant: '2026-12-24T03:00:00Z' })).toEqual(['a:recognize']);
  });

  it('à meia-noite de Fortaleza, libera novos cartões, e não às 21h', () => {
    const seen = makeSchedule({ introducedOn: '2026-12-23', lastReviewedOn: '2026-12-23' });
    const words = [makeWord('seen', { recognize: seen, produce: makeSchedule() }), makeWord('new')];
    const newCardsPerDay = 1;

    expect(getLabels(words, { instant: '2026-12-24T00:00:00Z', newCardsPerDay })).toEqual([]);
    expect(getLabels(words, { instant: '2026-12-24T03:00:00Z', newCardsPerDay })).toEqual([
      'new:recognize',
    ]);
  });

  it('revisão vale o dia todo; aprendizado só entra perto da hora', () => {
    const at = (minutes: number) => new Date(Date.parse(NOW) + minutes * 60_000).toISOString();
    const words = [
      makeWord('soon', { recognize: makeSchedule({ state: 'learning', dueAt: at(20) }) }),
      makeWord('later', { recognize: makeSchedule({ state: 'learning', dueAt: at(21) }) }),
      makeWord('new'),
      makeWord('tonight', { recognize: makeSchedule({ dueAt: at(10 * 60) }) }),
      makeWord('overdue', { recognize: makeSchedule({ dueAt: at(-60) }) }),
      makeWord('lapsed', { recognize: makeSchedule({ state: 'relearning', dueAt: at(-1) }) }),
    ];

    expect(getLabels(words)).toEqual([
      'lapsed:recognize',
      'overdue:recognize',
      'tonight:recognize',
      'new:recognize',
      'soon:recognize',
    ]);
    expect(buildQueue(words)).toMatchObject({ newCount: 1, reviewCount: 4 });
  });

  it('sem palavras, a fila é vazia', () => {
    expect(buildQueue([])).toEqual({ items: [], newCount: 0, reviewCount: 0 });
  });
});

describe('getNextReviewDate', () => {
  const today = '2026-12-23';
  const both = (dueAt: string) =>
    makeWord('a', { recognize: makeSchedule({ dueAt }), produce: makeSchedule() });

  it.each([
    ['sem palavras, não há próxima', [], null],
    ['cartão novo que sobrou fica para amanhã', [makeWord('a')], '2026-12-24'],
    ['sem novos, vale o primeiro vencimento', [both('2026-12-27T01:00:00.000Z')], '2026-12-26'],
    [
      'vencido que esperou o irmão fica para amanhã',
      [both('2026-12-20T12:00:00.000Z')],
      '2026-12-24',
    ],
  ])('%s', (_case, words, date) => {
    expect(getNextReviewDate({ words, newCardsPerDay: 10, today })).toBe(date);
  });

  it('com limite zero, cartões novos não contam', () => {
    expect(getNextReviewDate({ words: [makeWord('a')], newCardsPerDay: 0, today })).toBeNull();
  });
});
