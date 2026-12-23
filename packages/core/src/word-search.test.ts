import { describe, expect, it } from 'vitest';

import { searchWords } from './word-search';

const WORDS = [
  { term: 'gathering', translation: 'confraternização, reunião' },
  { term: 'Spread', translation: 'espalhar-se' },
];

describe('searchWords', () => {
  it.each([
    ['', ['gathering', 'Spread']],
    [' spr ', ['Spread']],
    ['REUNIAO', ['gathering']],
    ['confraternização', ['gathering']],
    ['house', []],
  ])('"%s"', (query, terms) => {
    expect(searchWords(WORDS, query).map(({ term }) => term)).toEqual(terms);
  });
});
