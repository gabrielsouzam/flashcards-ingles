import { describe, expect, it } from 'vitest';

import { formatCount, formatLesson } from './text';

describe('formatCount', () => {
  it('concorda com a quantidade', () => {
    expect(formatCount(1, 'palavra', 'palavras')).toBe('1 palavra');
    expect(formatCount(0, 'palavra', 'palavras')).toBe('0 palavras');
  });
});

describe('formatLesson', () => {
  it.each([
    [{ lessonDate: '2026-12-18', lessonTopic: 'Innovation' }, 'Aula de 18/12, Innovation'],
    [{ lessonDate: '2026-12-18', lessonTopic: '' }, 'Aula de 18/12'],
    [{ lessonDate: null, lessonTopic: 'Travel' }, 'Aula sem data, Travel'],
  ])('%j', (lesson, label) => {
    expect(formatLesson(lesson)).toBe(label);
  });
});
