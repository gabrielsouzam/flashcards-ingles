import { describe, expect, it } from 'vitest';

import { parseLesson } from '../lesson-parser';

import { ImportRequestSchema, MAX_WORDS_PER_IMPORT } from './words';
import type { ImportedWord } from './words';

const WORD: ImportedWord = {
  term: 'gathering',
  translation: 'confraternização',
  sentence: 'We have a family *gathering*.',
  sentenceTranslation: 'Temos uma confraternização.',
  note: '',
  lessonDate: '2026-12-18',
  lessonTopic: 'Innovation',
  existingWordId: null,
};

function getErrors(words: unknown[]): string[] {
  const result = ImportRequestSchema.safeParse({ words });
  return result.success ? [] : result.error.issues.map(({ message }) => message);
}

describe('ImportRequestSchema', () => {
  it('aceita a palavra que o leitor do TXT devolve', () => {
    const text = `palavra: gathering
traducao: confraternização
frase: We have a family *gathering*.
frase_pt: Temos uma confraternização.`;
    const words = parseLesson(text).words.map((word) => ({ ...word, existingWordId: null }));
    expect(getErrors(words)).toEqual([]);
  });

  it.each([
    [{ term: '  ' }, 'Preencha a palavra.'],
    [{ sentence: '' }, 'Preencha a frase em inglês.'],
    [
      { sentence: 'We *have* a *gathering*.' },
      'A frase precisa de exatamente um trecho entre *asteriscos*.',
    ],
    [{ lessonDate: '2026-02-30' }, 'A data da aula é inválida.'],
  ])('recusa %j', (change, message) => {
    expect(getErrors([{ ...WORD, ...change }])).toEqual([message]);
  });

  it('recusa importação vazia ou grande demais', () => {
    expect(getErrors([])).toEqual(['Não há palavra para importar.']);
    const words = Array.from({ length: MAX_WORDS_PER_IMPORT + 1 }, () => WORD);
    expect(getErrors(words)).toEqual(['Importe até 200 palavras por vez.']);
  });

  it('recusa atualizar a mesma palavra duas vezes, mas aceita criar dois sentidos', () => {
    const update = { ...WORD, existingWordId: 3 };
    expect(getErrors([update, update])).toEqual(['A mesma palavra seria atualizada duas vezes.']);
    expect(getErrors([WORD, WORD])).toEqual([]);
  });
});
