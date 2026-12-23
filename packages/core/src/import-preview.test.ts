import { describe, expect, it } from 'vitest';

import { buildImportPreview, changeImportTarget, toImportedWords } from './import-preview';
import type { ParsedWord } from './lesson-parser';
import type { Word } from './schemas/words';

function makeParsedWord(term: string, overrides: Partial<ParsedWord> = {}): ParsedWord {
  return {
    term,
    translation: 'espalhar',
    sentence: `They *${term}* it.`,
    sentenceTranslation: 'Frase.',
    note: '',
    lessonDate: '2026-12-18',
    lessonTopic: 'Innovation',
    line: 1,
    errors: [],
    ...overrides,
  };
}

function makeWord(id: number, term: string, translation = 'espalhar'): Word {
  return {
    id,
    term,
    translation,
    sentence: `They *${term}* it.`,
    sentenceTranslation: 'Frase.',
    note: '',
    lessonDate: null,
    lessonTopic: '',
    recognizeDueAt: null,
    produceDueAt: null,
  };
}

function getTargets(parsed: ParsedWord[], known: Word[]) {
  return buildImportPreview(parsed, known).map(({ targetId }) => targetId);
}

describe('buildImportPreview', () => {
  it('separa novas, repetidas e com erro', () => {
    const items = buildImportPreview(
      [makeParsedWord('new'), makeParsedWord('spread'), makeParsedWord('x', { errors: ['erro'] })],
      [makeWord(1, 'spread'), makeWord(2, 'x')],
    );
    expect(items.map(({ status }) => status)).toEqual(['new', 'duplicate', 'invalid']);
  });

  it('reconhece a repetida apesar de maiúsculas, espaços e apóstrofo', () => {
    expect(getTargets([makeParsedWord('Don’t  Give up')], [makeWord(1, "don't give up")])).toEqual([
      1,
    ]);
  });

  it('com um sentido cadastrado, sugere atualizar', () => {
    expect(getTargets([makeParsedWord('spread')], [makeWord(1, 'spread', 'pasta')])).toEqual([1]);
  });

  it('com vários sentidos, só sugere atualizar o de mesma tradução', () => {
    const known = [makeWord(1, 'spread', 'pasta'), makeWord(2, 'spread', 'espalhar')];
    expect(getTargets([makeParsedWord('spread')], known)).toEqual([2]);
    expect(getTargets([makeParsedWord('spread', { translation: 'colcha' })], known)).toEqual([
      null,
    ]);
  });

  it('dois blocos da mesma palavra não atualizam o mesmo cadastro', () => {
    const parsed = [makeParsedWord('spread'), makeParsedWord('spread', { translation: 'pasta' })];
    expect(getTargets(parsed, [makeWord(1, 'spread')])).toEqual([1, null]);
    expect(getTargets(parsed.toReversed(), [makeWord(1, 'spread')])).toEqual([null, 1]);
  });

  it('avisa quando a palavra se repete no próprio texto', () => {
    const parsed = [
      makeParsedWord('spread', { errors: ['erro'] }),
      makeParsedWord('spread'),
      makeParsedWord('Spread'),
    ];
    const items = buildImportPreview(parsed, []);
    expect(items.map(({ isRepeated }) => isRepeated)).toEqual([false, false, true]);
  });
});

describe('changeImportTarget', () => {
  it('troca a escolha e libera a palavra que outro item atualizaria', () => {
    const parsed = [makeParsedWord('spread'), makeParsedWord('spread')];
    const items = buildImportPreview(parsed, [makeWord(1, 'spread')]);

    const swapped = changeImportTarget(items, 1, 1);
    expect(swapped.map(({ targetId }) => targetId)).toEqual([null, 1]);
    expect(changeImportTarget(swapped, 1, null).map(({ targetId }) => targetId)).toEqual([
      null,
      null,
    ]);
  });
});

describe('toImportedWords', () => {
  it('deixa de fora as com erro e leva a escolha de cada uma', () => {
    const items = buildImportPreview(
      [
        makeParsedWord('new'),
        makeParsedWord('bad', { errors: ['erro'] }),
        makeParsedWord('spread'),
      ],
      [makeWord(1, 'spread')],
    );
    expect(toImportedWords(items)).toMatchObject([
      { term: 'new', existingWordId: null },
      { term: 'spread', existingWordId: 1 },
    ]);
  });
});
