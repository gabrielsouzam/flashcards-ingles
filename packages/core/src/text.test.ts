import { describe, expect, it } from 'vitest';

import {
  formatCount,
  formatDueDate,
  formatLesson,
  formatLongDate,
  formatUpcomingDate,
} from './text';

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

describe('formatDueDate', () => {
  it.each([
    [null, 'Novo'],
    ['2026-10-10T12:00:00.000Z', 'hoje'],
    // Ainda é dia 23 em Fortaleza.
    ['2026-10-24T01:00:00.000Z', 'hoje'],
    ['2026-10-24T12:00:00.000Z', 'amanhã'],
    ['2026-12-27T12:00:00.000Z', '27/12'],
    ['2027-01-05T12:00:00.000Z', '05/01/2027'],
  ])('%s', (dueAt, label) => {
    expect(formatDueDate(dueAt, '2026-10-23')).toBe(label);
  });
});

describe('datas por extenso', () => {
  it('mostra o dia da semana', () => {
    expect(formatLongDate('2026-12-23')).toBe('Quarta-feira, 23 de dezembro');
  });

  it('diz amanhã ou o dia', () => {
    expect(formatUpcomingDate('2027-01-01', '2026-12-31')).toBe('amanhã');
    expect(formatUpcomingDate('2026-12-27', '2026-12-23')).toBe('em 27/12');
  });
});
