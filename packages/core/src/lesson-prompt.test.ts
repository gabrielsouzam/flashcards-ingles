import { describe, expect, it } from 'vitest';

import { parseLesson } from './lesson-parser';
import { buildLessonPrompt } from './lesson-prompt';

describe('buildLessonPrompt', () => {
  it('termina com a lista de palavras', () => {
    expect(buildLessonPrompt(' gathering, spread\n')).toMatch(
      /Minhas palavras com dúvida: gathering, spread$/,
    );
  });

  it('sem lista, deixa o lugar para escrever', () => {
    expect(buildLessonPrompt()).toMatch(/Minhas palavras com dúvida: \[escreva aqui\]$/);
    expect(buildLessonPrompt('  ')).toBe(buildLessonPrompt());
  });

  it('pede um formato que o leitor do TXT entende', () => {
    const { words } = parseLesson(buildLessonPrompt());
    expect(words).toHaveLength(1);
    expect(words[0]).toMatchObject({ lessonTopic: 'tema da aula', errors: [] });
  });
});
