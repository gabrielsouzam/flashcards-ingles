import { describe, expect, it } from 'vitest';

import { splitSentence } from './sentence';

describe('splitSentence', () => {
  it('separa o que vem antes, o trecho e o que vem depois', () => {
    expect(splitSentence('My boss *made me* work.')).toEqual({
      before: 'My boss ',
      target: 'made me',
      after: ' work.',
    });
  });

  it('aceita o trecho no começo e no fim da frase', () => {
    expect(splitSentence('*Relatives* came.')).toMatchObject({ before: '', target: 'Relatives' });
    expect(splitSentence('They *left*')).toMatchObject({ target: 'left', after: '' });
  });

  it.each([
    ['sem trecho', 'We left.'],
    ['com asterisco sem par', 'We *left.'],
    ['com trecho vazio', 'We * * left.'],
    ['com dois trechos', '*We* were *left* behind.'],
    ['com um trecho e um asterisco solto', 'We *left* early*.'],
  ])('recusa frase %s', (_case, sentence) => {
    expect(splitSentence(sentence)).toBeNull();
  });
});
