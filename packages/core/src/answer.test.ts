import { describe, expect, it } from 'vitest';

import { checkAnswer, suggestRating } from './answer';

describe('checkAnswer', () => {
  it.each([
    ['gathering', 'gathering'],
    ['  Made   ME ', 'made me'],
    ['gathering!', 'gathering'],
    ['don’t', "don't"],
    ['well known', 'well-known'],
    ['cafe\u0301', 'caf\u00e9'],
  ])('aceita "%s" para "%s"', (answer, target) => {
    expect(checkAnswer(answer, target)).toBe('correct');
  });

  it.each([
    ['letra trocada', 'gathering', 'gatherink'],
    ['letra faltando no meio', 'gathering', 'gatering'],
    ['letra faltando no fim', 'gathering', 'gatherin'],
    ['letra a mais', 'gathering', 'gatthering'],
    ['letra a mais no fim', 'spread', 'spreads'],
  ])('conta como quase: %s', (_case, target, answer) => {
    expect(checkAnswer(answer, target)).toBe('almost');
  });

  it.each([
    ['outra palavra', 'gathering', 'relatives'],
    ['duas letras diferentes', 'gathering', 'gaterink'],
    ['duas letras a mais', 'spread', 'spreading'],
    ['resposta vazia', 'gathering', ''],
  ])('conta como errada: %s', (_case, target, answer) => {
    expect(checkAnswer(answer, target)).toBe('wrong');
  });

  it('só tolera erro de uma letra em resposta com mais de três letras', () => {
    expect(checkAnswer('on', 'in')).toBe('wrong');
    expect(checkAnswer('gat', 'get')).toBe('wrong');
    expect(checkAnswer('mode', 'made')).toBe('almost');
  });
});

describe('suggestRating', () => {
  it.each([
    ['correct', 'good'],
    ['seen', 'good'],
    ['almost', 'hard'],
    ['wrong', 'again'],
    ['skipped', 'again'],
  ] as const)('%s sugere %s', (result, rating) => {
    expect(suggestRating(result)).toBe(rating);
  });
});
